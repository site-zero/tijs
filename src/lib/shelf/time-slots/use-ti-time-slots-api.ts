import { computed, ref, type Ref } from "vue";
import { CssUtils } from "../../../core";
import type {
  TiTimeSlotBlock,
  TiTimeSlotsDragMode,
  TiTimeSlotsEmitter,
  TiTimeSlotsProps,
} from "./ti-time-slots-types";
import {
  buildSlotTicks,
  computeBlockLeftIndent,
  computeOverlapLevels,
  getBlockRange,
  isSameSlotBlocks,
  resolveIndentStep,
  resolveMinDuration,
  resolveStep,
  resolveTrackRange,
  sortSlotBlocksByStart,
  toTimeText,
  computeBottomResizeDrag,
  computeMiddleMoveDrag,
  computeTopChainDrag,
} from "./support";

export type TimeSlotViewItem = {
  key: string;
  index: number;
  block: TiTimeSlotBlock;
  startMin: number;
  endMin: number;
  /** 相对轨道内容高度的百分比 top / height。 */
  top: number;
  height: number;
  level: number;
  leftPx: number;
  zIndex: number;
  disabled: boolean;
  isDragging: boolean;
  timeText: string;
};

type DragSession = {
  pointerId: number;
  startClientY: number;
  trackHeight: number;
  originIndex: number;
  mode: TiTimeSlotsDragMode;
  originBlocks: TiTimeSlotBlock[];
  captureEl: HTMLElement | null;
};

export type TiTimeSlotsApi = ReturnType<typeof useTiTimeSlotsApi>;

export function useTiTimeSlotsApi(
  props: TiTimeSlotsProps,
  emit: TiTimeSlotsEmitter,
  trackRef?: Ref<HTMLElement | null>
) {
  //-----------------------------------------------------
  // 数据模型
  //-----------------------------------------------------
  const _preview = ref<TiTimeSlotBlock[] | null>(null);
  const _active_index = ref(-1);
  const _hover_index = ref(-1);
  const _track_width = ref(0);
  let _session: DragSession | null = null;

  //-----------------------------------------------------
  // 计算属性
  //-----------------------------------------------------
  const TrackRange = computed(() =>
    resolveTrackRange(props.startTime, props.endTime)
  );
  const EffectiveStep = computed(() => resolveStep(props.step));
  const EffectiveMinDuration = computed(() =>
    resolveMinDuration(props.minDuration, EffectiveStep.value)
  );
  const EffectiveIndentStep = computed(() =>
    resolveIndentStep(props.indentStep)
  );
  const SlotOptions = computed(() => {
    const range = TrackRange.value;
    return {
      step: EffectiveStep.value,
      minDuration: EffectiveMinDuration.value,
      overlap: props.overlap === true,
      startMin: range.startMin,
      endMin: range.endMin,
    };
  });
  const SourceBlocks = computed<TiTimeSlotBlock[]>(
    () => _preview.value ?? props.value ?? []
  );
  const IsDragging = computed(() => _preview.value !== null);

  const Ticks = computed(() =>
    buildSlotTicks(
      TrackRange.value.startMin,
      TrackRange.value.endMin,
      EffectiveStep.value
    )
  );

  const ViewItems = computed<TimeSlotViewItem[]>(() => {
    const range = TrackRange.value;
    const span = Math.max(1, range.endMin - range.startMin);
    const valid = SourceBlocks.value.map((block, index) => ({
      block,
      index,
      r: getBlockRange(block),
    })).filter(
      (it): it is { block: TiTimeSlotBlock; index: number; r: { start: number; end: number } } =>
        it.r !== null
    );
    const levels = computeOverlapLevels(valid.map((it) => it.r));

    return valid.map((it, k) => {
      const level = levels[k];
      const isDragging = IsDragging.value && _active_index.value === it.index;
      const isHovered = _hover_index.value === it.index;
      return {
        key: `slot-${it.index}`,
        index: it.index,
        block: it.block,
        startMin: it.r.start,
        endMin: it.r.end,
        top: ((it.r.start - range.startMin) / span) * 100,
        height: ((it.r.end - it.r.start) / span) * 100,
        level,
        leftPx: computeBlockLeftIndent(
          level,
          EffectiveIndentStep.value,
          _track_width.value || undefined
        ),
        zIndex: isDragging ? 10000 : isHovered ? 5000 : level * 10 + 1,
        disabled: it.block.disabled === true,
        isDragging,
        timeText: `${toTimeText(it.r.start)} - ${toTimeText(it.r.end)}`,
      };
    });
  });

  const TopClass = computed(() =>
    CssUtils.mergeClassName(props.className, {
      "is-readonly": props.readonly === true,
      "is-dragging": IsDragging.value,
      "has-overlap": props.overlap === true,
    })
  );
  const TopStyle = computed(() =>
    CssUtils.mergeStyles([
      { width: props.width ?? "100%", height: props.height ?? "100%" },
      props.style ?? {},
    ])
  );

  //-----------------------------------------------------
  // 事件响应
  //-----------------------------------------------------
  function onPointerDown(
    event: PointerEvent,
    originIndex: number,
    mode: TiTimeSlotsDragMode
  ) {
    if (event.button !== undefined && event.button !== 0) {
      return;
    }
    const el = event.currentTarget as HTMLElement | null;
    const ok = beginDrag(
      originIndex,
      mode,
      event.clientY ?? 0,
      event.pointerId ?? 1,
      el
    );
    if (ok) {
      event.preventDefault?.();
    }
  }
  //-----------------------------------------------------
  function onBlockPointerEnter(originIndex: number) {
    _hover_index.value = originIndex;
  }
  //-----------------------------------------------------
  function onBlockPointerLeave(originIndex: number) {
    if (_hover_index.value === originIndex) {
      _hover_index.value = -1;
    }
  }

  //-----------------------------------------------------
  // 数据校验
  //-----------------------------------------------------
  function canDragBlock(originIndex: number): boolean {
    if (props.readonly === true || _session !== null) {
      return false;
    }
    const block = (props.value ?? [])[originIndex];
    return Boolean(block && !block.disabled && getBlockRange(block));
  }

  //-----------------------------------------------------
  // 数据改动
  //-----------------------------------------------------
  function beginDrag(
    originIndex: number,
    mode: TiTimeSlotsDragMode,
    clientY: number,
    pointerId = 1,
    captureEl?: HTMLElement | null
  ): boolean {
    if (!canDragBlock(originIndex)) {
      return false;
    }
    const trackEl = trackRef?.value ?? null;
    const rect = trackEl?.getBoundingClientRect?.();
    const trackHeight = rect && rect.height > 0 ? rect.height : 0;
    const trackWidth = rect && rect.width > 0 ? rect.width : 0;
    if (trackWidth > 0) {
      _track_width.value = trackWidth;
    }

    const originBlocks = (props.value ?? []).map((b) => ({ ...b }));
    _session = {
      pointerId,
      startClientY: clientY,
      trackHeight,
      originIndex,
      mode,
      originBlocks,
      captureEl: captureEl ?? null,
    };
    _preview.value = originBlocks.map((b) => ({ ...b }));
    _active_index.value = originIndex;

    try {
      captureEl?.setPointerCapture?.(pointerId);
    } catch {
      // happy-dom 或已释放指针场景不支持捕获时，依靠 window 监听兜底。
    }
    _bindWindowListeners();
    return true;
  }
  //-----------------------------------------------------
  function moveDragByDelta(rawDeltaMin: number) {
    if (!_session || !_preview.value) {
      return;
    }
    const input = {
      blocks: _session.originBlocks,
      blockIndex: _session.originIndex,
      rawDeltaMin,
      options: SlotOptions.value,
    };
    const next =
      _session.mode === "top"
        ? computeTopChainDrag(input)
        : _session.mode === "bottom"
          ? computeBottomResizeDrag(input)
          : computeMiddleMoveDrag(input);
    if (next) {
      _preview.value = next;
    }
  }
  //-----------------------------------------------------
  function moveDragToClientY(clientY: number) {
    if (!_session || !_session.trackHeight) {
      return;
    }
    const span = TrackRange.value.endMin - TrackRange.value.startMin;
    const rawDeltaMin =
      ((clientY - _session.startClientY) / _session.trackHeight) * span;
    moveDragByDelta(rawDeltaMin);
  }
  //-----------------------------------------------------
  function commitDrag() {
    if (!_session) {
      return;
    }
    const preview = _preview.value;
    _teardownDrag();
    if (!preview) {
      return;
    }
    const next = sortSlotBlocksByStart(preview);
    if (!isSameSlotBlocks(next, props.value ?? [])) {
      emit("change", next);
    }
  }
  //-----------------------------------------------------
  function cancelDrag() {
    _teardownDrag();
  }
  //-----------------------------------------------------
  function syncFromProps() {
    if (!_session) {
      _preview.value = null;
    }
    refreshTrackMetrics();
  }
  //-----------------------------------------------------
  function refreshTrackMetrics() {
    const rect = trackRef?.value?.getBoundingClientRect?.();
    if (rect && rect.width > 0) {
      _track_width.value = rect.width;
    }
  }

  //-----------------------------------------------------
  // 内部辅助：拖拽窗口监听与指针捕获清理
  //-----------------------------------------------------
  function _bindWindowListeners() {
    if (typeof window === "undefined") {
      return;
    }
    window.addEventListener("pointermove", _onWindowPointerMove);
    window.addEventListener("pointerup", _onWindowPointerUp);
    window.addEventListener("pointercancel", _onWindowPointerCancel);
    window.addEventListener("keydown", _onWindowKeydown);
  }
  //-----------------------------------------------------
  function _unbindWindowListeners() {
    if (typeof window === "undefined") {
      return;
    }
    window.removeEventListener("pointermove", _onWindowPointerMove);
    window.removeEventListener("pointerup", _onWindowPointerUp);
    window.removeEventListener("pointercancel", _onWindowPointerCancel);
    window.removeEventListener("keydown", _onWindowKeydown);
  }
  //-----------------------------------------------------
  function _teardownDrag() {
    if (_session?.captureEl) {
      try {
        _session.captureEl.releasePointerCapture?.(_session.pointerId);
      } catch {
        // 忽略未捕获指针时的释放异常。
      }
    }
    _unbindWindowListeners();
    _session = null;
    _preview.value = null;
    _active_index.value = -1;
  }
  //-----------------------------------------------------
  function _onWindowPointerMove(e: PointerEvent) {
    if (!_session) {
      return;
    }
    if (e.pointerId !== undefined && e.pointerId !== _session.pointerId) {
      return;
    }
    moveDragToClientY(e.clientY ?? _session.startClientY);
  }
  //-----------------------------------------------------
  function _onWindowPointerUp(e: PointerEvent) {
    if (!_session) {
      return;
    }
    if (e.pointerId !== undefined && e.pointerId !== _session.pointerId) {
      return;
    }
    commitDrag();
  }
  //-----------------------------------------------------
  function _onWindowPointerCancel(e: PointerEvent) {
    if (!_session) {
      return;
    }
    if (e.pointerId !== undefined && e.pointerId !== _session.pointerId) {
      return;
    }
    cancelDrag();
  }
  //-----------------------------------------------------
  function _onWindowKeydown(e: KeyboardEvent) {
    if (e.key === "Escape" && _session) {
      e.preventDefault?.();
      cancelDrag();
    }
  }

  //-----------------------------------------------------
  // 暴露接口
  //-----------------------------------------------------
  return {
    // 数据模型
    preview: _preview,
    activeIndex: _active_index,
    // 计算属性
    TrackRange,
    EffectiveStep,
    EffectiveMinDuration,
    EffectiveIndentStep,
    Ticks,
    ViewItems,
    IsDragging,
    TopClass,
    TopStyle,
    // 事件响应
    onPointerDown,
    onBlockPointerEnter,
    onBlockPointerLeave,
    // 数据校验
    canDragBlock,
    // 数据改动
    beginDrag,
    moveDragByDelta,
    moveDragToClientY,
    commitDrag,
    cancelDrag,
    syncFromProps,
    refreshTrackMetrics,
  };
}
