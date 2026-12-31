import type { ComPropExample } from "../../../../_type";
import type { FallsProps } from "../ti-falls-types";

export default {
  name: "empty",
  text: "i18n:ti-falls-example-empty",
  comConf: {
    data: [],
    minColumnWidth: "240px",
    emptyRoadblock: {
      mode: "fit",
      layout: "B",
      size: "s",
      icon: "zmdi-view-dashboard",
      text: "暂无瀑布卡片",
    },
  } as FallsProps,
} as ComPropExample;
