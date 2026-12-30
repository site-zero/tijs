import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiTabsForm from './TiTabsForm.vue';
import example from './example';
import { TiTabsFormMeta, en_us, zh_cn } from "./ti-tabs-form-meta";
const COM_TYPE = "TiTabsForm";

const TiTabsFormInfo: TiComInfo = {
  ...TiTabsFormMeta,
  com: TiTabsForm,
  install: (app: App) => {
    app.component(COM_TYPE, TiTabsForm);
  },
};

export * from './ti-tabs-form-types';
export { TiTabsForm, TiTabsFormInfo };
