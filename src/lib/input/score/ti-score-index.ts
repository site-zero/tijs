import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiScore from './TiScore.vue';
import { ScoreProps } from './ti-score-types';
import { TiScoreMeta, en_us, zh_cn } from "./ti-score-meta";
const COM_TYPE = "TiScore";

const TiScoreInfo: TiComInfo = {
  ...TiScoreMeta,
  com: TiScore,
  install: (app: App) => {
    app.component(COM_TYPE, TiScore);
  },
};

export * from './ti-score-types';
export { TiScore, TiScoreInfo };
