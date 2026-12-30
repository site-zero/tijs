import { App } from "vue";
import { TiComInfo, TiComRace } from "../../../_type";
import { COM_TYPES } from "../../lib-com-types";
import TiTable from "./TiTable.vue";
import { d10k, d1k, d300, editable, simple } from "./example";
import i18n from "./i18n";
import { TiTableMeta } from "./ti-table-meta";
const COM_TYPE = "TiTable";

const TiTableInfo: TiComInfo = {
  ...TiTableMeta,
  com: TiTable,
  install: (app: App) => {
    app.component(COM_TYPE, TiTable);
  },
};

export * from "./ti-table-types";
export { TiTable, TiTableInfo };
