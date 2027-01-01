import type { ComPropExample } from "../../../../_type/core-types";
import type { InputNumProps } from "../ti-input-num-types";

export default {
  name: "spinEnds",
  text: "i18n:ti-input-num-example-spin-ends",
  comConf: {
    value: 50,
    mode: "spin",
    stepPlacement: "ends",
    step: 10,
    minValue: 0,
    maxValue: 100,
    width: "140px",
  } as InputNumProps,
} as ComPropExample;
