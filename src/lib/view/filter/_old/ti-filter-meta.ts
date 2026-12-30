import type { App } from "vue";
import type { TiComInfo } from "../../../../_type/core-types";
import { TiComRace } from "../../../../_type/core-types";
import { COM_TYPES } from "../../../lib-com-types";
import example from "./example";
import type { ComGroup } from "../../../../core/load-mode";

export const en_us = {
  "com-name": "Filter",
  "customize": "Customize",
  "advance": "Advance",
  "example-at-bottom": "Menu At Bottom",
  "example-at-right": "Menu At Right",
  "example-at-none": "Not Menu",
};
export const zh_cn = {
  "com-name": "过滤器",
  "customize": "定制条件",
  "advance": "高级搜索",
  "example-at-bottom": "菜单在底部",
  "example-at-right": "菜单在右侧",
  "example-at-none": "无菜单",
};
export const COM_TYPE = COM_TYPES.Filter;

/** TiFilter 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiFilterMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "zmdi-filter-list",
  race: TiComRace.VIEW,
  name: COM_TYPE,
  text: "i18n:ti-filter-com-name",
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    width: "100%",
    height: "100%",
    padding: "20px",
    maxWidth: "unset",
    position: "unset",
    display: "block",
  },
  defaultProps: "at_right",
  exampleProps: [example.atRight, example.atBottom, example.atNone],
  exampleModel: {
    "change": "value",
    "reset": {
      key: "value",
      val: {},
    },
    "change-major": "majorFields",
  },
  group: "filter" as const,
};