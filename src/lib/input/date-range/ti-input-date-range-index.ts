import { TiComInfo, TiComRace } from "@site0/tijs";
import { App } from "vue";
import TiInputDateRange from "./TiInputDateRange.vue";
import { InputDateRangeProps } from "./daterange-types";

const COM_TYPE = "TiInputDateRange";

const en_us = {
  "com-name": "Date Range",
  "example-as-array": "Array Value",
  "example-as-info": "Form Info",
  "example-as-obj": "Comparison Object",
  "example-mode-value": "Exact Date",
  "edit-title": "Edit Date Range",
  "scope": "Date Range",
  "info-NA": "No Date Range",
  "info-eq": "Equal to ${minValue}",
  "info-ne": "Not equal to ${minValue}",
  "info-gtlt": "From ${minValue} (excl) to ${maxValue} (excl)",
  "info-gtelt": "From ${minValue} (incl) to ${maxValue} (excl)",
  "info-gtlte": "From ${minValue} (excl) to ${maxValue} (incl)",
  "info-gtelte": "From ${minValue} (incl) to ${maxValue} (incl)",
  "info-lt": "Before ${maxValue} (excl)",
  "info-lte": "Before ${maxValue} (incl)",
  "info-gt": "After ${minValue} (excl)",
  "info-gte": "After ${minValue} (incl)",
  "expt-NA": "No Date Range Set",
  "expt-eq": "Date == ${minValue}",
  "expt-ne": "Date != ${minValue}",
  "expt-gtlt": "${minValue} < Date < ${maxValue}",
  "expt-gtelt": "${minValue} ≤ Date < ${maxValue}",
  "expt-gtlte": "${minValue} < Date ≤ ${maxValue}",
  "expt-gtelte": "${minValue} ≤ Date ≤ ${maxValue}",
  "expt-lt": "Date < ${maxValue}",
  "expt-lte": "Date ≤ ${maxValue}",
  "expt-gt": "Date > ${minValue}",
  "expt-gte": "Date ≥ ${minValue}",
  "max": "To",
  "max-val": "End Date",
  "max-included": "Include End Date",
  "min": "From",
  "min-val": "Start Date",
  "min-included": "Include Start Date",
  "included": "Included",
  "excluded": "Excluded",
  "mode-as-range": "Date Range",
  "mode-as-value": "Exact Date",
};
const zh_cn = {
  "com-name": "日期范围",
  "example-as-array": "数组值",
  "example-as-info": "表单信息",
  "example-as-obj": "比较对象",
  "example-mode-value": "精确日期",
  "edit-title": "编辑日期范围",
  "scope": "日期区间",
  "info-NA": "未指定日期范围",
  "info-eq": "等于 ${minValue}",
  "info-ne": "不等于 ${minValue}",
  "info-gtlt": "从 ${minValue}(不包括) 至 ${maxValue} (不包括)",
  "info-gtelt": "从 ${minValue}(包括) 至 ${maxValue} (不包括)",
  "info-gtlte": "从 ${minValue}(不包括) 至 ${maxValue} (包括)",
  "info-gtelte": "从 ${minValue}(包括) 至 ${maxValue} (包括)",
  "info-lt": "${maxValue} 以前 (不包括)",
  "info-lte": "${maxValue} 以前 (包括)",
  "info-gt": "${minValue} 以后 (不包括)",
  "info-gte": "${minValue} 以后 (包括)",
  "expt-NA": "未设置日期范围",
  "expt-eq": "Date == ${minValue}",
  "expt-ne": "Date != ${minValue}",
  "expt-gtlt": "${minValue} < Date < ${maxValue}",
  "expt-gtelt": "${minValue} ≤ Date < ${maxValue}",
  "expt-gtlte": "${minValue} < Date ≤ ${maxValue}",
  "expt-gtelte": "${minValue} ≤ Date ≤ ${maxValue}",
  "expt-lt": "Date < ${maxValue}",
  "expt-lte": "Date ≤ ${maxValue}",
  "expt-gt": "Date > ${minValue}",
  "expt-gte": "Date ≥ ${minValue}",
  "max": "至",
  "max-val": "结束日期",
  "max-included": "包含结束日期",
  "min": "从",
  "min-val": "开始日期",
  "min-included": "包含开始日期",
  "included": "包含",
  "excluded": "不包含",
  "mode-as-range": "日期区间",
  "mode-as-value": "精确日期",
};

const TiInputDateRangeInfo: TiComInfo = {
  icon: "zmdi-calendar-note",
  race: TiComRace.INPUT,
  name: COM_TYPE,
  text: "i18n:ti-input-date-range-com-name",
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  com: TiInputDateRange,
  install: (app: App) => {
    app.component(COM_TYPE, TiInputDateRangeInfo);
  },
  defaultProps: "simple",
  exampleProps: [
    {
      name: "simple",
      text: "i18n:simple",
      comConf: {
        value: "[2026-03-01,2026-03-31]",
        valueType: "str",
      } as InputDateRangeProps,
    },
    {
      name: "as-info",
      text: "i18n:ti-input-date-range-example-as-info",
      comConf: {
        value: {
          hasMinValue: true,
          minValue: "2026-04-01",
          minValueIncluded: true,
          hasMaxValue: true,
          maxValue: "2026-04-30",
          maxValueIncluded: true,
        },
        valueType: "info",
      } as InputDateRangeProps,
    },
    {
      name: "as-obj",
      text: "i18n:ti-input-date-range-example-as-obj",
      comConf: {
        value: {
          $gte: "2026-05-01",
          $lte: "2026-05-31",
        },
        valueType: "obj",
      } as InputDateRangeProps,
    },
    {
      name: "as-array",
      text: "i18n:ti-input-date-range-example-as-array",
      comConf: {
        value: ["2026-06-01", "2026-06-30"],
        valueType: "array",
      } as InputDateRangeProps,
    },
    {
      name: "mode-value",
      text: "i18n:ti-input-date-range-example-mode-value",
      comConf: {
        value: "[2026-03-01,2026-03-31]",
        valueType: "str",
        defaultEditMode: "value",
      } as InputDateRangeProps,
    },
  ],
};

export * from "./daterange-types";
export { TiInputDateRange, TiInputDateRangeInfo };
