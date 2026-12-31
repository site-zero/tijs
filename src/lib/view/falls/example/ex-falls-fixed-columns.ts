import type { ComPropExample } from "../../../../_type";
import type { FallsProps } from "../ti-falls-types";
import { mockFallsData } from "./mock-falls-data";

export default {
  name: "fixed-columns",
  text: "i18n:ti-falls-example-fixed-columns",
  comConf: {
    columns: 3,
    gap: "m",
    height: "480px",
    multi: true,
    canSelect: true,
    showChecker: true,
    itemConStyle: {
      padding: "12px",
    },
    comType: "TiTextSnippet",
    comConf: {
      text: "=item.text",
      textStyle: {
        lineHeight: "1.6",
        whiteSpace: "pre-line",
      },
    },
    data: mockFallsData(15),
  } as FallsProps,
} as ComPropExample;
