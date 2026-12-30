import { App } from 'vue';
import { TiComInfo, TiComRace } from '../../../_type';
import { COM_TYPES } from '../../lib-com-types';
import TiCodeEditor from './TiCodeEditor.vue';
import example from './example';
import { TiCodeEditorMeta, en_us, zh_cn } from "./ti-code-editor-meta";
const COM_TYPE = "TiCodeEditor";

const TiCodeEditorInfo: TiComInfo = {
  ...TiCodeEditorMeta,
  com: TiCodeEditor,
  install: (app: App) => {
    app.component(COM_TYPE, TiCodeEditor);
  },
};

export * from './ti-code-editor-types';
export { TiCodeEditor, TiCodeEditorInfo };
