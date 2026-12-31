import type { ComPropExample } from "../../../../_type/core-types";
import type { InputPickerProps } from "../ti-input-picker-types";
import { createMockServer } from "./mock-options";

export default {
  name: "query_multi_str",
  text: "i18n:ti-input-picker-ex-query-multi-str",
  comConf: (): InputPickerProps => {
    const server = createMockServer(137, 180);
    return {
      value: "",
      multi: true,
      valueType: "str",
      query: server.query,
      pageSize: 20,
      placeholder: "i18n:ti-input-picker-placeholder",
    };
  },
} as ComPropExample;
