import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiSwitcher from './TiSwitcher.vue';
import example from './example';
import { TiSwitcherMeta, en_us, zh_cn } from "./ti-switcher-meta";
const COM_TYPE = "TiSwitcher";

const TiSwitcherInfo: TiComInfo = {
  ...TiSwitcherMeta,
  com: TiSwitcher,
  install: (app: App) => {
    app.component(COM_TYPE, TiSwitcher);
  },
};

export * from './ti-switcher-types';
export { TiSwitcher, TiSwitcherInfo };
