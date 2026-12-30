import type { App } from "vue";
import { COM_TYPES } from "../../lib-com-types";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { simple } from "./example";
import i18n from "./i18n";
import type { ComGroup } from "../../../core/load-mode";

export const COM_TYPE = COM_TYPES.Sidebar;

/** TiSidebar 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiSidebarMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "fas-hill-rockslide",
  race: TiComRace.ACTION,
  name: COM_TYPE,
  text: "i18n:ti-sidebar-com-name",
  i18n,
  defaultProps: "simple",
  exampleProps: [simple],
  group: "layout" as const,
};