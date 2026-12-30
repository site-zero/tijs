import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import example from './example';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'Form',
  'example-dynamic-title': 'Dynamic Title',
};
export const zh_cn = {
  'com-name': '表单',
  'example-dynamic-title': '动态字段标题',
};
export const COM_TYPE = COM_TYPES.Form;

/** TiForm 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiFormMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: 'fas-clipboard-list',
  race: TiComRace.SHELF,
  name: COM_TYPE,
  text: 'i18n:ti-form-com-name',
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    width: '100%',
    height: '100%',
  },
  defaultProps: 'simple',
  exampleProps: [example.simple, example.dynamicTitle],
  exampleModel: {
    change: {
      key: 'data',
      val: '=..',
      mode: 'assign',
    },
  },
  group: "form-core" as const,
};