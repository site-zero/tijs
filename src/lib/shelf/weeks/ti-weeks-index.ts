import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import TiWeeks from "./TiWeeks.vue";
import { TiWeeksMeta } from "./ti-weeks-meta";

const COM_TYPE = "TiWeeks";

const TiWeeksInfo: TiComInfo = {
  ...TiWeeksMeta,
  com: TiWeeks,
  install: (app: App) => {
    app.component(COM_TYPE, TiWeeks);
  },
};

export * from "./ti-weeks-types";
export { TiWeeks, TiWeeksInfo };
