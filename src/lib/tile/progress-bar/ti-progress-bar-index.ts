import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiProgressBar from './TiProgressBar.vue';
import { ProgressBarProps } from './ti-progress-bar-types';
import { TiProgressBarMeta, en_us, zh_cn } from "./ti-progress-bar-meta";
const COM_TYPE = "TiProgressBar";

const TiProgressBarInfo: TiComInfo = {
  ...TiProgressBarMeta,
  com: TiProgressBar,
  install: (app: App) => {
    app.component(COM_TYPE, TiProgressBar);
  },
};

export * from './ti-progress-bar-types';
export { TiProgressBar, TiProgressBarInfo };
