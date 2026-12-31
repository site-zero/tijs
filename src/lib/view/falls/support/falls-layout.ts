export const FALLS_DEFAULT_GAP_PX = 12;
export const FALLS_DEFAULT_MIN_COLUMN_WIDTH = "240px";
export const FALLS_DEFAULT_MIN_COLUMN_WIDTH_PX = 240;
export const FALLS_ESTIMATED_ITEM_HEIGHT = 120;

export type FallsPosition = {
  left: number;
  top: number;
  width: number;
  height: number;
  columnIndex: number;
};

export type FallsLayoutOptions = {
  containerWidth: number;
  columnCount: number;
  gapPx: number;
};

export type FallsLayoutResult = {
  positions: FallsPosition[];
  totalHeight: number;
  colWidth: number;
  columnCount: number;
  gapPx: number;
};

/**
 * 规范化固定列数：有限正数向下取整并至少为 1；其余（未传、0、负数、NaN、无穷大）返回 undefined 走自动列数。
 */
export function normalizeFixedColumns(columns?: number): number | undefined {
  if (typeof columns !== "number" || !Number.isFinite(columns) || columns <= 0) {
    return undefined;
  }
  return Math.max(1, Math.floor(columns));
}
//-----------------------------------------------------
/**
 * 自动列数：在容器内宽内按 `minColumnWidthPx` 与水平间距计算可容纳列数，至少为 1。
 */
export function calcAutoColumnCount(
  containerWidth: number,
  minColumnWidthPx: number,
  gapPx: number
): number {
  if (!Number.isFinite(containerWidth) || containerWidth <= 0) {
    return 1;
  }
  const minW = Number.isFinite(minColumnWidthPx)
    ? Math.max(1, minColumnWidthPx)
    : FALLS_DEFAULT_MIN_COLUMN_WIDTH_PX;
  const gap = Number.isFinite(gapPx) ? Math.max(0, gapPx) : 0;
  const unit = minW + gap;
  if (unit <= 0) {
    return 1;
  }
  return Math.max(1, Math.floor((containerWidth + gap) / unit));
}
//-----------------------------------------------------
/**
 * 综合固定列数与自动列数规则求最终列数（始终为 >= 1 的整数）。
 */
export function resolveFallsColumnCount(
  columns: number | undefined,
  containerWidth: number,
  minColumnWidthPx: number,
  gapPx: number
): number {
  return (
    normalizeFixedColumns(columns) ??
    calcAutoColumnCount(containerWidth, minColumnWidthPx, gapPx)
  );
}
//-----------------------------------------------------
/**
 * 列宽：容器极窄时收缩列宽但不产生负宽；间距大于容器总宽时列宽收为 0。
 */
export function computeFallsColumnWidth(
  containerWidth: number,
  columnCount: number,
  gapPx: number
): number {
  const n = Math.max(1, Math.floor(columnCount) || 1);
  const width = Number.isFinite(containerWidth) ? Math.max(0, containerWidth) : 0;
  const gap = Number.isFinite(gapPx) ? Math.max(0, gapPx) : 0;
  return Math.max(0, (width - (n - 1) * gap) / n);
}
//-----------------------------------------------------
/**
 * 最短列瀑布布局纯函数：
 * 按输入顺序把每项放入当前累计高度最小的列（并列取最左列），
 * 总高度为 `max(columnHeights) - gapPx`（空数组或总高为 0 时为 0），末尾不留多余 gap。
 */
export function computeFallsLayout(
  heights: readonly number[],
  options: FallsLayoutOptions
): FallsLayoutResult {
  const columnCount = Math.max(1, Math.floor(options.columnCount) || 1);
  const gapPx = Number.isFinite(options.gapPx) ? Math.max(0, options.gapPx) : 0;
  const colWidth = computeFallsColumnWidth(
    options.containerWidth,
    columnCount,
    gapPx
  );
  const stepX = colWidth + gapPx;
  const columnHeights = new Array<number>(columnCount).fill(0);
  const positions: FallsPosition[] = [];
  let maxItemHeight = 0;

  for (let i = 0; i < heights.length; i++) {
    const rawH = heights[i];
    const h = Number.isFinite(rawH) && rawH > 0 ? rawH : 0;
    if (h > maxItemHeight) {
      maxItemHeight = h;
    }

    // 严格小于比较保证并列最矮时选中下标最小的列（最左列）
    let colIndex = 0;
    let minH = columnHeights[0];
    for (let c = 1; c < columnCount; c++) {
      if (columnHeights[c] < minH) {
        minH = columnHeights[c];
        colIndex = c;
      }
    }

    const top = columnHeights[colIndex];
    positions.push({
      left: colIndex * stepX,
      top,
      width: colWidth,
      height: h,
      columnIndex: colIndex,
    });
    columnHeights[colIndex] = top + h + gapPx;
  }

  let maxHeight = 0;
  for (let c = 0; c < columnCount; c++) {
    if (columnHeights[c] > maxHeight) {
      maxHeight = columnHeights[c];
    }
  }
  // 非空且至少一张正高度卡片时，max(columnHeights) - gapPx 恰为所有卡片底边的最大值；
  // 空数组或高度全 0 按契约返回 0
  const totalHeight =
    heights.length === 0 || maxItemHeight === 0
      ? 0
      : Math.max(0, maxHeight - gapPx);

  return { positions, totalHeight, colWidth, columnCount, gapPx };
}
