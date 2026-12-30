import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import example from './example';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'InputPicker',
  'example-partly': 'Partly',
};
export const zh_cn = {
  'com-name': '挑选输入框',
  'example-partly': '分段显示',
};
export const COM_TYPE = COM_TYPES.InputPicker;

/** TiInputPicker 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiInputPickerMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  tags: ['scaffold'],
  icon: 'fas-crosshairs',
  race: TiComRace.INPUT,
  name: COM_TYPE,
  text: 'i18n:ti-input-picker-com-name',
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    width: '80%',
    minWidth: '120px',
    maxWidth: '300px',
  },
  defaultProps: 'simple',
  exampleProps: [example.simple],
  group: "form-select" as const,
};