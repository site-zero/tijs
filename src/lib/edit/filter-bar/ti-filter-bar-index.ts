import { TiComInfo, TiComRace } from "@site0/tijs";
import { App } from "vue";
import { COM_TYPES } from "../../lib-com-types";
import TiFilterBar from "./TiFilterBar.vue";
import example from "./example";
import { TiFilterBarMeta, en_us, zh_cn } from "./ti-filter-bar-meta";
const COM_TYPE = "TiFilterBar";

const TiFilterBarInfo: TiComInfo = {
  ...TiFilterBarMeta,
  com: TiFilterBar,
  install: (app: App) => {
    app.component("TiFilterBar", TiFilterBar);
  },
};

export * from "./ti-filter-bar-types";
export * from "./use-form-major";
export { TiFilterBar, TiFilterBarInfo };
