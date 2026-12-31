<script lang="ts" setup>
  import { onBeforeUnmount, onMounted, useTemplateRef, watch } from "vue";
  import { useTiTimeSlotsApi } from "./use-ti-time-slots-api";
  import type { TiTimeSlotsEmitter, TiTimeSlotsProps } from "./ti-time-slots-types";
  //-----------------------------------------------------
  const emit = defineEmits<TiTimeSlotsEmitter>();
  const props = withDefaults(defineProps<TiTimeSlotsProps>(), {
    value: () => [],
    step: 30,
    overlap: false,
    readonly: false,
    startTime: "00:00",
    endTime: "24:00",
    width: "100%",
    height: "100%",
    showLabels: true,
    indentStep: 14,
  });
  //-----------------------------------------------------
  const $track = useTemplateRef<HTMLElement>("track");
  const api = useTiTimeSlotsApi(props, emit, $track);
  //-----------------------------------------------------
  watch(
    () => props.value,
    () => {
      if (!api.IsDragging.value) {
        api.syncFromProps();
      }
    },
    { deep: true }
  );
  //-----------------------------------------------------
  watch(
    () => [props.startTime, props.endTime],
    () => {
      api.cancelDrag();
    }
  );
  //-----------------------------------------------------
  onMounted(() => {
    api.refreshTrackMetrics();
    window.addEventListener("resize", api.refreshTrackMetrics);
  });
  onBeforeUnmount(() => {
    window.removeEventListener("resize", api.refreshTrackMetrics);
    api.cancelDrag();
  });
</script>

<template>
  <div class="ti-time-slots" :class="api.TopClass.value" :style="api.TopStyle.value">
    <!-- 左侧时间刻度栏 -->
    <div v-if="props.showLabels" class="part-ruler">
      <template v-for="tick in api.Ticks.value" :key="'lbl-' + tick.minute">
        <div
          v-if="tick.label"
          class="part-tick-label"
          :style="{ top: tick.top + '%' }"
          :data-minute="tick.minute">
          {{ tick.label }}
        </div>
      </template>
    </div>

    <!-- 纵向时间轨道 -->
    <div ref="track" class="part-track">
      <!-- 步长网格线 -->
      <div
        v-for="tick in api.Ticks.value"
        :key="'grid-' + tick.minute"
        class="part-grid-line"
        :class="{ 'is-major': tick.isMajor }"
        :style="{ top: tick.top + '%' }"
        :data-minute="tick.minute"></div>

      <!-- 时间块 -->
      <div
        v-for="item in api.ViewItems.value"
        :key="item.key"
        class="part-block"
        :class="{
          'is-disabled': item.disabled,
          'is-dragging': item.isDragging,
          'is-overlap': item.level > 0,
          'is-readonly': props.readonly,
        }"
        :style="{
          top: item.top + '%',
          height: item.height + '%',
          left: item.leftPx + 'px',
          right: '8px',
          zIndex: item.zIndex,
        }"
        :data-index="item.index"
        :data-id="item.block.id"
        :data-start="item.block.start"
        :data-end="item.block.end"
        :data-level="item.level"
        :data-left-px="item.leftPx"
        @pointerenter="api.onBlockPointerEnter(item.index)"
        @pointerleave="api.onBlockPointerLeave(item.index)">
        <div
          class="part-drag-top"
          :title="item.timeText"
          @pointerdown.stop="api.onPointerDown($event, item.index, 'top')"></div>
        <div
          class="part-block-body"
          @pointerdown.stop="api.onPointerDown($event, item.index, 'body')">
          <div v-if="item.block.text" class="part-block-text">{{ item.block.text }}</div>
          <div class="part-block-time">{{ item.timeText }}</div>
        </div>
        <div
          class="part-drag-bottom"
          :title="item.timeText"
          @pointerdown.stop="api.onPointerDown($event, item.index, 'bottom')"></div>
      </div>
    </div>
  </div>
</template>

<style lang="scss">
  @use "./ti-time-slots.scss";
</style>
