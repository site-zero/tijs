import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import example from './example';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'InputDate',
  'example-quickinput': 'Quick Input',
};
export const zh_cn = {
  'com-name': '日期选择',
  'example-quickinput': '快速输入模式',
};
export const COM_TYPE = COM_TYPES.InputDate;

/** TiInputDate 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiInputDateMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: 'zmdi-calendar-check',
  race: TiComRace.INPUT,
  name: COM_TYPE,
  text: 'i18n:ti-input-date-com-name',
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
  exampleProps: [example.simple, example.quickinput],
  group: "form-date" as const,
};