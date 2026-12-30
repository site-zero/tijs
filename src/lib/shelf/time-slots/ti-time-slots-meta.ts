import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import type { App } from "vue";
import type { ComGroup } from "../../../core/load-mode";

export const COM_TYPE = "TiTimeSlots";
export const en_us = {
  "com-name": "TiTimeSlots",
};
export const zh_cn = {
  "com-name": "日时间槽",
};

/** TiTimeSlots 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiTimeSlotsMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  tags: ["scaffold"],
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
  defaultProps: "",
  exampleProps: [],
  group: "schedule" as const,
};