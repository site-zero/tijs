import { TiComInfo, TiComRace } from "@site0/tijs";
import { App } from "vue";
import BatchFormName from "./BatchFormName.vue";
import { BatchFormNameMeta, en_us, zh_cn } from "./batch-form-name-meta";
const COM_TYPE = "BatchFormName";

const BatchFormNameInfo: TiComInfo = {
  ...BatchFormNameMeta,
  com: BatchFormName,
  install: (app: App) => {
    app.component(COM_TYPE, BatchFormName);
  },
};

export * from "./batch-form-name-types";
export { BatchFormName, BatchFormNameInfo };
