import * as DateTime from "../../../../core/time/datetime";

export type WeekDateParts = {
  year: number;
  month: number;
  day: number;
};

const MS_PER_DAY = 86400000;

//-----------------------------------------------------
function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

//-----------------------------------------------------
/** UTC 正午毫秒，避开夏令时与本地时区跨日偏移（兼容 0-99 年份）。 */
function utcNoonMs(parts: WeekDateParts): number {
  const dt = new Date(0);
  dt.setUTCFullYear(parts.year, parts.month - 1, parts.day);
  dt.setUTCHours(12, 0, 0, 0);
  return dt.getTime();
}

//-----------------------------------------------------
function isValidParts(y: number, m: number, d: number): boolean {
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) {
    return false;
  }
  if (y < 1 || y > 9999 || m < 1 || m > 12 || d < 1 || d > 31) {
    return false;
  }
  const dt = new Date(utcNoonMs({ year: y, month: m, day: d }));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

//-----------------------------------------------------
export function normalizeWeekBegin(value?: unknown): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 6) {
    return 0;
  }
  return n;
}

//-----------------------------------------------------
/**
 * 把 `Date` / 毫秒时间戳 / `"yyyy-MM-dd"` / ISO 字符串解析为纯日历日期字段。
 * 纯日期字符串直接取年月日，不做时区换算；非法日期返回 `null`。
 */
export function parseWeekDateParts(input: any): WeekDateParts | null {
  if (input === null || input === undefined || input === "") {
    return null;
  }
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) {
      return null;
    }
    return {
      year: input.getFullYear(),
      month: input.getMonth() + 1,
      day: input.getDate(),
    };
  }
  if (typeof input === "number") {
    if (!Number.isFinite(input)) {
      return null;
    }
    return parseWeekDateParts(new Date(input));
  }
  if (typeof input === "string") {
    const s = input.trim();
    const m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:\D|$)/.exec(s);
    if (m) {
      const y = Number(m[1]);
      const mo = Number(m[2]);
      const d = Number(m[3]);
      return isValidParts(y, mo, d) ? { year: y, month: mo, day: d } : null;
    }
    const mq = /^(\d{4})(\d{2})(\d{2})$/.exec(s);
    if (mq) {
      const y = Number(mq[1]);
      const mo = Number(mq[2]);
      const d = Number(mq[3]);
      return isValidParts(y, mo, d) ? { year: y, month: mo, day: d } : null;
    }
    if (!/^\d{4}/.test(s) && s !== "today" && s !== "now") {
      return null;
    }
    try {
      const parsed = DateTime.parse(s);
      if (parsed && !Number.isNaN(parsed.getTime())) {
        return {
          year: parsed.getFullYear(),
          month: parsed.getMonth() + 1,
          day: parsed.getDate(),
        };
      }
    } catch {
      return null;
    }
    return null;
  }
  return null;
}

//-----------------------------------------------------
export function formatDayKey(parts: WeekDateParts): string {
  return [
    String(parts.year).padStart(4, "0"),
    pad2(parts.month),
    pad2(parts.day),
  ].join("-");
}

//-----------------------------------------------------
export function normalizeDayKey(input: any): string | null {
  const parts = parseWeekDateParts(input);
  return parts ? formatDayKey(parts) : null;
}

//-----------------------------------------------------
export function getTodayDateParts(today?: any): WeekDateParts {
  const fromProp = parseWeekDateParts(today);
  if (fromProp) {
    return fromProp;
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

//-----------------------------------------------------
export function getDayInWeek(parts: WeekDateParts): number {
  return new Date(utcNoonMs(parts)).getUTCDay();
}

//-----------------------------------------------------
/**
 * 由基准日期与 `weekBegin` 计算一周 7 天的 `"yyyy-MM-dd"` 键。
 */
export function buildWeekDateKeys(
  anchor: any,
  weekBegin: unknown = 0
): string[] {
  const parts = parseWeekDateParts(anchor) ?? getTodayDateParts();
  const wb = normalizeWeekBegin(weekBegin);
  const anchorMs = utcNoonMs(parts);
  const dow = new Date(anchorMs).getUTCDay();
  const headOffset = (dow - wb + 7) % 7;
  const startMs = anchorMs - headOffset * MS_PER_DAY;

  const keys: string[] = [];
  for (let i = 0; i < 7; i++) {
    const dt = new Date(startMs + i * MS_PER_DAY);
    keys.push(
      formatDayKey({
        year: dt.getUTCFullYear(),
        month: dt.getUTCMonth() + 1,
        day: dt.getUTCDate(),
      })
    );
  }
  return keys;
}

//-----------------------------------------------------
export function shiftDayKey(key: string, offsetDays: number): string {
  const parts = parseWeekDateParts(key) ?? getTodayDateParts();
  const dt = new Date(utcNoonMs(parts) + offsetDays * MS_PER_DAY);
  return formatDayKey({
    year: dt.getUTCFullYear(),
    month: dt.getUTCMonth() + 1,
    day: dt.getUTCDate(),
  });
}

//-----------------------------------------------------
/** 按 `valueType` / `valueFormat` 把 `"yyyy-MM-dd"` 转为 `change` 输出值。 */
export function formatWeeksEmitValue(
  key: string,
  valueType: "date" | "str" | "ms",
  valueFormat = "yyyy-MM-dd"
): string | Date | number {
  const parts = parseWeekDateParts(key) ?? getTodayDateParts();
  const localDate = new Date(
    parts.year,
    parts.month - 1,
    parts.day,
    0,
    0,
    0,
    0
  );
  if (valueType === "date") {
    return localDate;
  }
  if (valueType === "ms") {
    return localDate.getTime();
  }
  const fmtDate = new Date(
    parts.year,
    parts.month - 1,
    parts.day,
    12,
    0,
    0,
    0
  );
  return DateTime.format(fmtDate, { fmt: valueFormat || "yyyy-MM-dd" });
}
