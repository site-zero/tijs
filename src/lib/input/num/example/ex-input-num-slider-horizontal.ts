import type { ComPropExample } from "../../../../_type/core-types";
import type { InputNumProps } from "../ti-input-num-types";

export default {
  name: "sliderHorizontal",
  text: "i18n:ti-input-num-example-slider-horizontal",
  comConf: {
    value: 30,
    mode: "slider",
    sliderOrientation: "horizontal",
    minValue: 0,
    maxValue: 100,
    step: 1,
    width: "200px",
  } as InputNumProps,
} as ComPropExample;
