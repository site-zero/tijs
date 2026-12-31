import type { ComPropExample } from "../../../../_type/core-types";
import type { InputPickerProps } from "../ti-input-picker-types";
import { createMockServer } from "./mock-options";

export default {
  name: "query_list",
  text: "i18n:ti-input-picker-ex-query-list",
  comConf: (): InputPickerProps => {
    const server = createMockServer(137, 180);
    return {
      value: "",
      query: server.query,
      pageSize: 20,
      queryVars: { source: "picker-demo" },
      placeholder: "i18n:ti-input-picker-placeholder",
    };
  },
} as ComPropExample;
