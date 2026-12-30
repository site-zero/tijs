import { App } from "vue";
import { TiComInfo, TiComRace } from "../../../_type";
import { COM_TYPES } from "../../lib-com-types";
import TiLoading from "./TiLoading.vue";
import { TiLoadingMeta, en_us, zh_cn } from "./ti-loading-meta";
const COM_TYPE = "TiLoading";

const TiLoadingInfo: TiComInfo = {
  ...TiLoadingMeta,
  com: TiLoading,
  install: (app: App) => {
    app.component(COM_TYPE, TiLoading);
  },
};

export { TiLoading, TiLoadingInfo };
