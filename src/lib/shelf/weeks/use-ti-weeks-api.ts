import _ from "lodash";
import { computed, ref } from "vue";
import type { Vars } from "../../../_type/core-types";
import { I18n, Util } from "../../../core";
import { tiGetComponent } from "../../../core/registry-store";
import type { TiTimeSlotsProps } from "../time-slots/ti-time-slots-types";
import type {
  TiWeeksDayContext,
  TiWeeksDayView,
  TiWeeksEmitter,
  TiWeeksProps,
  TiWeeksTimeSlotViewProps,
  TiWeeksTimeSlotsChangePayload,
} from "./ti-weeks-types";
import {
  buildWeekDateKeys,
  formatDayKey,
  formatWeeksEmitValue,
  getDayInWeek,
  getTodayDateParts,
  getWeeksItemText,
  groupWeeksItems,
  normalizeDayKey,
  normalizeWeekBegin,
  parseWeekDateParts,
  shiftDayKey,
} from "./support";

const WEEK_SHORT_FALLBACK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WEEK_FULL_FALLBACK = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export type TiWeeksValueTypeNormalized = "date" | "str" | "ms";

function weekdayLabel(dayInWeek: number, prefix?: string): string {
  if (prefix === "dt-week") {
    return I18n.get(`dt-week${dayInWeek}`, WEEK_FULL_FALLBACK[dayInWeek]);
  }
  return I18n.get(`dt-w${dayInWeek}`, WEEK_SHORT_FALLBACK[dayInWeek]);
}

export function useTiWeeksApi(props: TiWeeksProps, emit: TiWeeksEmitter) {
  //-----------------------------------------------------
  // 数据模型
  //-----------------------------------------------------
  /** 内部基准日覆盖（切周/点日立即响应，外部 `value` 变化时由 Vue 清回 `null`）。 */
  const _view_date_key = ref<string | null>(null);

  //-----------------------------------------------------
  // 计算属性
  //-----------------------------------------------------
  const WeekBegin = computed(() => normalizeWeekBegin(props.weekBegin));
  const TodayKey = computed(() => formatDayKey(getTodayDateParts(props.today)));
  const PropDayKey = computed(() => normalizeDayKey(props.value));
  const BaseDayKey = computed(
    () => _view_date_key.value ?? PropDayKey.value ?? TodayKey.value
  );
  const WeekDateKeys = computed(() =>
    buildWeekDateKeys(BaseDayKey.value, WeekBegin.value)
  );
  const RangeText = computed(
    () => `${WeekDateKeys.value[0]} ~ ${WeekDateKeys.value[6]}`
  );
  const ValueType = computed((): TiWeeksValueTypeNormalized => {
    const t = props.valueType;
    if (t && t !== "auto") {
      return t;
    }
    if (props.value instanceof Date) {
      return "date";
    }
    if (_.isNumber(props.value)) {
      return "ms";
    }
    return "str";
  });

  const GroupedItems = computed(() =>
    groupWeeksItems(props.items, WeekDateKeys.value, props.getItemDate)
  );

  const CanDrag = computed(() => !props.readonly && props.draggable !== false);
  const CanRemove = computed(() => !props.readonly && props.deletable !== false);

  //-----------------------------------------------------
  const PrevWeekLabel = computed(() =>
    I18n.get("ti-weeks-prev-week", "Previous week")
  );
  const NextWeekLabel = computed(() =>
    I18n.get("ti-weeks-next-week", "Next week")
  );
  const TodayLabel = computed(() =>
    I18n.get("ti-weeks-today", I18n.get("today", "Today"))
  );
  const RemoveLabel = computed(() =>
    I18n.get("ti-weeks-remove-item", "Remove")
  );

  //-----------------------------------------------------
  const WeekDays = computed((): TiWeeksDayView[] => {
    const keys = WeekDateKeys.value;
    return keys.map((dateKey, dayIndex) => {
      const parts = parseWeekDateParts(dateKey)!;
      const dayInWeek = getDayInWeek(parts);
      const isToday = dateKey === TodayKey.value;
      const isSelected = dateKey === BaseDayKey.value;
      const dayItems = GroupedItems.value[dateKey] ?? [];
      const context: TiWeeksDayContext = {
        date: dateKey,
        items: dayItems,
        dayIndex,
        isToday,
        isSelected,
      };
      const comView = resolveAllDayCom(context);
      return {
        date: dateKey,
        year: parts.year,
        month: parts.month,
        day: parts.day,
        dayInWeek,
        dayIndex,
        weekdayText: weekdayLabel(dayInWeek, props.i18nPrefix),
        isToday,
        isSelected,
        isWeekend: dayInWeek === 0 || dayInWeek === 6,
        items: dayItems,
        context,
        allDayComType: comView?.comType,
        allDayComConf: comView?.comConf,
        timeSlotsProps: getTimeSlotsProps(dateKey),
      };
    });
  });

  //-----------------------------------------------------
  // 事件响应
  //-----------------------------------------------------
  function onClickDay(date: string) {
    const prevKey = BaseDayKey.value;
    _view_date_key.value = date;
    if (date !== prevKey) {
      emitChangeByKey(date);
    }
  }

  //-----------------------------------------------------
  function onRemoveItem(date: string, item: Vars, index: number) {
    if (!CanRemove.value) {
      return;
    }
    emit("item-remove", { item, date, index });
  }

  function onTimeSlotsChange(
    date: string,
    value: TiWeeksTimeSlotsChangePayload["value"]
  ) {
    emit("time-slots-change", { date, value });
  }

  //-----------------------------------------------------
  // 数据改动
  //-----------------------------------------------------
  function prevWeek() {
    const target = shiftDayKey(BaseDayKey.value, -7);
    _view_date_key.value = target;
    emitChangeByKey(target);
  }

  //-----------------------------------------------------
  function nextWeek() {
    const target = shiftDayKey(BaseDayKey.value, 7);
    _view_date_key.value = target;
    emitChangeByKey(target);
  }

  //-----------------------------------------------------
  function goToday() {
    const target = TodayKey.value;
    const prevKey = BaseDayKey.value;
    _view_date_key.value = target;
    if (target !== prevKey) {
      emitChangeByKey(target);
    }
  }

  //-----------------------------------------------------
  function syncViewFromProps() {
    _view_date_key.value = null;
  }

  //-----------------------------------------------------
  function getDayItems(date: string): Vars[] {
    return GroupedItems.value[date] ?? [];
  }

  function getItemText(item: Vars): string {
    return getWeeksItemText(item, props.getItemText);
  }

  //-----------------------------------------------------
  function emitChangeByKey(key: string) {
    emit("change", formatWeeksEmitValue(key, ValueType.value, props.valueFormat));
  }

  //-----------------------------------------------------
  function getTimeSlotsProps(date: string): TiWeeksTimeSlotViewProps {
    const merged: Partial<TiTimeSlotsProps> & Record<string, any> = {
      value: [],
      ...(props.timeSlotsProps ?? {}),
      ...(props.dayTimeSlots?.[date] ?? {}),
    };
    if (!Array.isArray(merged.value)) {
      merged.value = [];
    }
    // 外层只读优先于共享与单日配置
    if (props.readonly) {
      merged.readonly = true;
    }
    return merged as TiWeeksTimeSlotViewProps;
  }

  //-----------------------------------------------------
  function resolveAllDayCom(ctx: TiWeeksDayContext):
    | { comType: any; comConf: Vars }
    | null {
    const src = props.allDayCom;
    if (!src) {
      return null;
    }
    const refObj = typeof src === "function" ? src(ctx) : src;
    if (!refObj || !refObj.comType) {
      return null;
    }
    const rawConf = _.isFunction(refObj.comConf)
      ? refObj.comConf(ctx)
      : refObj.comConf
      ? Util.explainObj(ctx, refObj.comConf)
      : {};
    const found = tiGetComponent(refObj.comType, "");
    const comp = found?.com ?? refObj.comType;
    return {
      comType: comp,
      comConf: { ...ctx, ...(rawConf || {}) },
    };
  }

  //-----------------------------------------------------
  // 暴露接口
  //-----------------------------------------------------
  return {
    // 计算属性
    WeekBegin,
    TodayKey,
    BaseDayKey,
    WeekDateKeys,
    RangeText,
    ValueType,
    GroupedItems,
    CanDrag,
    CanRemove,
    PrevWeekLabel,
    NextWeekLabel,
    TodayLabel,
    RemoveLabel,
    WeekDays,
    // 事件响应
    onClickDay,
    onRemoveItem,
    onTimeSlotsChange,
    // 数据改动
    prevWeek,
    nextWeek,
    goToday,
    syncViewFromProps,
    getDayItems,
    getItemText,
  };
}
