import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiFalls from './TiFalls.vue';
import example from './example';
import { TiFallsMeta, en_us, zh_cn } from "./ti-falls-meta";
const COM_TYPE = "TiFalls";

const TiFallsInfo: TiComInfo = {
  ...TiFallsMeta,
  com: TiFalls,
  install: (app: App) => {
    app.component(COM_TYPE, TiFalls);
  },
};

export * from './ti-falls-types';
export { TiFalls, TiFallsInfo };
