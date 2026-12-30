import { App } from "vue";
import { TiComInfo, TiComRace } from "../../../../_type";
import { COM_TYPES } from "../../../lib-com-types";
import TiUploadBar from "./TiUploadBar.vue";
import example from "./example";
import { TiUploadBarMeta, en_us, zh_cn } from "./ti-upload-bar-meta";
const COM_TYPE = "TiUploadBar";

const TiUploadBarInfo: TiComInfo = {
  ...TiUploadBarMeta,
  com: TiUploadBar,
  install: (app: App) => {
    app.component(COM_TYPE, TiUploadBar);
  },
};

export * from "./ti-upload-bar-types";
export { TiUploadBar, TiUploadBarInfo };
