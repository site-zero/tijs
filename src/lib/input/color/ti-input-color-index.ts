import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiInputColor from './TiInputColor.vue';
import example from './example';
import { TiInputColorMeta, en_us, zh_cn } from "./ti-input-color-meta";
const COM_TYPE = "TiInputColor";

const TiInputColorInfo: TiComInfo = {
  ...TiInputColorMeta,
  com: TiInputColor,
  install: (app: App) => {
    app.component(COM_TYPE, TiInputColor);
  },
};

export * from './ti-input-color-types';
export { TiInputColor, TiInputColorInfo };
