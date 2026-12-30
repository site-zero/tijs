import { App } from "vue";
import { COM_TYPES } from "../../lib-com-types";
import { TiComInfo, TiComRace } from "../../../_type";
import TiSidebar from "./TiSidebar.vue";
import { simple } from "./example";
import i18n from "./i18n";
import { TiSidebarMeta } from "./ti-sidebar-meta";
const COM_TYPE = "TiSidebar";

const TiSidebarInfo: TiComInfo = {
  ...TiSidebarMeta,
  com: TiSidebar,
  install: (app: App) => {
    app.component(COM_TYPE, TiSidebar);
  },
};

export { TiSidebar, TiSidebarInfo };
export * from "./ti-sidebar-types";
