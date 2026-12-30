import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiInputNumUnit from './TiInputNumUnit.vue';
import example from './example';
import { TiInputNumUnitMeta, en_us, zh_cn } from "./ti-input-num-unit-meta";
const COM_TYPE = "TiInputNumUnit";

const TiInputNumUnitInfo: TiComInfo = {
  ...TiInputNumUnitMeta,
  com: TiInputNumUnit,
  install: (app: App) => {
    app.component(COM_TYPE, TiInputNumUnit);
  },
};

export * from './ti-input-num-unit-types';
export { TiInputNumUnit, TiInputNumUnitInfo };
