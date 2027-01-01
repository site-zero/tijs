import type {
  InputColorResolvedType,
  InputColorValue,
  InputColorValueType,
} from "../ti-input-color-types";

export type NormalizedColor = {
  r: number;
  g: number;
  b: number;
  a: number;
};

const RESOLVED_TYPES: InputColorResolvedType[] = [
  "rgb",
  "rgba",
  "rgb-tuple",
  "rgba-tuple",
  "alpha",
  "gray",
  "hex3",
  "hex6",
];

const HEX_COLOR_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const NUM_TOKEN = "[+-]?(?:\\d+\\.?\\d*|\\.\\d+)";
const RGB_FUNC_RE = new RegExp(
  `^rgb\\(\\s*(${NUM_TOKEN})\\s*,\\s*(${NUM_TOKEN})\\s*,\\s*(${NUM_TOKEN})\\s*\\)$`,
  "i"
);
const RGBA_FUNC_RE = new RegExp(
  `^rgba\\(\\s*(${NUM_TOKEN})\\s*,\\s*(${NUM_TOKEN})\\s*,\\s*(${NUM_TOKEN})\\s*,\\s*(${NUM_TOKEN})\\s*\\)$`,
  "i"
);

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function clampByte(n: number): number {
  return clamp(Math.round(n), 0, 255);
}

function toHex2(n: number): string {
  return clampByte(n).toString(16).toUpperCase().padStart(2, "0");
}

function toHex1(n: number): string {
  return Math.round(clampByte(n) / 17).toString(16).toUpperCase();
}

function parseHexBody(body: string, a = 1): NormalizedColor {
  if (body.length === 3) {
    return {
      r: parseInt(body[0] + body[0], 16),
      g: parseInt(body[1] + body[1], 16),
      b: parseInt(body[2] + body[2], 16),
      a,
    };
  }
  return {
    r: parseInt(body.slice(0, 2), 16),
    g: parseInt(body.slice(2, 4), 16),
    b: parseInt(body.slice(4, 6), 16),
    a,
  };
}

function isValidResolvedType(t: unknown): t is InputColorResolvedType {
  return typeof t === "string" && (RESOLVED_TYPES as string[]).includes(t);
}

/**
 * 透明度统一保留最多两位小数并去掉尾零，消除 `0.1 + 0.2` 之类的浮点长尾。
 */
export function roundAlpha(a: number): number {
  if (!Number.isFinite(a)) {
    return 1;
  }
  return clamp(Math.round(a * 100) / 100, 0, 1);
}

/**
 * 按 Rec.601 亮度公式计算 0..255 整数灰度值。
 */
export function grayFromRgb(color: { r: number; g: number; b: number }): number {
  const { r, g, b } = color;
  return Math.round(0.299 * r + 0.587 * g + 0.114 * b);
}

/**
 * 解析 8 种输出形态对应的输入值为内部 `NormalizedColor`；非法输入一律返回 `null` 不抛错。
 * 字符串 RGB 通道越界视为非法；元组中的有限数字按范围钳制；数字仅接受 `[0,255]` 或在 `(0,1)` 内的透明度。
 */
export function parseColorInput(
  value: unknown,
  valueType?: InputColorValueType,
): NormalizedColor | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      return null;
    }
    // 显式 alpha 类型下允许精确表达 0 与 1（auto 下 0/1 仍按整数灰度处理）
    if (valueType === "alpha") {
      if (value >= 0 && value <= 1) {
        return { r: 0, g: 0, b: 0, a: value };
      }
      return null;
    }
    if (value > 0 && value < 1) {
      return { r: 0, g: 0, b: 0, a: value };
    }
    if (value < 0 || value > 255) {
      return null;
    }
    const v = Math.round(value);
    return { r: v, g: v, b: v, a: 1 };
  }
  if (Array.isArray(value)) {
    if (value.length !== 3 && value.length !== 4) {
      return null;
    }
    for (const ch of value) {
      if (typeof ch !== "number" || !Number.isFinite(ch)) {
        return null;
      }
    }
    return {
      r: clampByte(value[0]),
      g: clampByte(value[1]),
      b: clampByte(value[2]),
      a: value.length === 4 ? clamp(value[3], 0, 1) : 1,
    };
  }
  if (typeof value === "string") {
    const s = value.trim();
    if (!s) {
      return null;
    }
    if (HEX_COLOR_RE.test(s)) {
      return parseHexBody(s.slice(1));
    }
    let m = RGB_FUNC_RE.exec(s);
    if (m) {
      const r = Number(m[1]);
      const g = Number(m[2]);
      const b = Number(m[3]);
      if (r < 0 || r > 255 || g < 0 || g > 255 || b < 0 || b > 255) {
        return null;
      }
      return { r: Math.round(r), g: Math.round(g), b: Math.round(b), a: 1 };
    }
    m = RGBA_FUNC_RE.exec(s);
    if (m) {
      const r = Number(m[1]);
      const g = Number(m[2]);
      const b = Number(m[3]);
      const a = Number(m[4]);
      if (
        r < 0 ||
        r > 255 ||
        g < 0 ||
        g > 255 ||
        b < 0 ||
        b > 255 ||
        a < 0 ||
        a > 1
      ) {
        return null;
      }
      return { r: Math.round(r), g: Math.round(g), b: Math.round(b), a };
    }
    return null;
  }
  return null;
}

/**
 * 解析当前生效的输出类型：显式 `valueType` 优先；`auto` 按输入形态推断，推断不出回退 `fallbackType`。
 */
export function resolveValueType(
  value: unknown,
  valueType: InputColorValueType = "auto",
  fallbackType: InputColorResolvedType = "hex6"
): InputColorResolvedType {
  if (valueType && valueType !== "auto") {
    return isValidResolvedType(valueType) ? valueType : fallbackType;
  }
  if (typeof value === "string") {
    const s = value.trim();
    if (/^#[0-9a-f]{3}$/i.test(s)) {
      return "hex3";
    }
    if (/^#[0-9a-f]{6}$/i.test(s)) {
      return "hex6";
    }
    if (/^rgb\(/i.test(s)) {
      return "rgb";
    }
    if (/^rgba\(/i.test(s)) {
      return "rgba";
    }
    return fallbackType;
  }
  if (Array.isArray(value)) {
    if (value.length === 3) {
      return "rgb-tuple";
    }
    if (value.length === 4) {
      return "rgba-tuple";
    }
    return fallbackType;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    if (value > 0 && value < 1) {
      return "alpha";
    }
    if (value >= 0 && value <= 255) {
      return "gray";
    }
  }
  return fallbackType;
}

/**
 * 将内部颜色格式化为目标类型的值（字符串小写无空格、hex 大写、数组为新数组、alpha 已取两位小数）。
 */
export function formatColorValue(
  color: NormalizedColor,
  targetType: InputColorResolvedType
): InputColorValue {
  const r = clampByte(color.r);
  const g = clampByte(color.g);
  const b = clampByte(color.b);
  const a = roundAlpha(color.a);

  switch (targetType) {
    case "rgb":
      return `rgb(${r},${g},${b})`;
    case "rgba":
      return `rgba(${r},${g},${b},${a})`;
    case "rgb-tuple":
      return [r, g, b];
    case "rgba-tuple":
      return [r, g, b, a];
    case "alpha":
      return a;
    case "gray":
      return grayFromRgb({ r, g, b });
    case "hex3":
      return `#${toHex1(r)}${toHex1(g)}${toHex1(b)}`;
    case "hex6":
    default:
      return `#${toHex2(r)}${toHex2(g)}${toHex2(b)}`;
  }
}

/**
 * 预览色块上层叠加使用的 `rgba(r,g,b,a)` 字符串。
 */
export function colorToCss(color: NormalizedColor): string {
  const r = clampByte(color.r);
  const g = clampByte(color.g);
  const b = clampByte(color.b);
  return `rgba(${r},${g},${b},${roundAlpha(color.a)})`;
}

//-----------------------------------------------------
function relativeLuminance(color: { r: number; g: number; b: number }): number {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(color.r) + 0.7152 * lin(color.g) + 0.0722 * lin(color.b);
}

function contrastRatio(
  a: { r: number; g: number; b: number },
  b: { r: number; g: number; b: number }
): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * 计算 HEX 色板的底色与可读文字色：默认取 RGB 反色（`255 - 通道值`），
 * 当反色与底色对比度低于 3:1（如中灰反中灰）时回退为对比更高的纯黑或纯白。
 */
export function hexContrastPair(hex: string): {
  backgroundColor: string;
  color: string;
} | null {
  const body = hex.startsWith("#") ? hex : `#${hex}`;
  const parsed = parseColorInput(body);
  if (!parsed) {
    return null;
  }
  const backgroundColor = formatColorValue(parsed, "hex6") as string;
  const inv = { r: 255 - parsed.r, g: 255 - parsed.g, b: 255 - parsed.b };
  let color = `rgb(${inv.r},${inv.g},${inv.b})`;
  if (contrastRatio(parsed, inv) < 3) {
    color = relativeLuminance(parsed) > 0.179 ? "#000000" : "#FFFFFF";
  }
  return { backgroundColor, color };
}
