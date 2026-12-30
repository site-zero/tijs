import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import example from './example';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'Radio List',
  'example-with-icon': 'With Icon',
  'example-with-tip': 'With Tip',
};
export const zh_cn = {
  'com-name': '单选列表',
  'example-with-icon': '带图标列表',
  'example-with-tip': '带备注列表',
};
export const COM_TYPE = COM_TYPES.RadioList;

/** TiRadioList 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiRadioListMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: 'zmdi-dot-circle-alt',
  race: TiComRace.INPUT,
  name: COM_TYPE,
  text: 'i18n:ti-radio-list-com-name',
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    width: "100%",
    height: "100%",
    maxWidth: "unset",
    position: "unset",
    display: "block",
  },
  defaultProps: 'simple',
  exampleProps: [example.simple, example.with_icon, example.with_tip],
  group: "form-core" as const,
};