import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import example from './example';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'Tree Table',
  'example-with-icon': 'With Icon',
  'example-with-tip': 'With Tip',
  'example-multi-with-icon': 'Multi-select with Icon',
  'example-multi-with-tip': 'Multi-select with Tip',
};
export const zh_cn = {
  'com-name': '树状表格',
  'example-with-icon': '带图标列表',
  'example-with-tip': '带备注列表',
  'example-multi-with-icon': '多选带图标',
  'example-multi-with-tip': '多选带备注',
};
export const COM_TYPE = COM_TYPES.TreeTable;

/** TiTreeTable 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiTreeTableMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  tags: ['ing'],
  icon: "@com-tree-table",
  race: TiComRace.VIEW,
  name: COM_TYPE,
  text: 'i18n:ti-tree-table-com-name',
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  defaultProps: 'simple',
  exampleProps: [
    example.simple,
    example.withIcon,
    example.withTip,
    example.multiWithIcon,
    example.multiWithTip,
  ],
  exampleModel: {
    select: [
      {
        key: 'currentId',
        val: '=currentId',
      },
      {
        key: 'checkedIds',
        val: '=checkedIds',
      },
    ],
  },
  group: "data-table" as const,
};
