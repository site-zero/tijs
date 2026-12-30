import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiDroplist from './TiDroplist.vue';
import example from './example';
import { TiDroplistMeta, en_us, zh_cn } from "./ti-droplist-meta";
const COM_TYPE = "TiDroplist";

const TiDroplistInfo: TiComInfo = {
  ...TiDroplistMeta,
  com: TiDroplist,
  install: (app: App) => {
    app.component(COM_TYPE, TiDroplist);
  },
};

export * from './ti-droplist-types';
export { TiDroplist, TiDroplistInfo };
