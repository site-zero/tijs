import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../../_type';
import { COM_TYPES } from '../../../lib-com-types';
import TiUploadTile from './TiUploadTile.vue';
import example from './example';
import { TiUploadTileMeta, en_us, zh_cn } from "./ti-upload-tile-meta";
const COM_TYPE = "TiUploadTile";

const TiUploadTileInfo: TiComInfo = {
  ...TiUploadTileMeta,
  com: TiUploadTile,
  install: (app: App) => {
    app.component(COM_TYPE, TiUploadTile);
  },
};

export * from './ti-upload-tile-types';
export { TiUploadTile, TiUploadTileInfo };
