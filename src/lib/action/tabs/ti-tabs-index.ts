import { App } from 'vue';
import { COM_TYPES } from '../../lib-com-types';
import { TiComInfo, TiComRace } from '../../../_type';
import TiTabs from './TiTabs.vue';
import * as example from './example';
import { TiTabsMeta, en_us, zh_cn } from "./ti-tabs-meta";
const COM_TYPE = "TiTabs";

const TiTabsInfo: TiComInfo = {
  ...TiTabsMeta,
  com: TiTabs,
  install: (app: App) => {
    app.component(COM_TYPE, TiTabs);
  },
};

export { TiTabs, TiTabsInfo };
export * from './ti-tabs-types';
