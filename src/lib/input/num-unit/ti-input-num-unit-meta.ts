import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import example from './example';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'InputNumUnit',
  'example-amount': 'Amount',
  'example-volume': 'Volume',
  'example-weight': 'Weight',
};
export const zh_cn = {
  'com-name': '带单位数字',
  'example-amount': '金额',
  'example-volume': '体积',
  'example-weight': '重量',
};
export const COM_TYPE = COM_TYPES.InputNumUnit;

/** TiInputNumUnit 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiInputNumUnitMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-input-num-unit",
  race: TiComRace.INPUT,
  name: COM_TYPE,
  text: 'i18n:ti-input-num-unit-com-name',
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    width: '80%',
    minWidth: '120px',
    maxWidth: '200px',
  },
  defaultProps: 'amount',
  exampleProps: [example.amount, example.volume, example.weight],
  group: "form-core" as const,
};