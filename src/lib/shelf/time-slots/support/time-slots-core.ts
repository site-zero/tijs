import type { TiTimeSlotBlock } from "../ti-time-slots-types";

export type SlotRangeOptions = {
  step: number;
  minDuration: number;
  overlap: boolean;
  startMin: number;
  endMin: number;
};

export type TimeSlotTick = {
  minute: number;
  /** 相对轨道顶部的百分比位置（0–100）。 */
  top: number;
  /** 需要显示的标签文本；刻度被抽稀时为 null。 */
  label: string | null;
  isMajor: boolean;
};

export type MinuteInterval = {
  start: number;
  end: number;
};

const TIME_TEXT_RE = /^(?:([01]?\d|2[0-3]):([0-5]\d)|24:00)$/;

/**
 * 把 `"HH:mm"` 严格换算为距 00:00 的分钟整数（支持 `"24:00"` = 1440）。
 * 非法格式、超出当天范围或分钟 >= 60 时返回 `fallback`。
 */
export function toMinutes(value: unknown, fallback = 0): number {
  if (typeof value !== "string") {
    return fallback;
  }
  const m = TIME_TEXT_RE.exec(value.trim());
  if (!m) {
    return fallback;
  }
  if (m[1] === undefined) {
    return 24 * 60;
  }
  return Number(m[1]) * 60 + Number(m[2]);
}

/** 判断输入是否为合法的当天 `"HH:mm"` / `"24:00"` 时间字符串。 */
export function isValidTimeText(value: unknown): boolean {
  return typeof value === "string" && TIME_TEXT_RE.test(value.trim());
}

/** 把分钟整数格式化为补零的 `"HH:mm"`（先取整并钳制到 `[0, 1440]`）。 */
export function toTimeText(minutes: number): string {
  if (!Number.isFinite(minutes)) {
    return "00:00";
  }
  const total = Math.min(24 * 60, Math.max(0, Math.round(minutes)));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** 解析有效步长：非有限正数回退 30，正小数步长取整并保证至少 1 分钟。 */
export function resolveStep(step?: number): number {
  if (!Number.isFinite(step) || (step as number) <= 0) {
    return 30;
  }
  return Math.max(1, Math.round(step as number));
}

/** 解析最小块时长：非有限正数回退有效 `step`。 */
export function resolveMinDuration(
  minDuration: number | undefined,
  step: number
): number {
  const st = resolveStep(step);
  if (!Number.isFinite(minDuration) || (minDuration as number) <= 0) {
    return st;
  }
  return Math.max(1, Math.round(minDuration as number));
}

/** 解析重叠左缩进步长：非正数或非有限数回退 14。 */
export function resolveIndentStep(indentStep?: number): number {
  if (!Number.isFinite(indentStep) || (indentStep as number) <= 0) {
    return 14;
  }
  return indentStep as number;
}

/**
 * 解析轨道上下界：合法 `HH:mm` 且落在 00:00–24:00 内才采用；单端非法回退该端默认，
 * 若最终不满足 `endMin > startMin` 则整体回退 `[0, 1440]`。
 */
export function resolveTrackRange(
  startTime?: string,
  endTime?: string
): { startMin: number; endMin: number } {
  const startMin = isValidTimeText(startTime) ? toMinutes(startTime) : 0;
  const endMin = isValidTimeText(endTime) ? toMinutes(endTime) : 24 * 60;
  if (endMin <= startMin) {
    return { startMin: 0, endMin: 24 * 60 };
  }
  return { startMin, endMin };
}

/** 由组件 Props 一次性构造已归一化的轨道数值配置。 */
export function resolveSlotOptions(input: {
  step?: number;
  minDuration?: number;
  overlap?: boolean;
  startTime?: string;
  endTime?: string;
}): SlotRangeOptions {
  const step = resolveStep(input.step);
  const range = resolveTrackRange(input.startTime, input.endTime);
  return {
    step,
    minDuration: resolveMinDuration(input.minDuration, step),
    overlap: input.overlap === true,
    startMin: range.startMin,
    endMin: range.endMin,
  };
}

/** 对位移增量（分钟）按 `step` 四舍五入吸附，非有限位移吸附为 0。 */
export function snapDelta(rawDeltaMin: number, step: number): number {
  if (!Number.isFinite(rawDeltaMin)) {
    return 0;
  }
  const st = resolveStep(step);
  return Math.round(rawDeltaMin / st) * st;
}

/** 半开区间 `[start, end)` 重叠判断：首尾相接不算重叠。 */
export function rangesOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/** 提取块的有效分钟区间；时间非法或 `end <= start` 时返回 null。 */
export function getBlockRange(
  block: TiTimeSlotBlock | undefined | null
): MinuteInterval | null {
  if (!block || !isValidTimeText(block.start) || !isValidTimeText(block.end)) {
    return null;
  }
  const start = toMinutes(block.start);
  const end = toMinutes(block.end);
  if (end <= start) {
    return null;
  }
  return { start, end };
}

/** 判断候选区间 `[start, end)` 在给定索引集合的块中是否完全不重叠且位于轨道内。 */
export function isRangeFreeForBlocks(
  blocks: readonly TiTimeSlotBlock[],
  ignoreIndices: ReadonlySet<number>,
  start: number,
  end: number,
  trackStart: number,
  trackEnd: number
): boolean {
  if (start < trackStart || end > trackEnd || end <= start) {
    return false;
  }
  for (let i = 0; i < blocks.length; i++) {
    if (ignoreIndices.has(i)) {
      continue;
    }
    const r = getBlockRange(blocks[i]);
    if (!r) {
      continue;
    }
    if (rangesOverlap(start, end, r.start, r.end)) {
      return false;
    }
  }
  return true;
}

function _sortStartMinute(block: TiTimeSlotBlock): number {
  const r = getBlockRange(block);
  return r ? r.start : Number.MAX_SAFE_INTEGER;
}

function _slotCompareKey(block: TiTimeSlotBlock): string {
  const r = getBlockRange(block);
  const id = block.id === undefined || block.id === null ? "" : String(block.id);
  if (!r) {
    return `invalid||${id}`;
  }
  return `${r.start}|${r.end}|${id}`;
}

/** 按 `start` 分钟升序稳定排序并克隆块对象（同 start 保持原相对顺序，无效时间的块排在末尾且保持原顺序）。 */
export function sortSlotBlocksByStart(
  blocks: readonly TiTimeSlotBlock[]
): TiTimeSlotBlock[] {
  return blocks
    .map((block, index) => ({ block: { ...block }, startMin: _sortStartMinute(block), index }))
    .sort((a, b) => a.startMin - b.startMin || a.index - b.index)
    .map((it) => it.block);
}

/**
 * 比较两份块数组的调度内容是否一致（按规范化后的起止分钟与 `id` 做多重集比较，
 * 不受同 start 平局顺序或 `"9:00"`/`"09:00"` 文本格式差异影响）。
 */
export function isSameSlotBlocks(
  a: readonly TiTimeSlotBlock[],
  b: readonly TiTimeSlotBlock[]
): boolean {
  if (a.length !== b.length) {
    return false;
  }
  const counts = new Map<string, number>();
  for (const block of a) {
    const k = _slotCompareKey(block);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  for (const block of b) {
    const k = _slotCompareKey(block);
    const n = counts.get(k) ?? 0;
    if (n <= 0) {
      return false;
    }
    counts.set(k, n - 1);
  }
  return true;
}

/**
 * 生成刻度网格线与标签：网格按 `step` 从 `startMin` 到 `endMin`（不含上界本身），
 * 标签按 `max(step, ceil(30/step)*step)` 抽稀并优先落在整点/半点刻度上。
 */
export function buildSlotTicks(
  startMin: number,
  endMin: number,
  step: number
): TimeSlotTick[] {
  const st = resolveStep(step);
  const span = endMin - startMin;
  if (!Number.isFinite(span) || span <= 0) {
    return [];
  }
  const labelStep = Math.max(st, Math.ceil(30 / st) * st);
  const ticks: TimeSlotTick[] = [];
  for (let t = startMin; t < endMin; t += st) {
    const isMajor = t === startMin || t % labelStep === 0;
    ticks.push({
      minute: t,
      top: ((t - startMin) / span) * 100,
      label: isMajor ? toTimeText(t) : null,
      isMajor,
    });
  }
  return ticks;
}

/**
 * 计算重叠层级 `level`：按区间起点升序贪心最小着色（半开区间，首尾相接可复用同一层）。
 * 同时相交的块分到不同 `level`，互不重叠的块优先复用 `level=0`。
 */
export function computeOverlapLevels(
  intervals: readonly MinuteInterval[]
): number[] {
  const order = intervals
    .map((iv, index) => ({ start: iv.start, end: iv.end, index }))
    .sort((a, b) => a.start - b.start || a.end - b.end || a.index - b.index);
  const levels = new Array<number>(intervals.length).fill(0);
  const placed: { start: number; end: number; level: number }[] = [];

  for (const cur of order) {
    const used = new Set<number>();
    for (const p of placed) {
      if (rangesOverlap(cur.start, cur.end, p.start, p.end)) {
        used.add(p.level);
      }
    }
    let level = 0;
    while (used.has(level)) {
      level++;
    }
    levels[cur.index] = level;
    placed.push({ start: cur.start, end: cur.end, level });
  }
  return levels;
}

/** 左缩进上限：`min(轨道宽度 * 30%, 固定上限 48px)`，轨道宽度未知时取 48px。 */
export function getOverlapMaxLeftIndent(trackWidthPx?: number): number {
  const cap = 48;
  if (Number.isFinite(trackWidthPx) && (trackWidthPx as number) > 0) {
    return Math.max(0, Math.min((trackWidthPx as number) * 0.3, cap));
  }
  return cap;
}

/** 计算块的左侧缩进像素：`min(level * indentStep, maxLeftIndentPx)`。 */
export function computeBlockLeftIndent(
  level: number,
  indentStep = 14,
  trackWidthPx?: number
): number {
  const lv = Number.isFinite(level) ? Math.max(0, Math.floor(level)) : 0;
  const raw = lv * resolveIndentStep(indentStep);
  return Math.min(raw, getOverlapMaxLeftIndent(trackWidthPx));
}
