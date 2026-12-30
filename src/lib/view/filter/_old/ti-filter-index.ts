import { App } from "vue";
import { TiComInfo, TiComRace } from "../../../../_type";
import { COM_TYPES } from "../../../lib-com-types";
import TiFilter from "./TiFilter.vue";
import example from "./example";
import { TiFilterMeta, en_us, zh_cn } from "./ti-filter-meta";
const COM_TYPE = "TiFilter";

const TiFilterInfo: TiComInfo = {
  ...TiFilterMeta,
  com: TiFilter,
  install: (app: App) => {
    app.component(COM_TYPE, TiFilter);
  },
};

export * from "./ti-filter-types";
export { TiFilter, TiFilterInfo };
