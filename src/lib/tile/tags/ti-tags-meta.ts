import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import example from './example';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'Tags',
  'example-with-icon': 'With Icon',
  'example-editable': 'Editable',
  'example-data-raw': 'Raw Data',
  'example-data-matcher': 'Filter Data',
};
export const zh_cn = {
  'com-name': '标签组',
  'example-with-icon': '带图标',
  'example-editable': '可编辑',
  'example-data-raw': '普通对象',
  'example-data-matcher': '过滤条件',
};
export const COM_TYPE = COM_TYPES.Tags;

/** TiTags 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiTagsMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-tags",
  race: TiComRace.TILE,
  name: COM_TYPE,
  text: 'i18n:ti-tags-com-name',
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  exampleModel: {
    sorted: 'value',
  },
  defaultProps: 'simple',
  exampleProps: [
    example.simple,
    example.withIcon,
    example.editable,
    example.dataRaw,
    example.dataMatcher,
  ],
  group: "basic" as const,
};