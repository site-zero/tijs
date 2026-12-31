import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import type { ComGroup } from "../../../core/load-mode";
import example from "./example";

export const COM_TYPE = "TiInputPicker";

export const en_us = {
  "com-name": "InputPicker",
  placeholder: "Select an item",
  "dialog-title": "Select",
  "search-placeholder": "Search...",
  "no-result": "No matching items",
  loading: "Loading...",
  "query-error": "Query failed",
  retry: "Retry",
  clear: "Clear",
  "ex-simple": "Local single select (List)",
  "ex-multi-str": "Local multi select (str)",
  "ex-query-list": "Async query + Pager (single)",
  "ex-query-multi-str": "Async cross-page multi (str)",
  "ex-table-multi": "Table columns multi (array)",
  "ex-input-custom": "Input customization & typing",
};

export const zh_cn = {
  "com-name": "挑选输入框",
  placeholder: "请选择一项",
  "dialog-title": "选择",
  "search-placeholder": "搜索...",
  "no-result": "没有匹配项",
  loading: "加载中...",
  "query-error": "Query failed",
  retry: "重试",
  clear: "清除选择",
  "ex-simple": "本地单选（列表）",
  "ex-multi-str": "本地多选（str 逗号拼接）",
  "ex-query-list": "异步分页查询（单选列表）",
  "ex-query-multi-str": "异步跨页多选（str）",
  "ex-table-multi": "表格列多选（array）",
  "ex-input-custom": "输入框定制与手输",
};

/** TiInputPicker 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiInputPickerMeta: Omit<TiComInfo, "com" | "install"> & {
  group?: ComGroup;
} = {
  icon: "fas-crosshairs",
  race: TiComRace.INPUT,
  name: COM_TYPE,
  text: "i18n:ti-input-picker-com-name",
  i18n: {
    en_us,
    en_uk: en_us,
    zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    width: "80%",
    minWidth: "240px",
    maxWidth: "560px",
  },
  defaultProps: "simple",
  exampleProps: [
    example.simple,
    example.multiStr,
    example.queryList,
    example.queryMultiStr,
    example.tableMulti,
    example.inputCustom,
  ],
  exampleModel: {
    change: "value",
  },
  group: "form-select",
};
