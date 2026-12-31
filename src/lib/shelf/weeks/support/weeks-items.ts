import type { Vars } from "../../../../_type/core-types";
import type { TiWeeksItemMovePayload } from "../ti-weeks-types";
import { normalizeDayKey } from "./weeks-date";

export type SortableEndLike = {
  from?: HTMLElement | null;
  to?: HTMLElement | null;
  item?: HTMLElement | null;
  oldIndex?: number | null;
  newIndex?: number | null;
};

//-----------------------------------------------------
/** 取事项归属日期键 `"yyyy-MM-dd"`；无法解析时返回 `null`。 */
export function getWeeksItemDateKey(
  item: Vars,
  getItemDate?: (item: Vars) => string
): string | null {
  const raw = getItemDate ? getItemDate(item) : item?.date;
  return normalizeDayKey(raw);
}

//-----------------------------------------------------
/** 默认行展示文本：`item.text ?? item.title` 转字符串。 */
export function getWeeksItemText(
  item: Vars,
  getItemText?: (item: Vars) => string
): string {
  if (getItemText) {
    return String(getItemText(item) ?? "");
  }
  const v = item?.text ?? item?.title;
  return v === null || v === undefined ? "" : String(v);
}

//-----------------------------------------------------
/**
 * 把扁平 `items` 按归属日期分到 7 个日期键下；不在本周内的事项跳过，
 * 不修改 `items` 或其中元素。
 */
export function groupWeeksItems(
  items: Vars[] | undefined,
  weekDates: string[],
  getItemDate?: (item: Vars) => string
): Record<string, Vars[]> {
  const map: Record<string, Vars[]> = {};
  for (const d of weekDates) {
    map[d] = [];
  }
  const inWeek = new Set(weekDates);
  for (const item of items ?? []) {
    const key = getWeeksItemDateKey(item, getItemDate);
    if (key !== null && inWeek.has(key)) {
      map[key].push(item);
    }
  }
  return map;
}

//-----------------------------------------------------
/**
 * 撤销 Sortable 在 `onEnd` 前对真实 DOM 的原地移动：把被拖节点放回
 * 原父容器的原索引位置，使 DOM 与未改写的 `props.items` 重新一致。
 */
export function revertSortableDom(evt: SortableEndLike): void {
  const from = evt.from;
  const item = evt.item;
  if (!from || !item || evt.oldIndex === null || evt.oldIndex === undefined) {
    return;
  }
  if (item.parentNode) {
    item.parentNode.removeChild(item);
  }
  // 先移除 item 后，from.children[oldIndex] 即原位置的后继节点（或末尾 null）
  const refNode = from.children[evt.oldIndex] ?? null;
  from.insertBefore(item, refNode);
}

//-----------------------------------------------------
/**
 * Sortable `onEnd` 的纯处理逻辑：先还原 DOM，再按列表日期与当天事项索引
 * 计算 `item-move` 载荷；位置未变或参数无效时返回 `null`（不 emit）。
 */
export function resolveItemMoveFromSortable(
  evt: SortableEndLike,
  getDayItems: (date: string) => Vars[]
): TiWeeksItemMovePayload | null {
  revertSortableDom(evt);

  const fromDate = evt.from?.dataset?.date;
  const toDate = evt.to?.dataset?.date;
  const fromIndex = evt.oldIndex;
  const toIndex = evt.newIndex;

  if (
    !fromDate ||
    !toDate ||
    fromIndex === null ||
    fromIndex === undefined ||
    toIndex === null ||
    toIndex === undefined ||
    fromIndex < 0 ||
    toIndex < 0
  ) {
    return null;
  }
  if (fromDate === toDate && fromIndex === toIndex) {
    return null;
  }
  const dayItems = getDayItems(fromDate) ?? [];
  const item = dayItems[fromIndex];
  if (!item) {
    return null;
  }
  return { item, fromDate, toDate, fromIndex, toIndex };
}
