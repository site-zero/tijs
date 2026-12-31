import { computed, ref } from "vue";
import type { FallsItem, FallsProps } from "../ti-falls-types";
import {
  FALLS_DEFAULT_GAP_PX,
  FALLS_DEFAULT_MIN_COLUMN_WIDTH_PX,
  FALLS_ESTIMATED_ITEM_HEIGHT,
  computeFallsLayout,
  resolveFallsColumnCount,
} from "./falls-layout";
import type { FallsLayoutResult, FallsPosition } from "./falls-layout";
import { resolveCssLengthToPx, resolveFallsGapPx } from "./resolve-length";

export type FallsMeasureSetup = {
  getBodyEl: () => HTMLElement | null | undefined;
  getItems: () => readonly FallsItem[];
  props: FallsProps;
};

function sameLayout(a: FallsLayoutResult, b: FallsLayoutResult): boolean {
  if (
    a.totalHeight === b.totalHeight &&
    a.colWidth === b.colWidth &&
    a.columnCount === b.columnCount &&
    a.positions.length === b.positions.length
  ) {
    for (let i = 0; i < a.positions.length; i++) {
      const pa = a.positions[i];
      const pb = b.positions[i];
      if (
        pa.left !== pb.left ||
        pa.top !== pb.top ||
        pa.width !== pb.width
      ) {
        return false;
      }
    }
    return true;
  }
  return false;
}

/**
 * 瀑布流 DOM 测量与 ResizeObserver 调度：
 * 批量读取卡片高度后一次性写入位置表；连续 observer 回调合并到同一帧执行；
 * 卸载时断开 observer 并取消待执行 RAF。
 */
export function useFallsMeasure(setup: FallsMeasureSetup) {
  const { props, getBodyEl, getItems } = setup;
  const _layout = ref<FallsLayoutResult>({
    positions: [],
    totalHeight: 0,
    colWidth: 0,
    columnCount: 1,
    gapPx: FALLS_DEFAULT_GAP_PX,
  });
  const _has_measured = ref(false);
  const _is_measuring = ref(true);

  let _raf_id: number | null = null;
  let _observer: ResizeObserver | null = null;
  let _observed = new Set<Element>();

  // 首帧真实测量前的估算位置：避免所有卡片堆在 (0,0) 重叠闪烁
  const _last_container_width = ref(0);
  const EstimatedLayout = computed<FallsLayoutResult>(() => {
    const n = getItems().length;
    const width = _last_container_width.value || 960;
    const heights = new Array<number>(n).fill(FALLS_ESTIMATED_ITEM_HEIGHT);
    const colCount = resolveFallsColumnCount(
      props.columns,
      width,
      FALLS_DEFAULT_MIN_COLUMN_WIDTH_PX,
      FALLS_DEFAULT_GAP_PX
    );
    return computeFallsLayout(heights, {
      containerWidth: width,
      columnCount: colCount,
      gapPx: FALLS_DEFAULT_GAP_PX,
    });
  });
  //-----------------------------------------------------
  const Positions = computed<FallsPosition[]>(() => {
    const n = getItems().length;
    const real = _has_measured.value ? _layout.value.positions : [];
    const est = EstimatedLayout.value.positions;
    const out: FallsPosition[] = [];
    for (let i = 0; i < n; i++) {
      out.push(real[i] ?? est[i]);
    }
    return out;
  });
  //-----------------------------------------------------
  const BodyHeight = computed<string | undefined>(() => {
    if (getItems().length === 0) {
      return undefined;
    }
    const total = _has_measured.value
      ? _layout.value.totalHeight
      : EstimatedLayout.value.totalHeight;
    return `${Math.max(0, total)}px`;
  });

  //-----------------------------------------------------
  function getCardElements(body: HTMLElement): HTMLElement[] {
    return Array.from(body.children).filter((el): el is HTMLElement =>
      (el as HTMLElement).classList?.contains("part-item")
    );
  }

  //-----------------------------------------------------
  function measureNow() {
    const body = getBodyEl();
    if (!body) {
      return;
    }
    const rectW = body.getBoundingClientRect().width;
    const containerWidth = body.clientWidth || rectW;
    _last_container_width.value = containerWidth;

    const gapPx = resolveFallsGapPx(props.gap, body, FALLS_DEFAULT_GAP_PX);
    const minColumnWidthPx = resolveCssLengthToPx(
      props.minColumnWidth ?? "240px",
      body,
      FALLS_DEFAULT_MIN_COLUMN_WIDTH_PX,
      false
    );
    const columnCount = resolveFallsColumnCount(
      props.columns,
      containerWidth,
      minColumnWidthPx,
      gapPx
    );

    const cardEls = getCardElements(body);
    const heights = cardEls.map((el) => el.getBoundingClientRect().height);
    const next = computeFallsLayout(heights, {
      containerWidth,
      columnCount,
      gapPx,
    });

    if (!sameLayout(_layout.value, next)) {
      _layout.value = next;
    }
    _has_measured.value = true;
    _is_measuring.value = false;
  }

  //-----------------------------------------------------
  function refreshObserverTargets() {
    if (!_observer) {
      return;
    }
    const body = getBodyEl();
    if (!body) {
      return;
    }
    const nextTargets = new Set<Element>([body, ...getCardElements(body)]);
    for (const old of _observed) {
      if (!nextTargets.has(old)) {
        _observer.unobserve(old);
      }
    }
    for (const target of nextTargets) {
      if (!_observed.has(target)) {
        _observer.observe(target);
      }
    }
    _observed = nextTargets;
  }

  //-----------------------------------------------------
  function scheduleReflow() {
    if (_raf_id !== null) {
      return;
    }
    if (typeof requestAnimationFrame !== "function") {
      measureNow();
      refreshObserverTargets();
      return;
    }
    _raf_id = requestAnimationFrame(() => {
      _raf_id = null;
      measureNow();
      refreshObserverTargets();
    });
  }

  //-----------------------------------------------------
  function start() {
    if (typeof ResizeObserver !== "undefined" && !_observer) {
      _observer = new ResizeObserver(() => {
        scheduleReflow();
      });
    }
    // 挂载后先同步测量一次，首帧绘制即拿到真实高度
    measureNow();
    refreshObserverTargets();
    scheduleReflow();
  }

  //-----------------------------------------------------
  function stop() {
    if (_raf_id !== null) {
      cancelAnimationFrame(_raf_id);
      _raf_id = null;
    }
    if (_observer) {
      _observer.disconnect();
      _observer = null;
    }
    _observed.clear();
  }

  return {
    Positions,
    BodyHeight,
    isMeasuring: _is_measuring,
    layout: _layout,
    measureNow,
    scheduleReflow,
    refreshObserverTargets,
    start,
    stop,
  };
}
