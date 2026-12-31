import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import TiInputColor from "./TiInputColor.vue";
import { TiInputColorMeta } from "./ti-input-color-meta";

const COM_TYPE = "TiInputColor";

const TiInputColorInfo: TiComInfo = {
  ...TiInputColorMeta,
  com: TiInputColor,
  install: (app: App) => {
    app.component(COM_TYPE, TiInputColor);
  },
};

export * from "./ti-input-color-types";
export { TiInputColor, TiInputColorInfo };
