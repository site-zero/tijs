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

/** 弹窗当前贴住（含越出）视口四条边的状态 */
export interface EdgeFlags {
  left: boolean;
  right: boolean;
  top: boolean;
  bottom: boolean;
}

/** 判定贴边的像素容差（兼容亚像素定位与 transform 过渡后的细小偏差） */
export const VIEWPORT_EDGE_EPS_PX = 2;

/** 按弹窗矩形与视口尺寸计算四边贴边状态 */
export function getTouchedEdgesFromBox(
  box: ModalBox,
  viewport: ViewportSize,
  eps: number = VIEWPORT_EDGE_EPS_PX
): EdgeFlags {
  return {
    left: box.left <= eps,
    top: box.top <= eps,
    right: box.left + box.width >= viewport.width - eps,
    bottom: box.top + box.height >= viewport.height - eps,
  };
}

/** 未发生自定义拖动时，按 position 初始停靠推断四边贴边状态 */
export function getInitialPositionEdges(position?: string): EdgeFlags {
  const tokens = (position || "center").split("-");
  return {
    left: tokens.includes("left"),
    right: tokens.includes("right"),
    top: tokens.includes("top"),
    bottom: tokens.includes("bottom"),
  };
}

/**
 * 某个方向的 resize 句柄是否可用：
 * 只要句柄关联的任一条边贴住视口边，就不允许沿该方向拉伸（避免把贴边边框往屏幕里拽的怪异交互）。
 */
export function canResizeInDir(dir: ResizeDir, edges: EdgeFlags): boolean {
  if (dir.includes("w") && edges.left) return false;
  if (dir.includes("e") && edges.right) return false;
  if (dir.includes("n") && edges.top) return false;
  if (dir.includes("s") && edges.bottom) return false;
  return true;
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

/** 靠近视口边缘多少像素内触发吸边预览与吸附 */
export const SNAP_THRESHOLD_PX = 10;

export interface SnapOptions {
  /** 缩放时传入当前句柄方向，只吸附该方向涉及的视口边；不传表示移动，四边均可吸附 */
  resizeDir?: ResizeDir;
  threshold?: number;
}

export interface SnapResult {
  box: ModalBox;
  snapped: EdgeFlags;
  hasSnap: boolean;
}

/**
 * 计算吸边结果（纯函数）：
 * - 移动：靠近左/上/右/下边缘（距离 ≤ threshold）时位置吸附到该边缘，宽高不变；可同时吸附相邻两边（角部）；
 * - 缩放：仅吸附被拖动句柄涉及的边，保持对侧锚点不动并调整宽高。
 */
export function snapModalBox(
  box: ModalBox,
  viewport: ViewportSize,
  opts?: SnapOptions
): SnapResult {
  const threshold = opts?.threshold ?? SNAP_THRESHOLD_PX;
  const dir = opts?.resizeDir;
  const canSnap = (side: "left" | "right" | "top" | "bottom"): boolean => {
    if (!dir) return true;
    const key = side === "left" ? "w" : side === "right" ? "e" : side === "top" ? "n" : "s";
    return dir.includes(key as "w" | "e" | "n" | "s");
  };

  let { left, top, width, height } = box;
  const snapped: EdgeFlags = { left: false, right: false, top: false, bottom: false };

  if (canSnap("left") && Math.abs(left) <= threshold) {
    width = dir ? left + width : width;
    left = 0;
    snapped.left = true;
  }
  if (canSnap("right") && Math.abs(viewport.width - (box.left + box.width)) <= threshold) {
    if (dir) {
      width = viewport.width - left;
    } else {
      left = viewport.width - width;
    }
    snapped.right = true;
  }
  if (canSnap("top") && Math.abs(top) <= threshold) {
    height = dir ? top + height : height;
    top = 0;
    snapped.top = true;
  }
  if (canSnap("bottom") && Math.abs(viewport.height - (box.top + box.height)) <= threshold) {
    if (dir) {
      height = viewport.height - top;
    } else {
      top = viewport.height - height;
    }
    snapped.bottom = true;
  }

  const hasSnap = snapped.left || snapped.right || snapped.top || snapped.bottom;
  return {
    box: hasSnap
      ? {
          left: Math.round(left),
          top: Math.round(top),
          width: Math.round(width),
          height: Math.round(height),
        }
      : box,
    snapped,
    hasSnap,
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
