import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiTree from './TiTree.vue';
import example from './example';
import { TiTreeMeta, en_us, zh_cn } from "./ti-tree-meta";
const COM_TYPE = "TiTree";

const TiTreeInfo: TiComInfo = {
  ...TiTreeMeta,
  com: TiTree,
  install: (app: App) => {
    app.component(COM_TYPE, TiTree);
  },
};

export * from './ti-tree-types';
export { TiTree, TiTreeInfo };
