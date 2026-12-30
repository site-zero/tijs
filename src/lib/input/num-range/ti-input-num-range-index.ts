import { TiComInfo, TiComRace } from "@site0/tijs";
import { App } from "vue";
import TiInputNumRange from "./TiInputNumRange.vue";
import { InputNumRangeProps } from "./inrange-types";
import { TiInputNumRangeMeta, en_us, zh_cn } from "./ti-input-num-range-meta";
const COM_TYPE = "TiInputNumRange";

const TiInputNumRangeInfo: TiComInfo = {
  ...TiInputNumRangeMeta,
  com: TiInputNumRange,
  install: (app: App) => {
    app.component(COM_TYPE, TiInputNumRange);
  },
};

export * from "./inrange-types";
export { TiInputNumRange, TiInputNumRangeInfo };
