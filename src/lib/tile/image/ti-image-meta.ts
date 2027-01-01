import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import example from './example';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'Image',
  'example-svg': 'SVG',
  'example-icon': 'Icon Font',
  'example-any': 'Any File',
  'example-local-any': 'Local Any',
};
export const zh_cn = {
  'com-name': '图像',
  'example-svg': 'SVG',
  'example-icon': '字体图标',
  'example-any': '任意文件',
  'example-local-any': '本地文件',
};
export const COM_TYPE = COM_TYPES.Image;

/** TiImage 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiImageMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-image",
  race: TiComRace.TILE,
  name: COM_TYPE,
  text: 'i18n:ti-image-com-name',
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  exampleModel: {
    change: '',
  },
  defaultProps: 'simple',
  exampleProps: [
    example.simple,
    example.svg,
    example.icon,
    example.any,
    example.local_any,
  ],
  group: "html-content" as const,
};