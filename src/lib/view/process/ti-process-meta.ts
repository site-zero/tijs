import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import example from './example';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'Process',
  'example-abortable': 'Abortable',
  'example-list': 'Status List',
};
export const zh_cn = {
  'com-name': '处理过程',
  'example-abortable': '可中止',
  'example-list': '状态列表',
};
export const COM_TYPE = COM_TYPES.Process;

/** TiProcess 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiProcessMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: 'zmdi-tv-list',
  race: TiComRace.VIEW,
  name: COM_TYPE,
  text: 'i18n:ti-process-com-name',
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  defaultProps: 'simple',
  exampleProps: [example.simple, example.abortable, example.list],
  group: "basic" as const,
};