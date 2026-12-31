import type { ComPropExample } from "../../../../_type/core-types";
import type { InputPickerProps } from "../ti-input-picker-types";

const ROWS = [
  { code: "CN", name: "China", category: "Asia" },
  { code: "JP", name: "Japan", category: "Asia" },
  { code: "DE", name: "Germany", category: "Europe" },
  { code: "FR", name: "France", category: "Europe" },
  { code: "BR", name: "Brazil", category: "Americas" },
  { code: "CA", name: "Canada", category: "Americas" },
];

export default {
  name: "table_multi",
  text: "i18n:ti-input-picker-ex-table-multi",
  comConf: (): InputPickerProps => ({
    value: ["CN"],
    options: ROWS.map((it) => ({ ...it })),
    multi: true,
    valueType: "array",
    viewMode: "table",
    getValue: "code",
    getText: "name",
    table: {
      columns: [
        { name: "code", title: "Code" },
        { name: "name", title: "Name" },
        { name: "category", title: "Category" },
      ],
    },
  }),
} as ComPropExample;
