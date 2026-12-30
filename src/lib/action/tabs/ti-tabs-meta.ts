import type { App } from "vue";
import { COM_TYPES } from '../../lib-com-types';
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import * as example from './example';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'Tabs',
  'example-at-top': 'At Top',
  'example-at-bottom': 'At Bottom',
  'example-very-long': 'Very Long Tabs',
  'example-very-many': 'Very Many Tabs',
  'example-t0': 'Tab 0',
  'example-t1': 'Tab 1',
  'example-t2': 'Tab 2',
  'example-t3': 'Tab 3',
  'example-t4': 'Tab 4',
};
export const zh_cn = {
  'com-name': '标签组',
  'example-at-top': '位于顶部',
  'example-at-bottom': '位于底部',
  'example-very-long': '长长的标签项',
  'example-very-many': '多多的标签项',
  'example-t0': '标签 0',
  'example-t1': '标签 1',
  'example-t2': '标签 2',
  'example-t3': '标签 3',
  'example-t4': '标签 4',
};
export const COM_TYPE = COM_TYPES.Tabs;

/** TiTabs 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiTabsMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: 'zmdi-tab-unselected',
  race: TiComRace.ACTION,
  name: COM_TYPE,
  text: 'i18n:ti-tabs-com-name',
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    width: '100%',
    padding: '20px',
  },
  defaultProps: 'at-top',
  exampleProps: [
    example.atTop,
    example.atBottom,
    example.veryLong,
    example.veryMany,
  ],
  exampleModel: {
    change: {
      key: 'value',
      val: '=0.index',
    },
  },
  group: "layout" as const,
};