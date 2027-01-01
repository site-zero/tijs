import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import example from './example';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'Datetime',
  'example-quickinput': 'Quick Input',
};
export const zh_cn = {
  'com-name': '日期时间框',
  'example-quickinput': '快速输入模式',
};
export const COM_TYPE = COM_TYPES.InputDatetime;

/** TiInputDatetime 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiInputDatetimeMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-input-datetime",
  race: TiComRace.INPUT,
  name: COM_TYPE,
  text: 'i18n:ti-input-datetime-com-name',
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    width: '80%',
    minWidth: '200px',
    maxWidth: '500px',
  },
  defaultProps: 'simple',
  exampleProps: [example.simple, example.quickinput],
  group: "form-date" as const,
};