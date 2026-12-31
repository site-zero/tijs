import type { ComPropExample, Vars } from "../../../../_type";
import type { FallsProps } from "../ti-falls-types";
import { mockFallsData } from "./mock-falls-data";

export default {
  name: "wall-item",
  text: "i18n:ti-falls-example-wall-item",
  comConf: () =>
    ({
      minColumnWidth: "240px",
      gap: "m",
      canSelect: true,
      vars: {
        badge: "推荐",
      },
      wallItem: (ctx: Vars) => ({
        comType: "TiBlock",
        comConf: {
          title: ctx.item.title,
          icon: ctx.item.icon,
          comType: "TiTextSnippet",
          comConf: {
            text: `${ctx.badge} · ${ctx.item.summary}`,
            textStyle: {
              lineHeight: "1.6",
              padding: "8px",
            },
          },
        },
      }),
      data: mockFallsData(12),
    }) as FallsProps,
} as ComPropExample;
