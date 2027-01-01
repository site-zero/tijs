import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from "../../lib-com-types";
import type { ComGroup } from "../../../core/load-mode";

export const COM_TYPE = COM_TYPES.HtmlFrame;
export const en_us = {
  "com-name": "Html Frame",
};
export const zh_cn = {
  "com-name": "HTML框架",
};

/** TiHtmlFrame 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiHtmlFrameMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-html-frame",
  race: TiComRace.TILE,
  name: COM_TYPE,
  text: "i18n:ti-html-frame-com-name",
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    width: "100%",
    maxWidth: "unset",
    height: "100%",
    padding: "20px",
  },
  defaultProps: "simple",
  exampleProps: [
    {
      name: "simple",
      text: "i18n:simple",
      comConf: {
        value: `<h1>Heading</h1><ul><li>item 1</li><li>item 2</li></ul>`,
      },
    },
  ],
  group: "html-content" as const,
};