import type { ComPropExample } from "../../../../_type/core-types";
import type { InputNumProps } from "../ti-input-num-types";

export default {
  name: "slider",
  text: "i18n:ti-input-num-example-slider",
  comConf: {
    value: 30,
    mode: "slider",
    minValue: 0,
    maxValue: 100,
    step: 5,
    sliderHeight: 120,
    width: "80px",
  } as InputNumProps,
} as ComPropExample;
