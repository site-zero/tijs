import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiThumb from './TiThumb.vue';
import example from './example';
import { TiThumbMeta, en_us, zh_cn } from "./ti-thumb-meta";
const COM_TYPE = "TiThumb";

const TiThumbInfo: TiComInfo = {
  ...TiThumbMeta,
  com: TiThumb,
  install: (app: App) => {
    app.component(COM_TYPE, TiThumb);
  },
};

export * from './ti-thumb-types';
export { TiThumb, TiThumbInfo };
