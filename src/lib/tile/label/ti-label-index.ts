import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import { LabelProps } from './ti-label-types';
import TiLabel from './TiLabel.vue';
import { TiLabelMeta, en_us, zh_cn } from "./ti-label-meta";
const COM_TYPE = "TiLabel";

const TiLabelInfo: TiComInfo = {
  ...TiLabelMeta,
  com: TiLabel,
  install: (app: App) => {
    app.component(COM_TYPE, TiLabel);
  },
};

export * from './ti-label-types';
export { TiLabel, TiLabelInfo };
