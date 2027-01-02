import type { App } from "vue";
import type { TiComInfo, Vars } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import example from './example';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'Pager',
  'example-jumper': 'Jump Pager',
  'example-button': 'Button Pager',
  'example-dotted': 'Dotted Pager',
};
export const zh_cn = {
  'com-name': '翻页器',
  'example-jumper': '跳转翻页',
  'example-button': '按钮翻页',
  'example-dotted': '指示器翻页',
};
export const COM_TYPE = COM_TYPES.Pager;

/** TiPager 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiPagerMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-pager",
  race: TiComRace.ACTION,
  name: COM_TYPE,
  text: 'i18n:ti-pager-com-name',
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  defaultProps: 'jumper',
  exampleProps: [example.jumper, example.button, example.dotted],
  exampleModel: {
    'change-page-number': 'pageNumber',
    'change-page-size': (pageSize, config) => {
      let { pageCount, totalCount, count } = config;
      let re = { pageSize } as Vars;
      if (pageSize > 1) {
        pageCount = Math.ceil(totalCount / pageSize);
        re.count = Math.min(count, pageSize);
        re.pageCount = pageCount;
      }
      return re;
    },
  },
  group: "filter" as const,
};
