import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiProcess from './TiProcess.vue';
import example from './example';
import { TiProcessMeta, en_us, zh_cn } from "./ti-process-meta";
const COM_TYPE = "TiProcess";

const TiProcessInfo: TiComInfo = {
  ...TiProcessMeta,
  com: TiProcess,
  install: (app: App) => {
    app.component(COM_TYPE, TiProcess);
  },
};

export * from './ti-process-types';
export { TiProcess, TiProcessInfo };
