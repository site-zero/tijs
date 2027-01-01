import { formatColorValue } from "./color-value";

export type HsvColor = {
  /** 色相，单位度，范围 `[0, 360)` */
  h: number;
  /** 饱和度，范围 `0..1` */
  s: number;
  /** 明度，范围 `0..1` */
  v: number;
};

function clamp01(n: number): number {
  if (!Number.isFinite(n)) {
    return 0;
  }
  return Math.min(1, Math.max(0, n));
}

function normalizeHue(h: number): number {
  if (!Number.isFinite(h)) {
    return 0;
  }
  return ((h % 360) + 360) % 360;
}

/**
 * HSV 转整数 RGB（`h` 为度，内部自动归一到 `[0, 360)`；`s`、`v` 自动钳制到 `0..1`）。
 */
export function hsvToRgb(
  h: number,
  s: number,
  v: number
): { r: number; g: number; b: number } {
  const hn = normalizeHue(h) / 60;
  const sn = clamp01(s);
  const vn = clamp01(v);
  const c = vn * sn;
  const x = c * (1 - Math.abs((hn % 2) - 1));
  const m = vn - c;
  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (hn < 1) {
    rp = c;
    gp = x;
  } else if (hn < 2) {
    rp = x;
    gp = c;
  } else if (hn < 3) {
    gp = c;
    bp = x;
  } else if (hn < 4) {
    gp = x;
    bp = c;
  } else if (hn < 5) {
    rp = x;
    bp = c;
  } else {
    rp = c;
    bp = x;
  }
  return {
    r: Math.round((rp + m) * 255),
    g: Math.round((gp + m) * 255),
    b: Math.round((bp + m) * 255),
  };
}

/**
 * RGB 转 HSV；无彩色（灰度/黑/白）时 `h` 返回 `0`，调用方需要保留原色相时应自行判断 `s > 0`。
 */
export function rgbToHsv(color: {
  r: number;
  g: number;
  b: number;
}): HsvColor {
  const r = clamp01(color.r / 255);
  const g = clamp01(color.g / 255);
  const b = clamp01(color.b / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d > 0) {
    if (max === r) {
      h = 60 * (((g - b) / d) % 6);
    } else if (max === g) {
      h = 60 * ((b - r) / d + 2);
    } else {
      h = 60 * ((r - g) / d + 4);
    }
  }
  return {
    h: normalizeHue(h),
    s: max === 0 ? 0 : d / max,
    v: max,
  };
}

/**
 * HSV 转 6 位大写 Hex（带 `#` 前缀）。
 */
export function hsvToHex(h: number, s: number, v: number): string {
  const { r, g, b } = hsvToRgb(h, s, v);
  return formatColorValue({ r, g, b, a: 1 }, "hex6") as string;
}
