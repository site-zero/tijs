<script lang="ts" setup>
  import { computed, onBeforeUnmount, onMounted, onUpdated, watch } from "vue";
  import { CssUtils, Icons } from "../../../core";
  import TiTimeSlots from "../time-slots/TiTimeSlots.vue";
  import type { TiTimeSlotBlock } from "../time-slots/ti-time-slots-types";
  import type { TiWeeksEmitter, TiWeeksProps } from "./ti-weeks-types";
  import { useTiWeeksApi } from "./use-ti-weeks-api";
  import { useWeeksSortable } from "./support";
  //-----------------------------------------------------
  const emit = defineEmits<TiWeeksEmitter>();
  const props = withDefaults(defineProps<TiWeeksProps>(), {
    valueType: "auto",
    valueFormat: "yyyy-MM-dd",
    weekBegin: 0,
    showHead: true,
    i18nPrefix: "dt-w",
    items: () => [],
    draggable: true,
    deletable: true,
    readonly: false,
    showTimeSlots: true,
    timeSlotsProps: () => ({}),
    dayTimeSlots: () => ({}),
    width: "100%",
    height: "100%",
  });
  const api = useTiWeeksApi(props, emit);
  //-----------------------------------------------------
  const TopClass = computed(() => CssUtils.mergeClassName(props.className));
  const TopStyle = computed(() =>
    CssUtils.mergeStyles([
      { width: props.width, height: props.height },
      props.style ?? {},
    ])
  );
  //-----------------------------------------------------
  const sortableCtl = useWeeksSortable({
    enabled: () => api.CanDrag.value,
    getDayItems: (date) => api.getDayItems(date),
    emitMove: (payload) => emit("item-move", payload),
  });
  //-----------------------------------------------------
  function onItemText(item: Record<string, any>): string {
    return api.getItemText(item);
  }

  function onItemIconClass(icon: string): string {
    return Icons.toIconObj(icon)?.className || icon;
  }

  function onSlotValueChange(date: string, value: TiTimeSlotBlock[]) {
    api.onTimeSlotsChange(date, value);
  }

  function onRemoveClick(
    e: MouseEvent,
    date: string,
    item: Record<string, any>,
    index: number
  ) {
    e.stopPropagation();
    api.onRemoveItem(date, item, index);
  }
  //-----------------------------------------------------
  watch(
    () => props.value,
    () => {
      api.syncViewFromProps();
    }
  );
  watch(
    () => [props.draggable, props.readonly],
    () => {
      sortableCtl.syncSortables();
    }
  );
  //-----------------------------------------------------
  onMounted(() => {
    sortableCtl.syncSortables();
  });
  onUpdated(() => {
    sortableCtl.syncSortables();
  });
  onBeforeUnmount(() => {
    sortableCtl.destroySortables();
  });
</script>

<template>
  <div class="ti-weeks" :class="TopClass" :style="TopStyle">
    <!-- 顶部周导航 -->
    <div v-if="props.showHead" class="part-head">
      <slot
        name="head"
        :rangeText="api.RangeText.value"
        :prevWeek="api.prevWeek"
        :nextWeek="api.nextWeek"
        :goToday="api.goToday">
        <div class="part-head-default">
          <div class="part-nav-btns">
            <button
              type="button"
              class="part-nav-btn part-btn-prev"
              :aria-label="api.PrevWeekLabel.value"
              :title="api.PrevWeekLabel.value"
              @click="api.prevWeek">
              <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                <path
                  d="M10 3L5 8l5 5"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round" />
              </svg>
            </button>
            <button type="button" class="part-nav-btn part-btn-today" @click="api.goToday">
              {{ api.TodayLabel.value }}
            </button>
            <button
              type="button"
              class="part-nav-btn part-btn-next"
              :aria-label="api.NextWeekLabel.value"
              :title="api.NextWeekLabel.value"
              @click="api.nextWeek">
              <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                <path
                  d="M6 3l5 5-5 5"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round" />
              </svg>
            </button>
          </div>
          <div class="part-range-text">{{ api.RangeText.value }}</div>
        </div>
      </slot>
    </div>

    <!-- 7 天等宽列 -->
    <div class="part-body">
      <div
        v-for="col in api.WeekDays.value"
        :key="col.date"
        class="part-day"
        :class="{
          'is-today': col.isToday,
          'is-selected': col.isSelected,
          'is-weekend': col.isWeekend,
        }"
        :data-date="col.date"
        :data-day-index="col.dayIndex">
        <!-- 日期列头 -->
        <div
          class="part-day-head"
          :data-date="col.date"
          :title="col.date"
          @click="api.onClickDay(col.date)">
          <span class="part-weekday">{{ col.weekdayText }}</span>
          <span class="part-day-num">{{ col.day }}</span>
        </div>

        <!-- 上半区：全天事项（#all-day > allDayCom > 默认行列表） -->
        <div class="part-all-day" :data-date="col.date">
          <slot v-if="$slots['all-day']" name="all-day" v-bind="col.context" />
          <component
            v-else-if="col.allDayComType"
            :is="col.allDayComType"
            v-bind="col.allDayComConf" />
          <div
            v-else
            :ref="(el) => sortableCtl.setListRef(col.date, el)"
            class="part-all-day-list"
            :class="{ 'is-sortable': api.CanDrag.value }"
            :data-date="col.date">
            <div
              v-for="(item, idx) in col.items"
              :key="col.date + '-' + idx"
              class="part-all-day-item"
              :class="{ 'is-draggable': api.CanDrag.value }"
              :data-index="idx"
              @click.stop="api.onClickDay(col.date)">
              <i
                v-if="typeof item.icon === 'string' && item.icon"
                class="part-item-icon"
                :class="onItemIconClass(item.icon)"></i>
              <span class="part-item-text" :title="onItemText(item)">{{
                onItemText(item)
              }}</span>
              <button
                v-if="api.CanRemove.value"
                type="button"
                class="part-item-remove"
                :aria-label="api.RemoveLabel.value"
                :title="api.RemoveLabel.value"
                @pointerdown.stop
                @mousedown.stop
                @click="onRemoveClick($event, col.date, item, idx)">
                <span aria-hidden="true">×</span>
              </button>
            </div>
          </div>
        </div>

        <!-- 下半区：独立供给 props 的 TiTimeSlots -->
        <div v-if="props.showTimeSlots" class="part-day-slots">
          <TiTimeSlots
            v-bind="col.timeSlotsProps"
            @change="onSlotValueChange(col.date, $event)" />
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss">
  @use "./ti-weeks.scss";
</style>
