import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiLabelTags from './TiLabelTags.vue';
import { LabelTagsProps } from './ti-label-tags-types';
import { TiLabelTagsMeta, en_us, zh_cn } from "./ti-label-tags-meta";
const COM_TYPE = "TiLabelTags";

const TiLabelTagsInfo: TiComInfo = {
  ...TiLabelTagsMeta,
  com: TiLabelTags,
  install: (app: App) => {
    app.component(COM_TYPE, TiLabelTags);
  },
};

export * from './ti-label-tags-types';
export { TiLabelTags, TiLabelTagsInfo };
