import type { TiTimeSlotBlock } from "../ti-time-slots-types";
import {
  getBlockRange,
  isRangeFreeForBlocks,
  resolveMinDuration,
  resolveSlotOptions,
  snapDelta,
  toTimeText,
  type SlotRangeOptions,
} from "./time-slots-core";

export type SlotDragInput = {
  blocks: readonly TiTimeSlotBlock[];
  /** 被拖拽块在 `blocks` 中的索引（纯函数返回数组保持与输入相同的索引顺序）。 */
  blockIndex: number;
  options: SlotRangeOptions;
};

export type SlotDeltaDragInput = SlotDragInput & {
  /** 自拖拽起点累积的原始分钟位移（纯函数内部按 `step` 对位移增量取整）。 */
  rawDeltaMin: number;
};

/** 从松散数值参数构造 `SlotRangeOptions` 的便捷封装（供业务复用与测试）。 */
export function createSlotDragOptions(props: {
  step?: number;
  minDuration?: number;
  overlap?: boolean;
  startTime?: string;
  endTime?: string;
}): SlotRangeOptions {
  return resolveSlotOptions(props);
}

function _cloneBlocks(blocks: readonly TiTimeSlotBlock[]): TiTimeSlotBlock[] {
  return blocks.map((b) => ({ ...b }));
}

function _clampOrNull(value: number, lo: number, hi: number): number | null {
  if (!Number.isFinite(value) || lo > hi) {
    return null;
  }
  return Math.min(hi, Math.max(lo, value));
}

function _rangeCollidesWithOthers(
  blocks: readonly TiTimeSlotBlock[],
  ignore: ReadonlySet<number>,
  ranges: readonly { start: number; end: number }[]
): boolean {
  for (const r of ranges) {
    if (
      !isRangeFreeForBlocks(
        blocks,
        ignore,
        r.start,
        r.end,
        Number.NEGATIVE_INFINITY,
        Number.POSITIVE_INFINITY
      )
    ) {
      return true;
    }
  }
  return false;
}

/**
 * 查找当前块下方连续首尾相接（`next.start === prev.end`）的非 disabled 后续块链索引。
 * 返回索引数组首项为 `blockIndex`；当前块 disabled 或区间非法时返回空数组。
 */
export function findAttachedChainIndices(
  blocks: readonly TiTimeSlotBlock[],
  blockIndex: number
): number[] {
  const first = blocks[blockIndex];
  const firstRange = getBlockRange(first);
  if (!first || first.disabled || !firstRange) {
    return [];
  }

  const chain = [blockIndex];
  const inChain = new Set(chain);
  let tailEnd = firstRange.end;

  while (true) {
    let best = -1;
    let bestEnd = Number.POSITIVE_INFINITY;
    for (let i = 0; i < blocks.length; i++) {
      if (inChain.has(i)) {
        continue;
      }
      const b = blocks[i];
      if (!b || b.disabled) {
        continue;
      }
      const r = getBlockRange(b);
      if (!r || r.start !== tailEnd) {
        continue;
      }
      if (
        best === -1 ||
        r.end < bestEnd ||
        (r.end === bestEnd && i < best)
      ) {
        best = i;
        bestEnd = r.end;
      }
    }
    if (best === -1) {
      break;
    }
    inChain.add(best);
    chain.push(best);
    const r = getBlockRange(blocks[best]);
    if (!r) {
      break;
    }
    tailEnd = r.end;
  }
  return chain;
}

/** 查找与当前块尾部紧贴的非 disabled 单块（下一块），没有时返回 -1。 */
export function findAdjacentBottomIndex(
  blocks: readonly TiTimeSlotBlock[],
  blockIndex: number
): number {
  const curRange = getBlockRange(blocks[blockIndex]);
  if (!curRange) {
    return -1;
  }
  let best = -1;
  let bestEnd = Number.POSITIVE_INFINITY;
  for (let i = 0; i < blocks.length; i++) {
    if (i === blockIndex) {
      continue;
    }
    const b = blocks[i];
    if (!b || b.disabled) {
      continue;
    }
    const r = getBlockRange(b);
    if (!r || r.start !== curRange.end) {
      continue;
    }
    if (best === -1 || r.end < bestEnd || (r.end === bestEnd && i < best)) {
      best = i;
      bestEnd = r.end;
    }
  }
  return best;
}

/**
 * 手势 1 · 拖中间：只平移当前块（保持时长），不带动相邻块。
 * `overlap=false` 时 `delta` 被钳制在不与其他块重叠（允许首尾相接）且不越出轨道的范围内。
 */
export function computeMiddleMoveDrag(
  input: SlotDeltaDragInput
): TiTimeSlotBlock[] | null {
  const { blocks, blockIndex } = input;
  const opt = input.options;
  const cur = blocks[blockIndex];
  const r = getBlockRange(cur);
  if (!cur || cur.disabled || !r) {
    return null;
  }

  const delta = snapDelta(input.rawDeltaMin, opt.step);
  let minDelta = opt.startMin - r.start;
  let maxDelta = opt.endMin - r.end;

  if (!opt.overlap) {
    for (let i = 0; i < blocks.length; i++) {
      if (i === blockIndex) {
        continue;
      }
      const other = getBlockRange(blocks[i]);
      if (!other) {
        continue;
      }
      if (other.start >= r.end) {
        maxDelta = Math.min(maxDelta, other.start - r.end);
      } else if (other.end <= r.start) {
        minDelta = Math.max(minDelta, other.end - r.start);
      }
    }
  }

  const applied = _clampOrNull(delta, minDelta, maxDelta);
  if (applied === null) {
    return _cloneBlocks(blocks);
  }

  const ns = r.start + applied;
  const ne = r.end + applied;
  if (
    !opt.overlap &&
    !isRangeFreeForBlocks(
      blocks,
      new Set([blockIndex]),
      ns,
      ne,
      opt.startMin,
      opt.endMin
    )
  ) {
    return _cloneBlocks(blocks);
  }

  return blocks.map((b, i) =>
    i === blockIndex
      ? { ...b, start: toTimeText(ns), end: toTimeText(ne) }
      : { ...b }
  );
}

/**
 * 手势 2 · 拖上部：当前块带着下方连续非 disabled 吸附链整体平移同一个 `deltaMin`。
 * `overlap=false` 时整链统一钳制，不越出 `[T0, T1]` 且不与链外任何块重叠。
 */
export function computeTopChainDrag(
  input: SlotDeltaDragInput
): TiTimeSlotBlock[] | null {
  const { blocks, blockIndex } = input;
  const opt = input.options;
  const cur = blocks[blockIndex];
  const r = getBlockRange(cur);
  if (!cur || cur.disabled || !r) {
    return null;
  }

  const chain = findAttachedChainIndices(blocks, blockIndex);
  if (chain.length === 0) {
    return null;
  }
  const chainSet = new Set(chain);
  const ranges = chain.map((idx) => getBlockRange(blocks[idx])!);
  const chainStart = Math.min(...ranges.map((it) => it.start));
  const chainEnd = Math.max(...ranges.map((it) => it.end));

  let minDelta = opt.startMin - chainStart;
  let maxDelta = opt.endMin - chainEnd;

  if (!opt.overlap) {
    for (let i = 0; i < blocks.length; i++) {
      if (chainSet.has(i)) {
        continue;
      }
      const other = getBlockRange(blocks[i]);
      if (!other) {
        continue;
      }
      if (other.start >= chainEnd) {
        maxDelta = Math.min(maxDelta, other.start - chainEnd);
      } else if (other.end <= chainStart) {
        minDelta = Math.max(minDelta, other.end - chainStart);
      }
    }
  }

  const applied = _clampOrNull(snapDelta(input.rawDeltaMin, opt.step), minDelta, maxDelta);
  if (applied === null) {
    return _cloneBlocks(blocks);
  }

  const nextRanges = ranges.map((it) => ({
    start: it.start + applied,
    end: it.end + applied,
  }));

  if (
    !opt.overlap &&
    nextRanges.some(
      (nr) =>
        !isRangeFreeForBlocks(
          blocks,
          chainSet,
          nr.start,
          nr.end,
          opt.startMin,
          opt.endMin
        )
    )
  ) {
    return _cloneBlocks(blocks);
  }

  const rangeByIndex = new Map<number, { start: number; end: number }>();
  chain.forEach((idx, k) => rangeByIndex.set(idx, nextRanges[k]));

  return blocks.map((b, i) => {
    const nr = rangeByIndex.get(i);
    if (!nr) {
      return { ...b };
    }
    return { ...b, start: toTimeText(nr.start), end: toTimeText(nr.end) };
  });
}

/**
 * 手势 3 · 拖下部：上边不动只改 `end`。
 * 下方有紧贴非 disabled 块 B 时移动 A/B 公共交界（同时改 A.end 与 B.start，钳制 A 与 B 都 >= minDuration）；
 * 无吸附下块时按 `overlap` 规则钳制在 `[start + minDuration, T1]` 或下一静止块 `start` 以内。
 */
export function computeBottomResizeDrag(
  input: SlotDeltaDragInput
): TiTimeSlotBlock[] | null {
  const { blocks, blockIndex } = input;
  const opt = input.options;
  const minDur = resolveMinDuration(opt.minDuration, opt.step);
  const cur = blocks[blockIndex];
  const r = getBlockRange(cur);
  if (!cur || cur.disabled || !r) {
    return null;
  }

  const desiredEnd = r.end + snapDelta(input.rawDeltaMin, opt.step);
  const adjIndex = findAdjacentBottomIndex(blocks, blockIndex);

  if (adjIndex >= 0) {
    const br = getBlockRange(blocks[adjIndex])!;
    const lo = Math.max(opt.startMin, r.start + minDur);
    const hi = Math.min(opt.endMin, br.end - minDur);
    const newEnd = _clampOrNull(desiredEnd, lo, hi);
    if (newEnd === null) {
      return _cloneBlocks(blocks);
    }

    if (
      !opt.overlap &&
      _rangeCollidesWithOthers(
        blocks,
        new Set([blockIndex, adjIndex]),
        [
          { start: r.start, end: newEnd },
          { start: newEnd, end: br.end },
        ]
      )
    ) {
      return _cloneBlocks(blocks);
    }

    return blocks.map((b, i) => {
      if (i === blockIndex) {
        return { ...b, end: toTimeText(newEnd) };
      }
      if (i === adjIndex) {
        return { ...b, start: toTimeText(newEnd) };
      }
      return { ...b };
    });
  }

  const lo = Math.max(opt.startMin, r.start + minDur);
  let hi = opt.endMin;
  if (!opt.overlap) {
    for (let i = 0; i < blocks.length; i++) {
      if (i === blockIndex) {
        continue;
      }
      const other = getBlockRange(blocks[i]);
      if (!other) {
        continue;
      }
      if (other.start >= r.end) {
        hi = Math.min(hi, other.start);
      }
    }
  }

  const newEnd = _clampOrNull(desiredEnd, lo, hi);
  if (newEnd === null) {
    return _cloneBlocks(blocks);
  }

  if (
    !opt.overlap &&
    !isRangeFreeForBlocks(
      blocks,
      new Set([blockIndex]),
      r.start,
      newEnd,
      opt.startMin,
      opt.endMin
    )
  ) {
    return _cloneBlocks(blocks);
  }

  return blocks.map((b, i) =>
    i === blockIndex ? { ...b, end: toTimeText(newEnd) } : { ...b }
  );
}
