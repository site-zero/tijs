import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import { simple } from './example/index';
import type { ComGroup } from "../../../core/load-mode";

export let en = {
  'com-name': 'HTML Snippet',
};
export let cn = {
  'com-name': 'HTML片段',
};
export const COM_TYPE = COM_TYPES.HtmlSnippet;

/** TiHtmlSnippet 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiHtmlSnippetMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: 'zmdi-language-html5',
  race: TiComRace.TILE,
  name: COM_TYPE,
  text: 'i18n:ti-html-snippet-com-name',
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