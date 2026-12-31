import type { ComPropExample } from "../../../../_type/core-types";
import type { InputPickerProps } from "../ti-input-picker-types";
import { FRUIT_OPTIONS } from "./mock-options";

export default {
  name: "multi_str",
  text: "i18n:ti-input-picker-ex-multi-str",
  comConf: (): InputPickerProps => ({
    value: "apple,banana",
    multi: true,
    valueType: "str",
    placeholder: "i18n:ti-input-picker-placeholder",
    options: FRUIT_OPTIONS.map((it) => ({ ...it })),
  }),
} as ComPropExample;
