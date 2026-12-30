import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiInputDatetime from './TiInputDatetime.vue';
import example from './example';
import { TiInputDatetimeMeta, en_us, zh_cn } from "./ti-input-datetime-meta";
const COM_TYPE = "TiInputDatetime";

const TiInputDatetimeInfo: TiComInfo = {
  ...TiInputDatetimeMeta,
  com: TiInputDatetime,
  install: (app: App) => {
    app.component(COM_TYPE, TiInputDatetime);
  },
};

export * from './ti-input-datetime-types';
export { TiInputDatetime, TiInputDatetimeInfo };
