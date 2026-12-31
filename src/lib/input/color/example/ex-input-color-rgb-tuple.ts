import type { ComPropExample } from "../../../../_type/core-types";
import type { InputColorProps } from "../ti-input-color-types";

export default {
  name: "rgb-tuple",
  text: "i18n:ti-input-color-ex-rgb-tuple",
  comConf: {
    value: [33, 150, 243],
    valueType: "rgb-tuple",
    width: "260px",
  } as InputColorProps,
} as ComPropExample;
