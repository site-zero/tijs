import { App, defineAsyncComponent } from "vue";
import { TiComInfo, TiComRace } from "../../../../_type";
import { COM_TYPES } from "../../../lib-com-types";
import { simple } from "./example";
import i18n from "./i18n";
import TiLayoutGrid from "./TiLayoutGrid.vue";
import { TiLayoutGridMeta } from "./ti-layout-grid-meta";
const COM_TYPE = "TiLayoutGrid";

const TiLayoutGridInfo: TiComInfo = {
  ...TiLayoutGridMeta,
  com: TiLayoutGrid,
  install: (app: App) => {
    app.component(COM_TYPE, TiLayoutGrid);
  },
};

export * from "./ti-layout-grid-types";
export { TiLayoutGrid, TiLayoutGridInfo };
