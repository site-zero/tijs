import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiInputNum from './TiInputNum.vue';
import example from './example';
import { TiInputNumMeta, en_us, zh_cn } from "./ti-input-num-meta";
const COM_TYPE = "TiInputNum";

const TiInputNumInfo: TiComInfo = {
  ...TiInputNumMeta,
  com: TiInputNum,
  install: (app: App) => {
    app.component(COM_TYPE, TiInputNum);
  },
};

export * from './ti-input-num-types';
export { TiInputNum, TiInputNumInfo };
