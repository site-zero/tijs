import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import { LabelProps } from './ti-label-types';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'Label',
  'example-type-color': 'Type Color',
  'example-with-icon': 'With Icon',
  'example-with-href': 'With Href',
};
export const zh_cn = {
  'com-name': '标签',
  'example-type-color': '类型颜色',
  'example-with-icon': '带图标',
  'example-with-href': '带超链接',
};
export const COM_TYPE = COM_TYPES.Label;

/** TiLabel 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiLabelMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: 'zmdi-label',
  race: TiComRace.TILE,
  name: COM_TYPE,
  text: 'i18n:ti-label-com-name',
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
        value: 'Hello Label',
      } as LabelProps,
    },
    {
      name: 'type-color',
      text: 'i18n:ti-label-example-type-color',
      comConf: {
        value: 'Hello Color Label Hello Color Label Hello Color Label',
        width: '200px',
        type: 'info',
        nowrap: true,
        showBorder: true,
        colorMode: 'box',
        boxRadius: 'm',
        boxFontSize: 'm',
        boxPadding: 'b',
      } as LabelProps,
    },
    {
      name: 'with-icon',
      text: 'i18n:ti-label-example-with-icon',
      comConf: {
        value: 'Hello Icon Label',
        //type: 'primary',
        nowrap: true,
        showBorder: true,
        colorMode: 'text',
        prefixIcon: 'zmdi-cake',
        prefixIconFor: 'clear',
        suffixIcon: 'zmdi-apple',
        suffixIconFor: 'copy',
        width: '200px',
        placeholder: 'without value'
      } as LabelProps,
    },
    {
      name: 'with-href',
      text: 'i18n:ti-label-example-with-href',
      comConf: {
        value: 'Lookup Hello',
        //type: 'primary',
        href: 'https://bing.com/search?q=${value}'
      } as LabelProps,
    },
  ],
  group: "basic" as const,
};