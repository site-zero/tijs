import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiRadioList from './TiRadioList.vue';
import example from './example';
import { TiRadioListMeta, en_us, zh_cn } from "./ti-radio-list-meta";
const COM_TYPE = "TiRadioList";

const TiRadioListInfo: TiComInfo = {
  ...TiRadioListMeta,
  com: TiRadioList,
  install: (app: App) => {
    app.component(COM_TYPE, TiRadioList);
  },
};

export * from './ti-radio-list-types';
export { TiRadioList, TiRadioListInfo };
