import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import example from './example';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'Input Group',
};
export const zh_cn = {
  'com-name': '输入控件组',
};
export const COM_TYPE = COM_TYPES.InputGroup;

/** TiInputGroup 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiInputGroupMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-input-group",
  race: TiComRace.INPUT,
  name: COM_TYPE,
  text: 'i18n:ti-input-group-com-name',
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    width:"96%",
    minidth:'300px',
    maxWidth:'600px'
  },
  defaultProps: 'simple',
  exampleProps: [example.simple],
  group: "form-core" as const,
};