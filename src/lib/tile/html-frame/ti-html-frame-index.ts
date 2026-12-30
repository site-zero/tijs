import { App } from "vue";
import { TiComInfo, TiComRace } from "../../../_type";
import { COM_TYPES } from "../../lib-com-types";
import TiHtmlFrame from "./TiHtmlFrame.vue";
import { TiHtmlFrameMeta, en_us, zh_cn } from "./ti-html-frame-meta";
const COM_TYPE = "TiHtmlFrame";

const TiHtmlFrameInfo: TiComInfo = {
  ...TiHtmlFrameMeta,
  com: TiHtmlFrame,
  install: (app: App) => {
    app.component(COM_TYPE, TiHtmlFrame);
  },
};

export * from "./ti-html-frame-types";
export { TiHtmlFrame, TiHtmlFrameInfo };
