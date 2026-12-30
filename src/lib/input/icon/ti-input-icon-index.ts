import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiInputIcon from './TiInputIcon.vue';
import example from './example';
import { TiInputIconMeta, en_us, zh_cn } from "./ti-input-icon-meta";
const COM_TYPE = "TiInputIcon";

const TiInputIconInfo: TiComInfo = {
  ...TiInputIconMeta,
  com: TiInputIcon,
  install: (app: App) => {
    app.component(COM_TYPE, TiInputIcon);
  },
};

export * from './ti-input-icon-types';
export { TiInputIcon, TiInputIconInfo };
