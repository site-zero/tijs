import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiButton from './TiButton.vue';
import { ButtonProps } from './ti-button-types';
import { TiButtonMeta, en_us, zh_cn } from "./ti-button-meta";
const COM_TYPE = "TiButton";

const TiButtonInfo: TiComInfo = {
  ...TiButtonMeta,
  com: TiButton,
  install: (app: App) => {
    app.component(COM_TYPE, TiButton);
  },
};

export * from './ti-button-types';
export { TiButton, TiButtonInfo };
