import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import example from './example';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'Thumbnail',
  'example-color-text': 'Color Text',
  'example-multi-indicators': 'Multi Indicators',
  'example-in-progress': 'In Progress',
};
export const zh_cn = {
  'com-name': '缩略图',
  'example-color-text': '彩色文本',
  'example-multi-indicators': '多重指示标记',
  'example-in-progress': '带进度条',
};
export const COM_TYPE = COM_TYPES.Thumb;

/** TiThumb 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiThumbMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: 'zmdi-pin-assistant',
  race: TiComRace.TILE,
  name: COM_TYPE,
  text: 'i18n:ti-thumb-com-name',
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  defaultProps: 'simple',
  exampleProps: [
    example.simple,
    example.colorText,
    example.multiIndicators,
    example.inProgress,
  ],
  group: "html-content" as const,
};