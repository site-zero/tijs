import { BatchFormProps, TiComInfo, TiComRace } from "@site0/tijs";
import { App } from "vue";
import TiBatchForm from "./TiBatchForm.vue";
import { TiBatchFormMeta, en_us, zh_cn } from "./ti-batch-form-meta";
const COM_TYPE = "TiBatchForm";

const TiBatchFormInfo: TiComInfo = {
  ...TiBatchFormMeta,
  com: TiBatchForm,
  install: (app: App) => {
    app.component(COM_TYPE, TiBatchForm);
  },
};

export * from "./ti-batch-form-types";
export { TiBatchForm, TiBatchFormInfo };
export * from "./name/batch-form-name-index";
