import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiRoadblock from './TiRoadblock.vue';
import { TiRoadblockMeta, en_us, zh_cn } from "./ti-roadblock-meta";
const COM_TYPE = "TiRoadblock";

const TiRoadblockInfo: TiComInfo = {
  ...TiRoadblockMeta,
  com: TiRoadblock,
  install: (app: App) => {
    app.component(COM_TYPE, TiRoadblock);
  },
};

export * from './ti-roadblock-types';
export { TiRoadblock, TiRoadblockInfo };
