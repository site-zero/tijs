import Sortable from "sortablejs";
import type { Vars } from "../../../../_type/core-types";
import type { TiWeeksItemMovePayload } from "../ti-weeks-types";
import { resolveItemMoveFromSortable } from "./weeks-items";

export type WeeksSortableSetup = {
  enabled: () => boolean;
  getDayItems: (date: string) => Vars[];
  emitMove: (payload: TiWeeksItemMovePayload) => void;
};

let _group_seq = 0;

/**
 * 管理当前 `TiWeeks` 实例 7 个上半区列表的 Sortable 实例。
 * 元素引用与实例放在非响应式 Map 中，生命周期由 SFC 显式调用同步与销毁。
 */
export function useWeeksSortable(setup: WeeksSortableSetup) {
  const _group_name = `ti-weeks-sort-group-${++_group_seq}`;
  const _els = new Map<string, HTMLElement>();
  const _instances = new Map<string, Sortable>();

  //-----------------------------------------------------
  function setListRef(date: string, el: unknown) {
    if (el instanceof HTMLElement) {
      _els.set(date, el);
    } else {
      _els.delete(date);
    }
  }

  //-----------------------------------------------------
  function syncSortables() {
    for (const [date, sortable] of _instances) {
      const el = _els.get(date);
      if (!el || !el.isConnected) {
        sortable.destroy();
        _instances.delete(date);
      } else {
        sortable.option("disabled", !setup.enabled());
      }
    }

    for (const [date, el] of _els) {
      if (_instances.has(date) || !el.isConnected) {
        continue;
      }
      const instance = new Sortable(el, {
        group: _group_name,
        draggable: ".part-all-day-item",
        filter: ".part-item-remove",
        preventOnFilter: false,
        animation: 150,
        forceFallback: true,
        ghostClass: "as-sortable-ghost",
        chosenClass: "as-sortable-chosen",
        fallbackClass: "as-sortable-fallback",
        disabled: !setup.enabled(),
        onEnd: (evt) => {
          const payload = resolveItemMoveFromSortable(
            evt,
            setup.getDayItems
          );
          if (payload) {
            setup.emitMove(payload);
          }
        },
      });
      _instances.set(date, instance);
    }
  }

  //-----------------------------------------------------
  function destroySortables() {
    for (const sortable of _instances.values()) {
      sortable.destroy();
    }
    _instances.clear();
    _els.clear();
  }

  //-----------------------------------------------------
  return {
    groupName: _group_name,
    setListRef,
    syncSortables,
    destroySortables,
  };
}
