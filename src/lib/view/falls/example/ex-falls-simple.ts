import type { ComPropExample } from "../../../../_type";
import type { FallsProps } from "../ti-falls-types";
import { mockFallsData } from "./mock-falls-data";

export default {
  name: "simple",
  text: "i18n:ti-falls-example-simple",
  comConf: {
    minColumnWidth: "220px",
    gap: "12px",
    canSelect: true,
    itemConStyle: {
      padding: "12px",
    },
    comType: "TiTextSnippet",
    comConf: {
      text: "=item.text",
      prefixIcon: "=item.icon",
      textStyle: {
        lineHeight: "1.6",
        whiteSpace: "pre-line",
      },
    },
    data: mockFallsData(14),
  } as FallsProps,
} as ComPropExample;
