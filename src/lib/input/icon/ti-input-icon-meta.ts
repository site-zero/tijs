import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import example from './example';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'Input Icon',
};
export const zh_cn = {
  'com-name': '选择图标',
};
export const COM_TYPE = COM_TYPES.InputIcon;

/** TiInputIcon 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiInputIconMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  tags: ['scaffold'],
  icon: "@com-input-icon",
  race: TiComRace.INPUT,
  name: COM_TYPE,
  text: 'i18n:ti-input-icon-com-name',
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  defaultProps: 'simple',
  exampleProps: [example.simple],
  group: "form-select" as const,
};