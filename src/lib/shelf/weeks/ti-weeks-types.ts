import type { Component } from "vue";
import type { CommonProps, ComRef, Vars } from "../../../_type/core-types";
import type {
  TiTimeSlotBlock,
  TiTimeSlotsProps,
} from "../time-slots/ti-time-slots-types";
import type { useTiWeeksApi } from "./use-ti-weeks-api";

export type TiWeeksValueType = "auto" | "date" | "str" | "ms";

export type TiWeeksWeekBegin = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type TiWeeksDayContext = {
  /** 当天日期键 `"yyyy-MM-dd"`。 */
  date: string;
  /** 当天过滤后的事项数组（不改变原数组顺序）。 */
  items: Vars[];
  /** 本周列索引 `0..6`（按 `weekBegin` 排列后的顺序）。 */
  dayIndex: number;
  /** 是否今日（按 `today` 或系统今天判定）。 */
  isToday: boolean;
  /** 是否当前选中日期。 */
  isSelected: boolean;
};

export type TiWeeksItemMovePayload = {
  item: Vars;
  fromDate: string;
  toDate: string;
  fromIndex: number;
  toIndex: number;
};

export type TiWeeksItemRemovePayload = {
  item: Vars;
  date: string;
  index: number;
};

export type TiWeeksTimeSlotsChangePayload = {
  date: string;
  value: TiTimeSlotsProps["value"];
};

export type TiWeeksAllDayCom = ComRef | ((ctx: TiWeeksDayContext) => ComRef);

export type TiWeeksEmitter = {
  (event: "change", payload: string | Date | number): void;
  (event: "item-move", payload: TiWeeksItemMovePayload): void;
  (event: "item-remove", payload: TiWeeksItemRemovePayload): void;
  (event: "time-slots-change", payload: TiWeeksTimeSlotsChangePayload): void;
};

export type TiWeeksProps = CommonProps & {
  //-----------------------------------------------------
  // Data
  //-----------------------------------------------------
  /** 当前选中/基准日期，决定展示哪一周并高亮选中日；未传时回退 `today` 或系统今天。 */
  value?: any;
  /** `change` 输出值类型；`auto` 按 `value` 类型推断，`value` 为空时回退 `"str"`。 @default "auto" */
  valueType?: TiWeeksValueType;
  /** `valueType` 为 `"str"` 时的日期格式。 @default "yyyy-MM-dd" */
  valueFormat?: string;
  /** 指定今日日期（高亮「今天」及「今天」按钮基准），未传时用系统今天。 */
  today?: any;
  /** 上半区扁平全天事项数组；控件按项日期分组到 7 天列，受控不改写。 @default () => [] */
  items?: Vars[];
  /** 自定义事项归属日期提取，默认取 `item.date` 并规范化为 `"yyyy-MM-dd"`。 */
  getItemDate?: (item: Vars) => string;
  /** 自定义事项行文本，默认依次取 `item.text ?? item.title`。 */
  getItemText?: (item: Vars) => string;
  /** 下半区共享的 `TiTimeSlots` 配置。 @default () => ({}) */
  timeSlotsProps?: Partial<TiTimeSlotsProps>;
  /** 按 `"yyyy-MM-dd"` 独立供给每个 `TiTimeSlots` 的配置（含当天 `value`）。 @default () => ({}) */
  dayTimeSlots?: Record<string, Partial<TiTimeSlotsProps>>;

  //-----------------------------------------------------
  // Behavior
  //-----------------------------------------------------
  /** 一周开始的日子：`0` 周日、`1` 周一 … `6` 周六。 @default 0 */
  weekBegin?: TiWeeksWeekBegin;
  /** 是否显示顶部周导航栏。 @default true */
  showHead?: boolean;
  /** 星期名 i18n 前缀：`dt-w` 短名（日/Mon），`dt-week` 全名。 @default "dt-w" */
  i18nPrefix?: "dt-w" | "dt-week";
  /** 是否允许拖动全天事项（同天调序与跨天移动）；只读时强制禁用。 @default true */
  draggable?: boolean;
  /** 是否显示默认行的删除按钮；只读时强制隐藏。 @default true */
  deletable?: boolean;
  /** 只读模式：禁止拖动、隐藏删除按钮，并强制下半区 `TiTimeSlots` 只读。 @default false */
  readonly?: boolean;
  /** 上半区覆盖组件配置或按天返回配置的函数，优先级低于 `#all-day` 插槽。 */
  allDayCom?: TiWeeksAllDayCom;
  /** 是否显示下半区日时间轨道；为 false 时只剩日期头 + 上半区，便于拼月历。 @default true */
  showTimeSlots?: boolean;

  //-----------------------------------------------------
  // Aspect
  //-----------------------------------------------------
  /** 根容器宽度。 @default "100%" */
  width?: string;
  /** 根容器高度。 @default "100%" */
  height?: string;
};

export type TiWeeksTimeSlotViewProps = Partial<TiTimeSlotsProps> & {
  value: TiTimeSlotBlock[];
};

export type TiWeeksDayView = {
  date: string;
  year: number;
  month: number;
  day: number;
  dayInWeek: number;
  dayIndex: number;
  weekdayText: string;
  isToday: boolean;
  isSelected: boolean;
  isWeekend: boolean;
  items: Vars[];
  context: TiWeeksDayContext;
  allDayComType?: string | Component;
  allDayComConf?: Vars;
  timeSlotsProps: TiWeeksTimeSlotViewProps;
};

export type TiWeeksApi = ReturnType<typeof useTiWeeksApi>;
