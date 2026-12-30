import type { App } from "vue";
import type { TiComInfo } from "../../../../_type/core-types";
import { TiComRace } from "../../../../_type/core-types";
import { COM_TYPES } from '../../../lib-com-types';
import example from './example';
import type { ComGroup } from "../../../../core/load-mode";

export const en_us = {
  'com-name': 'Upload Tile',
  'example-in-progress': 'In Progress',
  'example-nil': 'Nil Value',
  'upload': 'Upload',
  'clean': 'Clean',
};
export const zh_cn = {
  'com-name': '上传贴片',
  'example-in-progress': '带进度条',
  'example-nil': '空值',
  'upload': '上传',
  'clean': '清除',
};
export const COM_TYPE = COM_TYPES.UploadTile;

/** TiUploadTile 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiUploadTileMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: 'fas-cloud-arrow-up',
  race: TiComRace.TILE,
  name: COM_TYPE,
  text: 'i18n:ti-upload-tile-com-name',
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    padding: '20px',
  },
  defaultProps: 'simple',
  exampleProps: [example.simple, example.inProgress, example.nil],
  exampleModel: {
    'upload': 'upload',
    'clear': 'clear',
    'fire': 'fire',
    'stop-upload': 'stop-upload',
  },
  group: "upload" as const,
};