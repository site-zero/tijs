import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import example from './example';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'GridFields',
  'example-nested': 'Nested',
  'example-sameline': 'Single-row Fields',
  'example-editname': 'Editable Field Names',
  'example-status': 'Field Status',
};
export const zh_cn = {
  'com-name': '栅格字段组',
  'example-nested': '嵌套',
  'example-sameline': '整行字段',
  'example-editname': '编辑名称',
  'example-status': '字段状态',
};
export const COM_TYPE = COM_TYPES.GridFields;

/** TiGridFields 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiGridFieldsMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-grid-fields",
  race: TiComRace.INNER,
  name: COM_TYPE,
  text: 'i18n:ti-grid-fields-com-name',
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    width: '100%',
    height: '100%',
  },
  defaultProps: 'simple',
  exampleProps: [
    example.simple,
    example.nested,
    example.sameline,
    example.editname,
    example.status,
  ],
  exampleModel: {
    change: {
      key: 'data',
      val: '=..',
      mode: 'assign',
    },
  },
  group: "form-core" as const,
};
