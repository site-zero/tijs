import { TiComInfo, TiComRace } from "@site0/tijs";
import { App } from "vue";
import TiWeeks from "./TiWeeks.vue";
import { TiWeeksMeta, en_us, zh_cn } from "./ti-weeks-meta";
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
