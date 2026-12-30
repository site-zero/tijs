import { TiComInfo, TiComRace } from "@site0/tijs";
import { App } from "vue";
import TiTimeSlots from "./TiTimeSlots.vue";
import { TiTimeSlotsMeta, en_us, zh_cn } from "./ti-time-slots-meta";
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
