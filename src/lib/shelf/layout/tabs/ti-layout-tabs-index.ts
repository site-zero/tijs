import { App, defineAsyncComponent } from "vue";
import { TiComInfo, TiComRace } from "../../../../_type";
import { COM_TYPES } from "../../../lib-com-types";
import { atBottom, atTop } from "./example";
import TiLayoutTabs from "./TiLayoutTabs.vue";
import { TiLayoutTabsMeta, en_us, zh_cn } from "./ti-layout-tabs-meta";
const COM_TYPE = "TiLayoutTabs";

const TiLayoutTabsInfo: TiComInfo = {
  ...TiLayoutTabsMeta,
  com: TiLayoutTabs,
  install: (app: App) => {
    app.component(COM_TYPE, TiLayoutTabs);
  },
};

export * from "./ti-layout-tabs-types";
export { TiLayoutTabs, TiLayoutTabsInfo };
