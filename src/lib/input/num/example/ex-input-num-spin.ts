import type { ComPropExample } from "../../../../_type/core-types";
import type { InputNumProps } from "../ti-input-num-types";

export default {
  name: "spin",
  text: "i18n:ti-input-num-example-spin",
  comConf: {
    value: 10,
    mode: "spin",
    step: 5,
    minValue: 0,
    maxValue: 100,
    width: "120px",
  } as InputNumProps,
} as ComPropExample;
