import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiInputGroup from './TiInputGroup.vue';
import example from './example';
import { TiInputGroupMeta, en_us, zh_cn } from "./ti-input-group-meta";
const COM_TYPE = "TiInputGroup";

const TiInputGroupInfo: TiComInfo = {
  ...TiInputGroupMeta,
  com: TiInputGroup,
  install: (app: App) => {
    app.component(COM_TYPE, TiInputGroup);
  },
};

export * from './ti-input-group-types';
export { TiInputGroup, TiInputGroupInfo };
