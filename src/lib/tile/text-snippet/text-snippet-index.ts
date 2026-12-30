import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiTextSnippet from './TiTextSnippet.vue';
import { simple } from './example/index';
import { TiTextSnippetMeta, en, cn } from "./text-snippet-meta";
const COM_TYPE = "TiTextSnippet";

const TiTextSnippetInfo: TiComInfo = {
  ...TiTextSnippetMeta,
  com: TiTextSnippet,
  install: (app: App) => {
    app.component(COM_TYPE, TiTextSnippet);
  },
};

export * from './text-snippet-types';
export { TiTextSnippet, TiTextSnippetInfo };
