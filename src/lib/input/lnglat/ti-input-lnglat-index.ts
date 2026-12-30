import { App } from "vue";
import { TiComInfo, TiComRace } from "../../../_type";
import { COM_TYPES } from "../../lib-com-types";
import { InputLngLatProps } from "./ti-input-lnglat-types";
import TiInputLngLat from "./TiInputLngLat.vue";
import { TiInputLngLatMeta, en_us, zh_cn } from "./ti-input-lnglat-meta";
const COM_TYPE = "TiInputLngLat";

const TiInputLngLatInfo: TiComInfo = {
  ...TiInputLngLatMeta,
  com: TiInputLngLat,
  install: (app: App) => {
    app.component(COM_TYPE, TiInputLngLat);
  },
};

export * from "./ti-input-lnglat-types";
export { TiInputLngLat, TiInputLngLatInfo };
