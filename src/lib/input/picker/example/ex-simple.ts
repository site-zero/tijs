import type { ComPropExample } from "../../../../_type/core-types";
import type { InputPickerProps } from "../ti-input-picker-types";
import { FRUIT_OPTIONS } from "./mock-options";

export default {
  name: "simple",
  text: "i18n:ti-input-picker-ex-simple",
  comConf: (): InputPickerProps => ({
    value: "apple",
    placeholder: "i18n:ti-input-picker-placeholder",
    options: FRUIT_OPTIONS.map((it) => ({ ...it })),
  }),
} as ComPropExample;
