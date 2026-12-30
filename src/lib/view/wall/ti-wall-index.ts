import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiWall from './TiWall.vue';
import example from './example';
import { TiWallMeta, en_us, zh_cn } from "./ti-wall-meta";
const COM_TYPE = "TiWall";

const TiWallInfo: TiComInfo = {
  ...TiWallMeta,
  com: TiWall,
  install: (app: App) => {
    app.component(COM_TYPE, TiWall);
  },
};

export * from './ti-wall-types';
export { TiWall, TiWallInfo };
