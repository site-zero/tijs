import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiGridFields from './TiGridFields.vue';
import example from './example';
import { TiGridFieldsMeta, en_us, zh_cn } from "./ti-grid-fields-meta";
const COM_TYPE = "TiGridFields";

const TiGridFieldsInfo: TiComInfo = {
  ...TiGridFieldsMeta,
  com: TiGridFields,
  install: (app: App) => {
    app.component(COM_TYPE, TiGridFields);
  },
};

export { buildGridFields, buildOneGridField } from './build-grid-field';
export * from './ti-grid-fields-types';
export { TiGridFields, TiGridFieldsInfo };
