import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import type { App } from "vue";
import { COM_TYPES } from "../../lib-com-types";
import example from "./example";
import type { ComGroup } from "../../../core/load-mode";

export const COM_TYPE = COM_TYPES.FilterBar;
export const en_us = {
  "com-name": "Filter Bar",
  "example-explain": "Explain",
};
export const zh_cn = {
  "com-name": "过滤条",
  "example-explain": "自解释字段",
};

/** TiFilterBar 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiFilterBarMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-filter-bar",
  race: TiComRace.EDIT,
  name: COM_TYPE,
  text: "i18n:ti-filter-bar-com-name",
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    maxWidth: "800px",
  },
  defaultProps: "simple",
  exampleProps: [example.simple, example.explain],
  group: "filter" as const,
};