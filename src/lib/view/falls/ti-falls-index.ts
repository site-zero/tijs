import type { App } from "vue";
import type { TiComInfo } from "../../../_type";
import TiFalls from "./TiFalls.vue";
import { TiFallsMeta } from "./ti-falls-meta";

const COM_TYPE = "TiFalls";

const TiFallsInfo: TiComInfo = {
  ...TiFallsMeta,
  com: TiFalls,
  install: (app: App) => app.component(COM_TYPE, TiFalls),
};

export * from "./ti-falls-types";
export { TiFalls, TiFallsInfo };
