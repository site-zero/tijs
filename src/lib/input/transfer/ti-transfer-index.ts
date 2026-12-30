import { App } from 'vue';
import { COM_TYPES } from '../../lib-com-types';
import { TiComInfo, TiComRace } from '../../../_type';
import TiTransfer from './TiTransfer.vue';
import example from './example';
import { TiTransferMeta, en_us, zh_cn } from "./ti-transfer-meta";
const COM_TYPE = "TiTransfer";

const TiTransferInfo: TiComInfo = {
  ...TiTransferMeta,
  com: TiTransfer,
  install: (app: App) => {
    app.component(COM_TYPE, TiTransfer);
  },
};

export { TiTransfer, TiTransferInfo };
export * from './ti-transfer-types';
