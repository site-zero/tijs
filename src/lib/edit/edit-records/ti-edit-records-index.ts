import { EditRecordsProps, TiComInfo, TiComRace } from "@site0/tijs";
import { App } from "vue";
import TiEditRecords from "./TiEditRecords.vue";
import { TiEditRecordsMeta, en_us, zh_cn } from "./ti-edit-records-meta";
const COM_TYPE = "TiEditRecords";

const TiEditRecordsInfo: TiComInfo = {
  ...TiEditRecordsMeta,
  com: TiEditRecords,
  install: (app: App) => {
    app.component(COM_TYPE, TiEditRecords);
  },
};

export * from "./edit-records-types.js";
export { TiEditRecords, TiEditRecordsInfo };
