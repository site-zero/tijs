import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import TiTimeSlots from "./TiTimeSlots.vue";
import { TiTimeSlotsMeta } from "./ti-time-slots-meta";

const COM_TYPE = "TiTimeSlots";

const TiTimeSlotsInfo: TiComInfo = {
  ...TiTimeSlotsMeta,
  com: TiTimeSlots,
  install: (app: App) => {
    app.component(COM_TYPE, TiTimeSlots);
  },
};

export * from "./ti-time-slots-types";
export { TiTimeSlots, TiTimeSlotsInfo };
