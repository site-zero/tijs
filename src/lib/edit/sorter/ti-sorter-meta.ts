import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import example from './example';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'Sorter',
  'empty': 'No sort condition',
  'choose': 'Choose Sorter Fields',
};
export const zh_cn = {
  'com-name': '排序器',
  'empty': '无排序条件',
  'choose': '选择排序字段',
};
export const COM_TYPE = COM_TYPES.Sorter;

/** TiSorter 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiSorterMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: 'zmdi-sort-asc',
  race: TiComRace.EDIT,
  name: COM_TYPE,
  text: 'i18n:ti-sorter-com-name',
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  defaultProps: 'simple',
  exampleProps: [example.simple],
  group: "filter" as const,
};