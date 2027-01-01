import type { TiComInfo } from "../../../../_type/core-types";
import type { TiEditRichProseProps } from "./ti-edit-rich-prose-types";
import { TiComRace } from "../../../../_type/core-types";
import type { App } from "vue";
import { COM_TYPES } from "../../../lib-com-types";
import type { ComGroup } from "../../../../core/load-mode";

export const COM_TYPE = COM_TYPES.EditRichProse;
export const en_us = {
  "com-name": "Rich Prose Editor",
};
export const zh_cn = {
  "com-name": "富文本编辑",
};

/** TiEditRich 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiEditRichProseMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  tags: ['ing'],
  icon: "@com-edit-rich-prose",
  race: TiComRace.EDIT,
  name: COM_TYPE,
  text: "i18n:ti-edit-rich-prose-com-name",
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  defaultProps: "simple",
  exampleProps: [
    {
      name: "simple",
      text: "i18n:simple",
      comConf: {} as TiEditRichProseProps,
    },
  ],
  group: "rich-edit" as const,
};
