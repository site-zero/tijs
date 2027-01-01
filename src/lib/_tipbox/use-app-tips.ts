import _ from "lodash";
import { Point2D } from "../../_type";
import { Rects } from "../../core";
import { TipBoxProps, TipInstance } from "./lib-tip-types";
import { drawTipBox, eraseTip, isTipErasing } from "./use-tip-box";
import { useTipsApi } from "./use-tips-api";

function resolveDelayMs(raw: unknown, hasModifier: boolean): number {
  if (_.isNumber(raw) && Number.isFinite(raw)) {
    return Math.max(0, raw);
  }
  if (_.isString(raw) && _.trim(raw) !== "" && Number.isFinite(Number(raw))) {
    return Math.max(0, Number(raw));
  }
  return hasModifier ? 0 : 800;
}

export function useTipsWatcher(deps?: {
  draw?: typeof drawTipBox;
  erase?: typeof eraseTip;
}) {
  const _api = useTipsApi();
  const _draw = deps?.draw ?? drawTipBox;
  const _erase = deps?.erase ?? eraseTip;
  /** 最近一次鼠标位置（视口坐标，与 getBoundingClientRect 的 Rect 同一坐标系） */
  const _pointer: Point2D = { x: -1, y: -1 };

  /** 等待显示的定时器：全局最多保留一个目标，切换目标即取消旧任务 */
  let _pendingShow: { target: HTMLElement; timer: ReturnType<typeof setTimeout> } | undefined;
  /** 等待擦除的定时器：按实例去重，鼠标回到安全区立即取消 */
  const _eraseTimers = new Map<string, ReturnType<typeof setTimeout>>();
  /** 已挂载监听的 body 元素，避免重复调用 watchDocumentForTips 叠加监听 */
  const _watchedBodies = new WeakSet<HTMLElement>();

  function cancelPendingShow(target?: HTMLElement) {
    if (_pendingShow && (!target || _pendingShow.target === target)) {
      clearTimeout(_pendingShow.timer);
      _pendingShow = undefined;
    }
  }

  function cancelEraseTimer(id: string) {
    const timer = _eraseTimers.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      _eraseTimers.delete(id);
    }
  }

  function scheduleErase(tipObj: TipInstance) {
    if (isTipErasing(tipObj) || _eraseTimers.has(tipObj.id)) {
      return;
    }
    const timer = setTimeout(() => {
      _eraseTimers.delete(tipObj.id);
      // 到期再核一次安全区与实例是否仍然存活
      if (_api._instances.get(tipObj.id) !== tipObj || isTipErasing(tipObj)) {
        return;
      }
      if (tipObj.box.hasPoint(_pointer) || tipObj.ref.hasPoint(_pointer)) {
        return;
      }
      _erase(tipObj);
    }, 300);
    _eraseTimers.set(tipObj.id, timer);
  }

  function tryDrawTip(tip: TipBoxProps, target: HTMLElement, delayInMs: number) {
    const timer = setTimeout(() => {
      if (_pendingShow?.timer === timer) {
        _pendingShow = undefined;
      }
      if (!target.isConnected || (target as any).__tip_obj) {
        return;
      }
      const rect = Rects.createBy(target);
      if (!rect.hasPoint(_pointer)) {
        return;
      }
      const tipObj = _draw(_api, tip, target);
      if (tipObj) {
        _api.addInstance(tipObj);
        (target as any).__tip_obj = tipObj;
      }
    }, Math.max(0, delayInMs));
    _pendingShow = { target, timer };
  }

  function onMouseOver(ev: MouseEvent) {
    _pointer.x = ev.clientX;
    _pointer.y = ev.clientY;

    // 1. 先维护现有实例：鼠标在安全区内的取消擦除倒计时，不在安全区的登记延迟擦除
    for (const tipObj of Array.from(_api._instances.values())) {
      if (isTipErasing(tipObj)) continue;
      if (tipObj.box.hasPoint(_pointer) || tipObj.ref.hasPoint(_pointer)) {
        cancelEraseTimer(tipObj.id);
      } else {
        scheduleErase(tipObj);
      }
    }

    // 2. 检查当前鼠标位置是否命中新的触发元素
    const src = ev.target as HTMLElement | null;
    const target = src ? _api.getTipTargetElement(src) : null;

    if (!target) {
      // 移到非 tip 目标上：取消挂起中的显示任务，由安全区检查收尾旧 tip
      cancelPendingShow();
      return;
    }

    if ((target as any).__tip_obj) {
      // 目标已有实例时不再重复绘制
      return;
    }

    // 同一个目标已有待显示任务时不重置计时，避免子元素间移动导致一直不弹
    if (_pendingShow && _pendingShow.target === target) {
      return;
    }
    cancelPendingShow();

    const tip = _api.loadTipFromElement(target);
    if (!tip) {
      return;
    }

    const hasModifier = !_.isEmpty(tip.modifier);
    if (hasModifier && !_api.isMatchModifier(ev, tip.modifier)) {
      return;
    }

    // 显式指定的 delay（数字或 data-* 属性读出的数字字符串）优先；未指定默认 800ms，有修饰键默认 0ms
    const delayInMs = resolveDelayMs(tip.delay, hasModifier);
    tryDrawTip(tip, target, delayInMs);
  }

  function watchDocumentForTips($body: HTMLElement = document.body) {
    if (!$body || typeof $body.addEventListener !== "function" || _watchedBodies.has($body)) {
      return;
    }
    $body.addEventListener("mouseover", onMouseOver);
    _watchedBodies.add($body);
    $body.setAttribute("tips-watched", "yes");
  }

  return {
    api: _api,
    watchDocumentForTips,
  };
}

export const TI_APP_TIPS = useTipsWatcher();

export function getAppTipsApi() {
  return TI_APP_TIPS.api;
}
