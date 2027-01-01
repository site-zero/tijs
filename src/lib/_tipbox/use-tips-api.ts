import _ from "lodash";
import { Point2D } from "../../_type";
import { Dom } from "../../core/web";
import { ModifierKey, TipBoxProps, TipInstance } from "./lib-tip-types";

export type TipsApi = ReturnType<typeof useTipsApi>;

/**
 * Tips 注册表与实例表：
 * - `_all_tips`：通过 `addTip` 注册的复杂 Tip 配置（按自增数字 id 索引），供 `data-tip="::id"` 引用。
 * - `_instances`：当前页面上已绘制的 Tip 实例（按实例 id 索引）。
 *
 * 触发与绘制由 `use-app-tips.ts` 的全局 watcher 负责，本模块只维护数据与查询规则。
 */
export function useTipsApi() {
  let _tip_seq_id = 1;
  const _all_tips = new Map<number, TipBoxProps>();
  const _instances = new Map<string, TipInstance>();

  function getTip(id: number) {
    return _all_tips.get(id);
  }

  function addTip(tip: TipBoxProps) {
    const id = _tip_seq_id++;
    _all_tips.set(id, tip);
    return id;
  }

  function replaceTip(id: number, tip: TipBoxProps) {
    _all_tips.set(id, tip);
  }

  function removeTip(...tipIds: number[]) {
    for (const tipId of tipIds) {
      _all_tips.delete(tipId);
    }
  }

  function clearTips() {
    _all_tips.clear();
  }

  function addInstance(tipObj: TipInstance) {
    _instances.set(tipObj.id, tipObj);
  }

  function removeInstance(tipObjOrId: string | TipInstance) {
    const tipId = _.isString(tipObjOrId) ? tipObjOrId : tipObjOrId.id;
    _instances.delete(tipId);
  }

  function findTipsNeedToErase(p: Point2D) {
    const re: TipInstance[] = [];
    for (const tipObj of _instances.values()) {
      if (!tipObj.box.hasPoint(p) && !tipObj.ref.hasPoint(p)) {
        re.push(tipObj);
      }
    }
    return re;
  }

  function isMatchModifier(ev: MouseEvent, modifier?: ModifierKey | ModifierKey[]) {
    if (!modifier) {
      return true;
    }
    const keys = _.castArray(modifier).sort();
    for (const key of keys) {
      if (key === "CTRL" && !ev.ctrlKey) {
        return false;
      } else if (key === "SHIFT" && !ev.shiftKey) {
        return false;
      } else if (key === "ALT" && !ev.altKey) {
        return false;
      } else if (key === "META" && !ev.metaKey) {
        return false;
      }
    }
    return true;
  }

  function getTipTargetElement(src: HTMLElement) {
    if (!src) return null;
    return Dom.closest(
      src,
      (el: HTMLElement) => !!el.getAttribute("data-tip"),
      { includeSelf: true }
    );
  }

  function loadTipFromElement(tipTrigger: HTMLElement): TipBoxProps | undefined {
    const dataTip = tipTrigger.getAttribute("data-tip") || "";
    if (!dataTip) {
      return;
    }

    const re: TipBoxProps = {
      content: dataTip,
      contentType: "text",
    };

    const m = /^::(.+)$/.exec(dataTip);
    if (m) {
      const tipId = parseInt(m[1]);
      const props = _all_tips.get(tipId);
      // ::id 引用不存在或已被 removeTip 注销时不再弹出字面量 "::id"
      if (!props) {
        return undefined;
      }
      _.assign(re, _.cloneDeep(props));
    }

    const vars = Dom.getData(tipTrigger, (name) => {
      const match = /^tip(.+)$/.exec(name);
      if (match) {
        return _.lowerFirst(match[1]);
      }
    });
    if (vars && vars.modifier) {
      vars.modifier = vars.modifier.toUpperCase().split(/[,+]/g);
    }
    _.assign(re, vars);

    return re;
  }

  return {
    _all_tips,
    _instances,
    getTip,
    addTip,
    replaceTip,
    removeTip,
    clearTips,
    addInstance,
    removeInstance,
    findTipsNeedToErase,
    isMatchModifier,
    getTipTargetElement,
    loadTipFromElement,
  };
}
