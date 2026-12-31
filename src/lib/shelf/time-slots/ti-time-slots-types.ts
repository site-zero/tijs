import type { CommonProps, Vars } from "@site0/tijs";
import type { useTiTimeSlotsApi } from "./use-ti-time-slots-api";

export type TiTimeSlotBlock = {
  /** 可选业务标识；缺省时内部按数组索引辅助标识，不改写原对象。 */
  id?: string | number;
  /** 开始时间 `"HH:mm"`（内部按距 00:00 的分钟整数计算）。 */
  start: string;
  /** 结束时间 `"HH:mm"`，必须晚于 `start`（允许 `"24:00"`）。 */
  end: string;
  /** 块主标题文案，缺省时主体区仍显示起止时间。 */
  text?: string;
  /** 为 true 时该块不可拖拽，也不进入相邻块的联动吸附链。 */
  disabled?: boolean;
  /** 业务自定义数据。 */
  raw?: Vars;
};

export type TiTimeSlotsEmitter = {
  /** 松手确认且块起止相对 `value` 真正变化时发出，载荷为按 start 升序稳定排序的新块数组。 */
  (event: "change", payload: TiTimeSlotBlock[]): void;
};

export type TiTimeSlotsDragMode = "top" | "body" | "bottom";

export type TiTimeSlotsProps = CommonProps & {
    /** 受控数据源：时间块数组，控件不直接改写 `props.value` 或其元素。 */
    value?: TiTimeSlotBlock[];
    /** 拖动、缩放与刻度网格的最小分钟步长，非有限正数回退 30。 @default 30 */
    step?: number;
    /** 时间块最小长度（分钟），非有限正数回退有效 `step`。 @default step */
    minDuration?: number;
    /** 是否允许块之间重叠；false 时拖拽钳制在互不重叠范围，true 时按左缩进区分重叠层。 @default false */
    overlap?: boolean;
    /** 为 true 时整个轨道不响应拖拽（公共只读能力同名声明）。 @default false */
    readonly?: boolean;
    /** 轨道时间下界 `"HH:mm"`，限制在 00:00–24:00 且小于 endTime，非法回退 `"00:00"`。 @default "00:00" */
    startTime?: string;
    /** 轨道时间上界 `"HH:mm"`，允许 `"24:00"`，非法或不大于 startTime 时安全回退。 @default "24:00" */
    endTime?: string;
    /** 根容器宽度。 @default "100%" */
    width?: string;
    /** 根容器高度。 @default "100%" */
    height?: string;
    /** 是否显示左侧时间刻度标签与刻度栏。 @default true */
    showLabels?: boolean;
    /** 重叠时每层重叠增加的左侧缩进像素数，非正数回退 14。 @default 14 */
    indentStep?: number;
  };

export type TiTimeSlotsApi = ReturnType<typeof useTiTimeSlotsApi>;
