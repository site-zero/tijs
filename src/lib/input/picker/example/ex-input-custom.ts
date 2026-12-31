import type { ComPropExample } from "../../../../_type/core-types";
import type { InputPickerProps } from "../ti-input-picker-types";
import { FRUIT_OPTIONS } from "./mock-options";

export default {
  name: "input_custom",
  text: "i18n:ti-input-picker-ex-input-custom",
  comConf: (): InputPickerProps => ({
    value: "",
    options: FRUIT_OPTIONS.map((it) => ({ ...it })),
    input: {
      placeholder: "Type or click star icon",
      suffixIcon: "zmdi-star",
      boxFontSize: "m",
    },
  }),
} as ComPropExample;
