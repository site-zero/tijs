import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiTreeTable from './TiTreeTable.vue';
import example from './example';
import { TiTreeTableMeta, en_us, zh_cn } from "./ti-tree-table-meta";
const COM_TYPE = "TiTreeTable";

const TiTreeTableInfo: TiComInfo = {
  ...TiTreeTableMeta,
  com: TiTreeTable,
  install: (app: App) => {
    app.component(COM_TYPE, TiTreeTable);
  },
};

export * from './ti-tree-table-types';
export { TiTreeTable, TiTreeTableInfo };
