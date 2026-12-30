import { App } from "vue";
import { TiComInfo, TiComRace } from "../../../_type";
import { COM_TYPES } from "../../lib-com-types";
import TiCheck from "./TiCheck.vue";
import { TiCheckMeta, en_us, zh_cn } from "./ti-check-meta";
const COM_TYPE = "TiCheck";

const TiCheckInfo: TiComInfo = {
  ...TiCheckMeta,
  com: TiCheck,
  install: (app: App) => {
    app.component(COM_TYPE, TiCheck);
  },
};

export * from "./ti-check-types";
export { TiCheck, TiCheckInfo };
