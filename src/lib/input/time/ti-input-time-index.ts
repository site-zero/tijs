import { App } from "vue";
import { TiComInfo, TiComRace } from "../../../_type";
import { COM_TYPES } from "../../lib-com-types";
import TiInputTime from "./TiInputTime.vue";
import { InputTimeProps } from "./ti-input-time-types";
import { TiInputTimeMeta, en_us, zh_cn } from "./ti-input-time-meta";
const COM_TYPE = "TiInputTime";

const TiInputTimeInfo: TiComInfo = {
  ...TiInputTimeMeta,
  com: TiInputTime,
  install: (app: App) => {
    app.component(COM_TYPE, TiInputTime);
  },
};

export * from "./ti-input-time-types";
export { TiInputTime, TiInputTimeInfo };
