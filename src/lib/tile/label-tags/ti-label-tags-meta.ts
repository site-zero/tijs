import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import { LabelTagsProps } from './ti-label-tags-types';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'LabelTags',
  'example-with-options': 'With Option',
};
export const zh_cn = {
  'com-name': '选项标签',
  'example-with-options': '带选项标签组',
};
export const COM_TYPE = COM_TYPES.LabelTags;

/** TiLabelTags 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiLabelTagsMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-label-tags",
  race: TiComRace.TILE,
  name: COM_TYPE,
  text: 'i18n:ti-label-tags-com-name',
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  defaultProps: 'simple',
  exampleProps: [
    {
      name: 'simple',
      text: 'i18n:simple',
      comConf: {
        value:"A,B,C"
      } as LabelTagsProps,
    },
    {
      name: 'with-options',
      text: 'i18n:ti-label-tags-example-with-options',
      comConf: {
        value:"A,B,C",
        options: [
          { text: 'Option A', value: 'A' },
          { text: 'Option B', value: 'B' },
          { text: 'Option C', value: 'C' },
        ]
      } as LabelTagsProps,
    },
  ],
  group: "basic" as const,
};