import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from "../../lib-com-types";
import example from "./example";
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  "com-name": "ComboFilter",
  "sort-title": "SORT",
  "sort-setup": "Setup Sorter",
  "example-comfy": "Comfy",
  "example-tight": "Tight",
  "example-oneline": "One Line",
  "example-nomenu": "No Menu",
};
export const zh_cn = {
  "com-name": "组合过滤器",
  "sort-title": "排序",
  "sort-setup": "设置排序",
  "example-comfy": "舒适布局",
  "example-tight": "紧凑布局",
  "example-oneline": "单行布局",
  "example-nomenu": "无菜单舒适布局",
};
export const COM_TYPE = COM_TYPES.ComboFilter;

/** TiComboFilter 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiComboFilterMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "fas-filter-circle-dollar",
  race: TiComRace.VIEW,
  name: COM_TYPE,
  text: "i18n:ti-combo-filter-com-name",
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
  },
  defaultProps: "comfy",
  exampleProps: [example.comfy, example.tight, example.oneline, example.nomenu],
  group: "filter" as const,
};