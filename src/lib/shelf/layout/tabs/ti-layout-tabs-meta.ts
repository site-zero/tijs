import type { App } from "vue";
import type { TiComInfo } from "../../../../_type/core-types";
import { TiComRace } from "../../../../_type/core-types";
import { COM_TYPES } from "../../../lib-com-types";
import { atBottom, atTop } from "./example";
import type { ComGroup } from "../../../../core/load-mode";

export const COM_TYPE = COM_TYPES.LayoutTabs;
export const en_us = {
  "com-name": "Tabs Layout",
  "example-at-top": "Tabs At Top",
  "example-at-bottom": "Tabs At Bottom",
};
export const zh_cn = {
  "com-name": "标签布局",
  "example-at-top": "标签组位于顶部",
  "example-at-bottom": "标签组位于底部",
};

/** TiLayoutTabs 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiLayoutTabsMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-layout-tabs",
  race: TiComRace.SHELF,
  name: COM_TYPE,
  text: "i18n:ti-layout-tabs-com-name",
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    width: "100%",
    height: "100%",
  },
  defaultProps: "at-top",
  exampleProps: [atTop, atBottom],
  group: "layout" as const,
};
