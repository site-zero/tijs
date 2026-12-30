import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import example from './example';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'Wall',
  'example-selectable': 'Selectable',
};
export const zh_cn = {
  'com-name': '墙贴',
  'example-selectable': '可选择',
};
export const COM_TYPE = COM_TYPES.Wall;

/** TiWall 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiWallMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: 'zmdi-view-module',
  race: TiComRace.VIEW,
  name: COM_TYPE,
  text: 'i18n:ti-wall-com-name',
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  defaultProps: 'simple',
  exampleProps: [example.simple, example.selectable],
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
  group: "layout" as const,
};