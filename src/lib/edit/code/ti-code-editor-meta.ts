import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import example from './example';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'Code Editor',
  'example-js': 'JS',
  'example-css': 'CSS',
  'example-json': 'JSON',
  'example-html': 'HTML',
  'example-markdown': 'MARKDOWN',
};
export const zh_cn = {
  'com-name': '代码编辑',
  'example-js': 'JS',
  'example-css': 'CSS',
  'example-json': 'JSON',
  'example-html': 'HTML',
  'example-markdown': 'MARKDOWN',
};
export const COM_TYPE = COM_TYPES.CodeEditor;

/** TiCodeEditor 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiCodeEditorMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-code-editor",
  race: TiComRace.EDIT,
  name: COM_TYPE,
  text: 'i18n:ti-code-editor-com-name',
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  defaultProps: 'simple',
  exampleProps: [
    example.simple,
    example.html,
    example.css,
    example.js,
    example.json,
    example.markdown,
  ],
  group: "code-edit" as const,
};