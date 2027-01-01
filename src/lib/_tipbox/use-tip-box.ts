import _ from "lodash";
import { createApp } from "vue";
import { Alg, Dom } from "../../core";
import { Rect, Vars } from "../../_type";
import { TipBoxProps, TipInstance } from "./lib-tip-types";
import TipBoxApp from "./TipBoxApp.vue";
import {
  TipBoxDockingApi,
  TipBoxDockingContext,
  useTipBoxDocking,
} from "./use-tip-box-docking";
import type { TipsApi } from "./use-tips-api";

/** 已进入擦除流程的实例，保证 eraseTip 幂等（只退场一次、只 unmount 一次）。 */
const erasingInstances = new WeakSet<TipInstance>();

export function isTipErasing(tipObj: TipInstance): boolean {
  return erasingInstances.has(tipObj);
}

function ensureBodyWrapper(src: HTMLElement): HTMLElement {
  const body = src.ownerDocument.body;
  let wrap = Dom.find("div.ti-tip-wrapper", body);
  if (!wrap) {
    wrap = Dom.createElement({
      tagName: "DIV",
      className: "ti-tip-wrapper",
      $p: body,
    });
  }
  return wrap;
}

function buildBoxStyles(tip: TipBoxProps) {
  const fontsz = tip.fontSize ?? "s";
  const padding = tip.padding ?? "m";
  const radius = tip.radius ?? "s";
  const type = tip.type ?? "tip";

  // 外层只负责定位与箭头，不抢触发元素的 hover/点击；内层内容区开放交互
  const boxSty: Vars = {
    "--tip-color": `var(--ti-color-${type})`,
    position: "fixed",
    left: 0,
    top: 0,
    zIndex: 9999999,
    opacity: 0,
    pointerEvents: "none",
  };

  const conSty: Vars = {
    position: "relative",
    pointerEvents: "auto",
    minHeight: tip.minHeight ?? "10px",
    minWidth: tip.minWidth ?? "50px",
    maxHeight: tip.maxHeight,
    maxWidth: tip.maxWidth,
    width: tip.width,
    height: tip.height,
    overflow: tip.overflow,
    lineHeight: "1.5em",
    fontSize: `var(--ti-fontsz-${fontsz})`,
    padding: `var(--ti-box-pad-${padding})`,
    borderRadius: `var(--ti-measure-r-${radius})`,
    color: `var(--ti-color-${type}-r)`,
    backgroundColor: "var(--tip-color)",
    boxShadow: "3px 3px 10px var(--ti-color-mask-thin)",
  };

  return { boxSty, conSty };
}

function mountTipContent(
  tip: TipBoxProps,
  wrap: HTMLElement,
  boxSty: Vars,
  conSty: Vars,
  _dx: TipBoxDockingContext,
  docking: TipBoxDockingApi
) {
  const $tipbox = Dom.createElement({
    tagName: "DIV",
    className: "ti-tipbox",
    style: boxSty,
    $p: wrap,
  });
  const $tipcon = Dom.createElement({
    tagName: "DIV",
    className: "tipbox-con",
    style: conSty,
    $p: $tipbox,
  });
  const $tiparrow = Dom.createElement({
    tagName: "DIV",
    className: "tipbox-arrow",
    style: {
      // 绝对定位脱离文档流：既不撑大 $tipbox 尺寸，又让 transform 原点固定在盒左上角
      position: "absolute",
      left: 0,
      top: 0,
      width: 0,
      height: 0,
      overflow: "hidden",
      border: `${_dx.arrowSize}px solid transparent`,
      pointerEvents: "none",
    },
    $p: $tipbox,
  });

  const comConf: Vars = _.assign({}, tip.comConf);
  if (!tip.comConf) {
    _.defaults(comConf, {
      text: tip.content,
      textType: tip.contentType,
      autoI18n: true,
    });
  }

  const app = createApp(TipBoxApp, {
    comType: tip.comType,
    comConf,
    readyEvent: tip.readyEvent ?? "ready",
    updateDocking: () => {
      docking.initDocking(_dx, { $tipbox, $tipcon, $tiparrow });
    },
  });
  app.mount($tipcon);

  return { $tipbox, $tipcon, $tiparrow, app };
}

export function drawTipBox(
  api: TipsApi,
  tip: TipBoxProps,
  target: HTMLElement
): TipInstance | undefined {
  const docking = useTipBoxDocking(tip, target);
  const _dx = docking.createDockingContext();
  const { win } = _dx;

  const { boxSty, conSty } = buildBoxStyles(tip);
  const wrap = ensureBodyWrapper(target);
  const { $tipbox, $tipcon, $tiparrow, app } = mountTipContent(
    tip,
    wrap,
    boxSty,
    conSty,
    _dx,
    docking
  );

  docking.initDocking(_dx, { $tipbox, $tipcon, $tiparrow });

  return {
    id: Alg.genSnowQ(10, "TIP-"),
    _api: api,
    ..._dx,
    app,
    tip,
    $target: target,
    $tipbox,
    $tipcon,
  };
}

/**
 * 擦除提示实例（幂等）：
 * 1. 立即从实例表与目标元素标记中摘除，防止被再次命中擦除或被误判为仍在显示；
 * 2. 给容器打上 `data-erasing="1"` 并播放退场过渡（时长与 tr_du 对齐）；
 * 3. 过渡结束后一次性 unmount 并移除 DOM。
 */
export function eraseTip(tipObj: TipInstance): void {
  if (!tipObj || erasingInstances.has(tipObj)) {
    return;
  }
  erasingInstances.add(tipObj);

  tipObj._api.removeInstance(tipObj);
  if (tipObj.$target && (tipObj.$target as any).__tip_obj === tipObj) {
    delete (tipObj.$target as any).__tip_obj;
  }

  const { conTransform, $tipbox, app } = tipObj;
  const outMs = Math.max(0, tipObj.tr_du || 300);

  $tipbox.setAttribute("data-erasing", "1");
  Dom.updateStyle($tipbox, {
    transition: `opacity ${outMs}ms ease-out, transform ${outMs}ms ease-out`,
    transform: conTransform || "",
    opacity: 0,
  });

  setTimeout(() => {
    app.unmount();
    Dom.remove($tipbox);
    if (tipObj.$target && (tipObj.$target as any).__tip_obj === tipObj) {
      delete (tipObj.$target as any).__tip_obj;
    }
  }, outMs);
}
