import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import { simple } from './example/index';
import type { ComGroup } from "../../../core/load-mode";

export let en = {
  'com-name': 'Text Snippet',
};
export let cn = {
  'com-name': '文字片段',
};
export const COM_TYPE = COM_TYPES.TextSnippet;

/** TiTextSnippet 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiTextSnippetMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-text-snippet",
  race: TiComRace.TILE,
  name: COM_TYPE,
  text: 'i18n:ti-text-snippet-com-name',
  i18n: {
    en_us: en,
    en_uk: en,
    zh_cn: cn,
    zh_hk: cn,
  },
  defaultProps: 'simple',
  exampleProps: [simple],
  group: "basic" as const,
};