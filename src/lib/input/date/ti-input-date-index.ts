import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiInputDate from './TiInputDate.vue';
import example from './example';
import { TiInputDateMeta, en_us, zh_cn } from "./ti-input-date-meta";
const COM_TYPE = "TiInputDate";

const TiInputDateInfo: TiComInfo = {
  ...TiInputDateMeta,
  com: TiInputDate,
  install: (app: App) => {
    app.component(COM_TYPE, TiInputDate);
  },
};

export { TiInputDate, TiInputDateInfo };
