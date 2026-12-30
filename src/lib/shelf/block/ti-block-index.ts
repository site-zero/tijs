import { App } from 'vue';
import { COM_TYPES } from '../../lib-com-types';
import { TiComInfo, TiComRace } from '../../../_type';
import TiBlock from './TiBlock.vue';
import { TiBlockMeta, en_us, zh_cn } from "./ti-block-meta";
const COM_TYPE = "TiBlock";

const TiBlockInfo: TiComInfo = {
  ...TiBlockMeta,
  com: TiBlock,
  install: (app: App) => {
    app.component(COM_TYPE, TiBlock);
  },
};

export { TiBlock, TiBlockInfo };
export * from './ti-block-types';
