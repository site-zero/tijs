import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiHtmlSnippet from './TiHtmlSnippet.vue';
import { simple } from './example/index';
import { TiHtmlSnippetMeta, en, cn } from "./html-snippet-meta";
const COM_TYPE = "TiHtmlSnippet";

const TiHtmlSnippetInfo: TiComInfo = {
  ...TiHtmlSnippetMeta,
  com: TiHtmlSnippet,
  install: (app: App) => {
    app.component(COM_TYPE, TiHtmlSnippet);
  },
};

export * from './html-snippet-types';
export { TiHtmlSnippet, TiHtmlSnippetInfo };
