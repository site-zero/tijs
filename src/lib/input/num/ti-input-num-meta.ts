import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import example from './example';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'InputNum',
  'example-partly': 'Partly',
  'example-amount': 'Amount',
  'example-spin': 'Spin buttons',
  'example-spin-left': 'Spin buttons (left)',
  'example-spin-ends': 'Minus / Plus ends',
  'example-slider': 'Vertical slider',
  'example-slider-horizontal': 'Horizontal slider',
};
export const zh_cn = {
  'com-name': '数字输入',
  'example-partly': '分段显示',
  'example-amount': '货币金额',
  'example-spin': '步进按钮（右侧）',
  'example-spin-left': '步进按钮（左侧）',
  'example-spin-ends': '首尾加减按钮',
  'example-slider': '纵向滑杆',
  'example-slider-horizontal': '横向滑杆',
};
export const COM_TYPE = COM_TYPES.InputNum;

/** TiInputNum 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiInputNumMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-input-num",
  race: TiComRace.INPUT,
  name: COM_TYPE,
  text: 'i18n:ti-input-num-com-name',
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
  exampleProps: [
    example.simple,
    example.partly,
    example.amount,
    example.spin,
    example.spinLeft,
    example.spinEnds,
    example.slider,
    example.sliderHorizontal,
  ],
  group: "form-core" as const,
};