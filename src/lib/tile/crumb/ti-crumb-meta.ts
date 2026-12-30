import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import type { App } from "vue";
import { COM_TYPES } from "../../lib-com-types";
import * as example from "./example/index";
import type { ComGroup } from "../../../core/load-mode";

export const COM_TYPE = COM_TYPES.Crumb;
export const en_us = {
  "com-name": "Crumb",
  "example-with-icon": "With Icon",
  "example-with-head": "With Head",
};
export const zh_cn = {
  "com-name": "面包屑导航条",
  "example-with-icon": "带图标",
  "example-with-head": "定制头部",
};

/** TiCrumb 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiCrumbMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "fas-angles-right",
  race: TiComRace.TILE,
  name: COM_TYPE,
  text: "i18n:ti-crumb-com-name",
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  defaultProps: "simple",
  exampleProps: [example.simple, example.withIcon, example.withHead],
  exampleModel: (eventName: string, payload: any) => {
    console.log("example::click-button", { eventName, payload });
  },
  group: "basic" as const,
};