import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiTags from './TiTags.vue';
import example from './example';
import { TiTagsMeta, en_us, zh_cn } from "./ti-tags-meta";
const COM_TYPE = "TiTags";

const TiTagsInfo: TiComInfo = {
  ...TiTagsMeta,
  com: TiTags,
  install: (app: App) => {
    app.component(COM_TYPE, TiTags);
  },
};

export * from './ti-tags-types';
export { TiTags, TiTagsInfo };
