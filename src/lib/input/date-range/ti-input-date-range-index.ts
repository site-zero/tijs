import { TiComInfo, TiComRace } from "@site0/tijs";
import { App } from "vue";
import TiInputDateRange from "./TiInputDateRange.vue";
import { InputDateRangeProps } from "./daterange-types";
import { TiInputDateRangeMeta, en_us, zh_cn } from "./ti-input-date-range-meta";
const COM_TYPE = "TiInputDateRange";

const TiInputDateRangeInfo: TiComInfo = {
  ...TiInputDateRangeMeta,
  com: TiInputDateRange,
  install: (app: App) => {
    app.component(COM_TYPE, TiInputDateRange);
  },
};

export * from "./daterange-types";
export { TiInputDateRange, TiInputDateRangeInfo };
