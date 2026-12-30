import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiForm from './TiForm.vue';
import example from './example';
import { TiFormMeta, en_us, zh_cn } from "./ti-form-meta";
const COM_TYPE = "TiForm";

const TiFormInfo: TiComInfo = {
  ...TiFormMeta,
  com: TiForm,
  install: (app: App) => {
    app.component(COM_TYPE, TiForm);
  },
};

export * from './ti-form-types';
export { TiForm, TiFormInfo };
