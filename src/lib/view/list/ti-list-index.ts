import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiList from './TiList.vue';
import example from './example';
import { TiListMeta, en_us, zh_cn } from "./ti-list-meta";
const COM_TYPE = "TiList";

const TiListInfo: TiComInfo = {
  ...TiListMeta,
  com: TiList,
  install: (app: App) => {
    app.component(COM_TYPE, TiList);
  },
};

export * from './ti-list-types';
export { TiList, TiListInfo };
