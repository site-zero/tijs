import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiImage from './TiImage.vue';
import example from './example';
import { TiImageMeta, en_us, zh_cn } from "./ti-image-meta";
const COM_TYPE = "TiImage";

const TiImageInfo: TiComInfo = {
  ...TiImageMeta,
  com: TiImage,
  install: (app: App) => {
    app.component(COM_TYPE, TiImage);
  },
};

export * from './ti-image-types';
export { TiImage, TiImageInfo };
