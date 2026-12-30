import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiSorter from './TiSorter.vue';
import example from './example';
import { TiSorterMeta, en_us, zh_cn } from "./ti-sorter-meta";
const COM_TYPE = "TiSorter";

const TiSorterInfo: TiComInfo = {
  ...TiSorterMeta,
  com: TiSorter,
  install: (app: App) => {
    app.component(COM_TYPE, TiSorter);
  },
};

export * from './ti-sorter-types';
export { TiSorter, TiSorterInfo };
