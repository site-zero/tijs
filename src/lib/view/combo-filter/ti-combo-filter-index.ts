import { App } from "vue";
import { TiComInfo, TiComRace } from "../../../_type";
import { COM_TYPES } from "../../lib-com-types";
import TiComboFilter from "./TiComboFilter.vue";
import example from "./example";
import { TiComboFilterMeta, en_us, zh_cn } from "./ti-combo-filter-meta";
const COM_TYPE = "TiComboFilter";

const TiComboFilterInfo: TiComInfo = {
  ...TiComboFilterMeta,
  com: TiComboFilter,
  install: (app: App) => {
    app.component(COM_TYPE, TiComboFilter);
  },
};

export * from "./ti-combo-filter-types";
export { TiComboFilter, TiComboFilterInfo };
