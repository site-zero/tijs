import type { App } from "vue";
import type { TiComInfo } from "../../../../_type/core-types";
import { TiComRace } from "../../../../_type/core-types";
import { COM_TYPES } from "../../../lib-com-types";
import { simple } from "./example";
import i18n from "./i18n";
import type { ComGroup } from "../../../../core/load-mode";

export const COM_TYPE = COM_TYPES.LayoutGrid;

/** TiLayoutGrid 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiLayoutGridMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-layout-grid",
  race: TiComRace.SHELF,
  name: COM_TYPE,
  text: "i18n:ti-layout-grid-com-name",
  i18n,
  liveStyle: {
    width: "100%",
    height: "100%",
  },
  defaultProps: "simple",
  exampleProps: [simple],
  group: "layout" as const,
};
