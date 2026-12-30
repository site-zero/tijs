import { App } from 'vue';
import { TiComInfo, TiComRace, Vars } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiPager from './TiPager.vue';
import example from './example';
import { TiPagerMeta, en_us, zh_cn } from "./ti-pager-meta";
const COM_TYPE = "TiPager";

const TiPagerInfo: TiComInfo = {
  ...TiPagerMeta,
  com: TiPager,
  install: (app: App) => {
    app.component(COM_TYPE, TiPager);
  },
};

export * from './ti-pager-types';
export { TiPager, TiPagerInfo };
