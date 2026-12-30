import { App } from "vue";
import { TiComInfo, TiComRace } from "../../../_type";
import { COM_TYPES } from "../../lib-com-types";
import TiInputCode from "./TiInputCode.vue";
import { InputCodeProps } from "./ti-input-code-types";
import { TiInputCodeMeta, en_us, zh_cn } from "./ti-input-code-meta";
const COM_TYPE = "TiInputCode";

const TiInputCodeInfo: TiComInfo = {
  ...TiInputCodeMeta,
  com: TiInputCode,
  install: (app: App) => {
    app.component(COM_TYPE, TiInputCode);
  },
};

export * from "./ti-input-code-types";
export { TiInputCode, TiInputCodeInfo };
