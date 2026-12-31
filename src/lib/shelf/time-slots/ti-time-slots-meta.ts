import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import type { ComGroup } from "../../../core/load-mode";
import type { TiTimeSlotsProps } from "./ti-time-slots-types";

export const COM_TYPE = "TiTimeSlots";
export const en_us = {
  "com-name": "Time Slots",
};
export const zh_cn = {
  "com-name": "日时间槽",
};

/** TiTimeSlots 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiTimeSlotsMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  tags: ["time"],
  icon: "zmdi-time-interval",
  race: TiComRace.SHELF,
  name: COM_TYPE,
  text: "i18n:ti-time-slots-com-name",
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    width: "100%",
    height: "100%",
  },
  defaultProps: "simple",
  exampleProps: [
    {
      name: "simple",
      text: "默认半小时步长",
      comConf: {
        startTime: "08:00",
        endTime: "20:00",
        step: 30,
        value: [
          { id: "a", start: "09:00", end: "10:00", text: "早班准备" },
          { id: "b", start: "10:00", end: "11:00", text: "现场巡检" },
          { id: "c", start: "11:00", end: "12:00", text: "午间交接" },
          { id: "d", start: "14:00", end: "15:30", text: "下午例会" },
        ],
      } as TiTimeSlotsProps,
    },
    {
      name: "overlap",
      text: "允许重叠并左缩进区分",
      comConf: {
        overlap: true,
        indentStep: 16,
        startTime: "08:00",
        endTime: "20:00",
        step: 30,
        value: [
          { id: "o1", start: "09:00", end: "10:30", text: "会议 A" },
          { id: "o2", start: "09:30", end: "11:00", text: "会议 B" },
          { id: "o3", start: "10:00", end: "11:30", text: "会议 C" },
        ],
      } as TiTimeSlotsProps,
    },
    {
      name: "custom-step",
      text: "15 分钟步长与禁用块",
      comConf: {
        step: 15,
        minDuration: 30,
        startTime: "08:00",
        endTime: "20:00",
        value: [
          { id: "s1", start: "08:30", end: "09:30", text: "晨间调度" },
          { id: "s2", start: "09:30", end: "10:30", text: "锁定时段", disabled: true },
          { id: "s3", start: "11:00", end: "12:00", text: "弹性工作" },
        ],
      } as TiTimeSlotsProps,
    },
    {
      name: "readonly",
      text: "整体只读",
      comConf: {
        readonly: true,
        startTime: "08:00",
        endTime: "20:00",
        value: [
          { id: "r1", start: "09:00", end: "10:00", text: "已发布班次" },
          { id: "r2", start: "10:00", end: "12:00", text: "已锁定班次" },
        ],
      } as TiTimeSlotsProps,
    },
  ],
  exampleModel: {
    change: "value",
  },
  group: "schedule" as const,
};
