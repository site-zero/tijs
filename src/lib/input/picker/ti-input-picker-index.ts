import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiInputPicker from './TiInputPicker.vue';
import example from './example';
import { TiInputPickerMeta, en_us, zh_cn } from "./ti-input-picker-meta";
const COM_TYPE = "TiInputPicker";

const TiInputPickerInfo: TiComInfo = {
  ...TiInputPickerMeta,
  com: TiInputPicker,
  install: (app: App) => {
    app.component(COM_TYPE, TiInputPicker);
  },
};

export * from './ti-input-picker-types';
export { TiInputPicker, TiInputPickerInfo };
