import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiInputText from './TiInputText.vue';
import example from './example';
import { TiInputTextMeta, en_us, zh_cn } from "./ti-input-text-meta";
const COM_TYPE = "TiInputText";

const TiInputTextInfo: TiComInfo = {
  ...TiInputTextMeta,
  com: TiInputText,
  install: (app: App) => {
    app.component(COM_TYPE, TiInputText);
  },
};

export * from './ti-input-text-types';
export { TiInputText, TiInputTextInfo };
