import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from "../../lib-com-types";
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  "com-name": "Loading",
  "example-simple-loading": "Simple Loading",
  "example-color-loading": "Color Loading",
};
export const zh_cn = {
  "com-name": "加载标牌",
  "example-simple-loading": "简单加载标牌",
  "example-color-loading": "彩色加载标牌",
};
export const COM_TYPE = COM_TYPES.Loading;

/** TiLoading 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiLoadingMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "fas-hourglass-half",
  race: TiComRace.VIEW,
  name: COM_TYPE,
  text: "i18n:ti-loading-com-name",
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    width: "100%",
    height: "100%",
  },
  defaultProps: "simple-loading",
  exampleProps: [
    {
      name: "simple-loading",
      text: "i18n:ti-loading-example-simple-loading",
      comConf: {},
    },
  ],
  group: "basic" as const,
};