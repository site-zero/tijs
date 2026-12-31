import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import type { ComGroup } from "../../../core/load-mode";
import example from "./example";

export const COM_TYPE = "TiFalls";
export const en_us = {
  "com-name": "Falls",
  "example-simple": "Waterfall",
  "example-wall-item": "Custom wallItem",
  "example-fixed-columns": "Fixed 3 columns & multi-select",
  "example-empty": "Empty state",
};
export const zh_cn = {
  "com-name": "瀑布贴",
  "example-simple": "不等高瀑布",
  "example-wall-item": "自定义 wallItem",
  "example-fixed-columns": "固定 3 列与多选",
  "example-empty": "空态展示",
};

/** TiFalls 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiFallsMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "zmdi-view-dashboard",
  race: TiComRace.VIEW,
  name: COM_TYPE,
  text: "i18n:ti-falls-com-name",
  i18n: {
    en_us,
    en_uk: en_us,
    zh_cn,
    zh_hk: zh_cn,
  },
  defaultProps: "simple",
  exampleProps: [
    example.simple,
    example.wallItem,
    example.fixedColumns,
    example.empty,
  ],
  exampleModel: {
    select: [
      {
        key: "currentId",
        val: "=currentId",
      },
      {
        key: "checkedIds",
        val: "=checkedIds",
      },
    ],
  },
  group: "html-content" as const,
};
