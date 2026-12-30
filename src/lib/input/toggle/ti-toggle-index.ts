import { App } from "vue";
import { TiComInfo, TiComRace } from "../../../_type";
import { COM_TYPES } from "../../lib-com-types";
import TiToggle from "./TiToggle.vue";
import { ToggleProps } from "./ti-toggle-types";
import { TiToggleMeta, en_us, zh_cn } from "./ti-toggle-meta";
const COM_TYPE = "TiToggle";

const TiToggleInfo: TiComInfo = {
  ...TiToggleMeta,
  com: TiToggle,
  install: (app: App) => {
    app.component(COM_TYPE, TiToggle);
  },
};

export * from "./ti-toggle-types";
export { TiToggle, TiToggleInfo };
