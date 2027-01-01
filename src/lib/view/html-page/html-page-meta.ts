import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import { simple } from './example/index';
import type { ComGroup } from "../../../core/load-mode";

export let en = {
  'com-name': 'HTML Page',
};
export let cn = {
  'com-name': 'HTML页面',
};
export const COM_TYPE = COM_TYPES.HtmlPage;

/** TiHtmlPage 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiHtmlPageMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-html-page",
  race: TiComRace.VIEW,
  name: COM_TYPE,
  text: 'i18n:ti-html-page-com-name',
  i18n: {
    en_us: en,
    en_uk: en,
    zh_cn: cn,
    zh_hk: cn,
  },
  defaultProps: 'simple',
  exampleProps: [simple],
  group: "html-content" as const,
};