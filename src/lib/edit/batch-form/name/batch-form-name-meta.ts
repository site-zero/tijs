import type { TiComInfo } from "../../../../_type/core-types";
import { TiComRace } from "../../../../_type/core-types";
import type { App } from "vue";
import type { ComGroup } from "../../../../core/load-mode";

export const COM_TYPE = "BatchFormName";
export const en_us = {
  "com-name": "BatchFormName",
};
export const zh_cn = {
  "com-name": "BatchFormName",
};

/** BatchFormName 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const BatchFormNameMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-batch-form-name",
  race: TiComRace.INNER,
  asInner: true,
  name: COM_TYPE,
  text: "i18n:batch-form-name-com-name",
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  defaultProps: "",
  exampleProps: [],
  group: "form-advanced" as const,
};