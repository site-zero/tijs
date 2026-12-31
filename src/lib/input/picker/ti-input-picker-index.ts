import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import TiInputPicker from "./TiInputPicker.vue";
import { TiInputPickerMeta } from "./ti-input-picker-meta";

const COM_TYPE = "TiInputPicker";

const TiInputPickerInfo: TiComInfo = {
  ...TiInputPickerMeta,
  com: TiInputPicker,
  install: (app: App) => {
    app.component(COM_TYPE, TiInputPicker);
  },
};

export * from "./ti-input-picker-types";
export { TiInputPicker, TiInputPickerInfo };
