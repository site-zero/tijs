import type { TiComInfo, Vars } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import type { ComGroup } from "../../../core/load-mode";
import type {
  TiWeeksDayContext,
  TiWeeksItemMovePayload,
  TiWeeksItemRemovePayload,
  TiWeeksProps,
  TiWeeksTimeSlotsChangePayload,
} from "./ti-weeks-types";
import {
  applyWeeksItemMoveModel,
  applyWeeksItemRemoveModel,
  applyWeeksTimeSlotsChangeModel,
} from "./support/weeks-model";

export const COM_TYPE = "TiWeeks";
export const en_us = {
  "com-name": "Weeks",
  "prev-week": "Previous week",
  "next-week": "Next week",
  today: "Today",
  "remove-item": "Remove",
};
export const zh_cn = {
  "com-name": "周视图",
  "prev-week": "上一周",
  "next-week": "下一周",
  today: "今天",
  "remove-item": "删除",
};

const SHARED_TIME_SLOTS: Vars = {
  startTime: "08:00",
  endTime: "20:00",
  step: 30,
};

const SIMPLE_ITEMS: Vars[] = [
  { id: "w-a1", date: "2027-01-03", text: "周计划制定", icon: "fas-clipboard-list" },
  { id: "w-a2", date: "2027-01-04", text: "客户方案评审", icon: "fas-users" },
  { id: "w-a3", date: "2027-01-04", text: "设计稿走查", icon: "fas-pen-ruler" },
  { id: "w-a4", date: "2027-01-05", text: "版本发布准备", icon: "fas-rocket" },
  { id: "w-a5", date: "2027-01-06", text: "产品需求对齐" },
  { id: "w-a6", date: "2027-01-07", text: "代码审查与合并" },
  { id: "w-a7", date: "2027-01-08", text: "本周复盘总结" },
];

/** TiWeeks 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
const COMPACT_ITEMS: Vars[] = [
  { id: "c-a1", date: "2027-01-04", text: "周一晨会与排期", icon: "fas-calendar-day" },
  { id: "c-a2", date: "2027-01-04", text: "客户方案评审" },
  { id: "c-a3", date: "2027-01-05", text: "版本发布准备" },
  { id: "c-a4", date: "2027-01-06", text: "产品需求对齐" },
  { id: "c-a5", date: "2027-01-07", text: "代码审查与合并" },
  { id: "c-a6", date: "2027-01-08", text: "回归测试跟进" },
  { id: "c-a7", date: "2027-01-10", text: "周末值班交接" },
];

/** TiWeeks 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiWeeksMeta: Omit<TiComInfo, "com" | "install"> & {
  group?: ComGroup;
} = {
  tags: ["week"],
  icon: "fas-calendar-week",
  race: TiComRace.SHELF,
  name: COM_TYPE,
  text: "i18n:ti-weeks-com-name",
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
      text: "周日程完整视图（上半区事项 + 下半区时间块）",
      comConf: {
        value: "2027-01-06",
        weekBegin: 0,
        items: SIMPLE_ITEMS,
        timeSlotsProps: {
          ...SHARED_TIME_SLOTS,
          overlap: true,
          indentStep: 14,
        },
        dayTimeSlots: {
          "2027-01-04": {
            value: [
              { id: "t1", start: "09:00", end: "10:30", text: "晨会同步" },
              { id: "t2", start: "10:00", end: "11:30", text: "方案讨论" },
              { id: "t3", start: "14:00", end: "15:30", text: "客户沟通" },
            ],
          },
          "2027-01-05": {
            value: [
              { id: "t4", start: "09:30", end: "11:00", text: "需求评审" },
              { id: "t5", start: "13:30", end: "15:00", text: "联调验证" },
            ],
          },
          "2027-01-06": {
            value: [
              { id: "t6", start: "10:00", end: "12:00", text: "开发实现" },
              { id: "t7", start: "15:00", end: "16:30", text: "代码评审" },
            ],
          },
          "2027-01-07": {
            value: [{ id: "t8", start: "08:30", end: "10:00", text: "回归测试" }],
          },
        },
      } as TiWeeksProps,
    },
    {
      name: "compact",
      text: "周一开始·关闭时间槽（可拼月历）",
      comConf: {
        value: "2027-01-06",
        weekBegin: 1,
        showTimeSlots: false,
        items: COMPACT_ITEMS,
      } as TiWeeksProps,
    },
    {
      name: "custom-all-day",
      text: "allDayCom 自定义上半区（TiLabel 摘要）",
      comConf: {
        value: "2027-01-06",
        weekBegin: 0,
        items: SIMPLE_ITEMS,
        timeSlotsProps: { ...SHARED_TIME_SLOTS },
        dayTimeSlots: {
          "2027-01-05": {
            value: [{ id: "c1", start: "10:00", end: "11:00", text: "专题会" }],
          },
        },
        allDayCom: {
          comType: "TiLabel",
          comConf: (ctx: TiWeeksDayContext) => {
            const first = ctx.items[0] as Vars | undefined;
            const firstText = first ? String(first.text ?? first.title ?? "") : "";
            return {
              value: ctx.items.length
                ? `${ctx.items.length} 项：${firstText}${ctx.items.length > 1 ? " …" : ""}`
                : "无全天事项",
              type: ctx.items.length ? "primary" : undefined,
              boxColorMode: "no-bg",
              nowrap: true,
              style: {
                flex: "0 0 auto",
                width: "100%",
                minHeight: "26px",
                padding: "4px 8px",
                fontSize: "12px",
                textAlign: "left",
              },
            };
          },
        },
      } as TiWeeksProps,
    },
  ],
  exampleModel: {
    change: "value",
    "item-move": (payload: TiWeeksItemMovePayload, next: Vars) =>
      applyWeeksItemMoveModel(payload, next),
    "item-remove": (payload: TiWeeksItemRemovePayload, next: Vars) =>
      applyWeeksItemRemoveModel(payload, next),
    "time-slots-change": (
      payload: TiWeeksTimeSlotsChangePayload,
      next: Vars
    ) => applyWeeksTimeSlotsChangeModel(payload, next),
  },
  group: "schedule" as const,
};
