import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import type { App } from "vue";
import type { ComGroup } from "../../../core/load-mode";

export const COM_TYPE = "TiWeeks";
export const en_us = {
  "com-name": "TiWeeks",
};
export const zh_cn = {
  "com-name": "周视图",
};

/** TiWeeks 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiWeeksMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  tags: ["scaffold"],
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
  defaultProps: "",
  exampleProps: [],
  group: "schedule" as const,
};