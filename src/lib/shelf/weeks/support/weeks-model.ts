import type { Vars } from "../../../../_type/core-types";
import type {
  TiWeeksItemMovePayload,
  TiWeeksItemRemovePayload,
  TiWeeksTimeSlotsChangePayload,
} from "../ti-weeks-types";
import { getWeeksItemDateKey } from "./weeks-items";

function clampIndex(i: number, len: number): number {
  if (!Number.isInteger(i) || i < 0) {
    return 0;
  }
  return i > len ? len : i;
}

function findFlatIndicesByDate(
  items: Vars[],
  date: string
): number[] {
  const out: number[] = [];
  for (let i = 0; i < items.length; i++) {
    if (getWeeksItemDateKey(items[i]) === date) {
      out.push(i);
    }
  }
  return out;
}

//-----------------------------------------------------
/**
 * `exampleModel` 回写：按 `fromDate/fromIndex/toDate/toIndex` 重排扁平 `items`。
 * 同天在原组槽位内换序；跨天更新移动项副本的 `date` 为目标日期并插入目标组，
 * 不改原对象与传入 `next`。
 */
export function applyWeeksItemMoveModel(
  payload: TiWeeksItemMovePayload,
  next: Vars
): { items: Vars[] } {
  const oldItems: Vars[] = Array.isArray(next?.items) ? next.items : [];
  const fromIndices = findFlatIndicesByDate(oldItems, payload.fromDate);
  const fromGroup = fromIndices.map((i) => oldItems[i]);
  if (
    payload.fromIndex < 0 ||
    payload.fromIndex >= fromGroup.length ||
    !oldItems.length
  ) {
    return { items: [...oldItems] };
  }

  if (payload.fromDate === payload.toDate) {
    const nextGroup = [...fromGroup];
    const [moved] = nextGroup.splice(payload.fromIndex, 1);
    nextGroup.splice(clampIndex(payload.toIndex, nextGroup.length), 0, moved);

    let ptr = 0;
    const fromSet = new Set(fromIndices);
    const items = oldItems.map((it, idx) =>
      fromSet.has(idx) ? nextGroup[ptr++] : it
    );
    return { items };
  }

  const nextFromGroup = [...fromGroup];
  const [movedRaw] = nextFromGroup.splice(payload.fromIndex, 1);
  const movedCopy: Vars = { ...movedRaw, date: payload.toDate };

  const toIndices = findFlatIndicesByDate(oldItems, payload.toDate);
  const nextToGroup = toIndices.map((i) => oldItems[i]);
  nextToGroup.splice(clampIndex(payload.toIndex, nextToGroup.length), 0, movedCopy);

  const fromSet = new Set(fromIndices);
  const toSet = new Set(toIndices);
  const items: Vars[] = [];
  let fromPtr = 0;
  let toPtr = 0;
  for (let i = 0; i < oldItems.length; i++) {
    if (fromSet.has(i)) {
      if (fromPtr < nextFromGroup.length) {
        items.push(nextFromGroup[fromPtr++]);
      }
    } else if (toSet.has(i)) {
      items.push(nextToGroup[toPtr++]);
    } else {
      items.push(oldItems[i]);
    }
  }
  while (toPtr < nextToGroup.length) {
    items.push(nextToGroup[toPtr++]);
  }
  return { items };
}

//-----------------------------------------------------
/**
 * `exampleModel` 回写：移除 `date` 当天第 `index` 项；找不到位置时尝试引用匹配。
 */
export function applyWeeksItemRemoveModel(
  payload: TiWeeksItemRemovePayload,
  next: Vars
): { items: Vars[] } {
  const oldItems: Vars[] = Array.isArray(next?.items) ? next.items : [];
  const dateIndices = findFlatIndicesByDate(oldItems, payload.date);
  let target = dateIndices[payload.index];
  if (target === undefined) {
    const byRef = oldItems.indexOf(payload.item);
    target = byRef >= 0 ? byRef : -1;
  }
  if (target < 0 || target >= oldItems.length) {
    return { items: [...oldItems] };
  }
  return { items: oldItems.filter((_, i) => i !== target) };
}

//-----------------------------------------------------
/**
 * `exampleModel` 回写：把新时间块数组写进 `dayTimeSlots[date].value`，
 * 保留该日其余 `TiTimeSlots` 配置与其他日期数据。
 */
export function applyWeeksTimeSlotsChangeModel(
  payload: TiWeeksTimeSlotsChangePayload,
  next: Vars
): { dayTimeSlots: Record<string, Partial<Vars>> } {
  const oldMap =
    next?.dayTimeSlots &&
    typeof next.dayTimeSlots === "object" &&
    !Array.isArray(next.dayTimeSlots)
      ? (next.dayTimeSlots as Record<string, Partial<Vars>>)
      : {};
  const oldDay = oldMap[payload.date] ?? {};
  return {
    dayTimeSlots: {
      ...oldMap,
      [payload.date]: {
        ...oldDay,
        value: payload.value,
      },
    },
  };
}
