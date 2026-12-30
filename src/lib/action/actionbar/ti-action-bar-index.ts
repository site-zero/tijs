import { App } from "vue";
import { TiComInfo, TiComRace, Vars } from "../../../_type";
import { COM_TYPES } from "../../lib-com-types";
import TiActionBar from "./TiActionBar.vue";
import example from "./example";
import { TiActionBarMeta, en_us, zh_cn } from "./ti-action-bar-meta";
const COM_TYPE = "TiActionBar";

const TiActionBarInfo: TiComInfo = {
  ...TiActionBarMeta,
  com: TiActionBar,
  install: (app: App) => {
    app.component(COM_TYPE, TiActionBar);
  },
};

export * from "./ti-action-bar-types";
export { TiActionBar, TiActionBarInfo };
