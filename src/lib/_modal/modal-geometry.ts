export interface ModalBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export type ResizeDir =
  | "n"
  | "s"
  | "e"
  | "w"
  | "ne"
  | "nw"
  | "se"
  | "sw";

export const MODAL_RESIZE_DIRS: ResizeDir[] = [
  "n",
  "s",
  "e",
  "w",
  "ne",
  "nw",
  "se",
  "sw",
];

export interface SizeLimits {
  minWidth: number;
  minHeight: number;
  maxWidth: number;
  maxHeight: number;
}

export interface ViewportSize {
  width: number;
  height: number;
}

export const DEFAULT_MIN_WIDTH = 200;
export const DEFAULT_MIN_HEIGHT = 125;

/** 移动时保证标题栏可见的边距像素 */
export const HEADER_KEEP_PX = 36;
/** 移动时左右边缘至少保留在视口内的可见宽度 */
export const HORIZONTAL_KEEP_PX = 80;

function clamp(val: number, min: number, max: number): number {
  if (max < min) {
    return min;
  }
  return Math.min(Math.max(val, min), max);
}

/**
 * 把 getComputedStyle 或 CSS 长度字符串解析为像素数；`'none'`、空串、非数值回退到 fallback。
 */
export function toPxLimit(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim() !== "" && value.trim() !== "none") {
    const n = parseFloat(value);
    if (Number.isFinite(n)) {
      return n;
    }
  }
  return fallback;
}

/**
 * 移动弹窗：宽高保持不变，位置限制在视口内（保证水平至少露出 80px，标题栏纵向不飞出屏幕）。
 */
export function moveModalBox(
  start: ModalBox,
  dx: number,
  dy: number,
  viewport: ViewportSize,
  headerHeightPx: number = HEADER_KEEP_PX
): ModalBox {
  const minLeft = Math.min(HORIZONTAL_KEEP_PX - start.width, 0);
  const maxLeft = Math.max(viewport.width - HORIZONTAL_KEEP_PX, 0);
  const maxTop = Math.max(viewport.height - Math.min(headerHeightPx, viewport.height), 0);

  return {
    left: Math.round(clamp(start.left + dx, minLeft, maxLeft)),
    top: Math.round(clamp(start.top + dy, 0, maxTop)),
    width: start.width,
    height: start.height,
  };
}

/**
 * 按方向缩放弹窗：尊重 min/max 尺寸约束，西/北边缘缩放时保持对侧边缘锚定不动。
 */
export function resizeModalBox(
  start: ModalBox,
  dir: ResizeDir,
  dx: number,
  dy: number,
  limits: SizeLimits
): ModalBox {
  const minW = Math.max(1, limits.minWidth);
  const maxW = Math.max(minW, limits.maxWidth);
  const minH = Math.max(1, limits.minHeight);
  const maxH = Math.max(minH, limits.maxHeight);

  let width = start.width;
  let height = start.height;

  if (dir.includes("e")) {
    width = start.width + dx;
  } else if (dir.includes("w")) {
    width = start.width - dx;
  }
  if (dir.includes("s")) {
    height = start.height + dy;
  } else if (dir.includes("n")) {
    height = start.height - dy;
  }

  width = clamp(Math.round(width), minW, maxW);
  height = clamp(Math.round(height), minH, maxH);

  // 对侧边缘锚定：计算锚点坐标再反推 left/top，保证 min/max 夹取后锚点仍不动
  const rightAnchor = start.left + start.width;
  const bottomAnchor = start.top + start.height;

  return {
    left: dir.includes("w") ? rightAnchor - width : start.left,
    top: dir.includes("n") ? bottomAnchor - height : start.top,
    width,
    height,
  };
}

/**
 * 使一个持久化恢复的弹窗矩形适应当前视口与尺寸约束（避免小屏或分辨率变化后飞出屏幕）。
 */
export function fitModalBoxToViewport(
  box: ModalBox,
  viewport: ViewportSize,
  limits: SizeLimits
): ModalBox {
  const width = clamp(box.width, Math.max(1, limits.minWidth), Math.max(limits.minWidth, limits.maxWidth));
  const height = clamp(box.height, Math.max(1, limits.minHeight), Math.max(limits.minHeight, limits.maxHeight));

  const minLeft = Math.min(HORIZONTAL_KEEP_PX - width, 0);
  const maxLeft = Math.max(viewport.width - HORIZONTAL_KEEP_PX, 0);
  const maxTop = Math.max(viewport.height - Math.min(HEADER_KEEP_PX, viewport.height), 0);

  return {
    left: Math.round(clamp(box.left, minLeft, maxLeft)),
    top: Math.round(clamp(box.top, 0, maxTop)),
    width: Math.round(width),
    height: Math.round(height),
  };
}
