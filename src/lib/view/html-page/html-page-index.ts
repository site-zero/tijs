import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiHtmlPage from './TiHtmlPage.vue';
import { simple } from './example/index';
import { TiHtmlPageMeta, en, cn } from "./html-page-meta";
const COM_TYPE = "TiHtmlPage";

const TiHtmlPageInfo: TiComInfo = {
  ...TiHtmlPageMeta,
  com: TiHtmlPage,
  install: (app: App) => {
    app.component(COM_TYPE, TiHtmlPage);
  },
};

export * from './html-page-types';
export { TiHtmlPage, TiHtmlPageInfo };
