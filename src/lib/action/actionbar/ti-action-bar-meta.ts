import type { App } from "vue";
import type { TiComInfo, Vars } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from "../../lib-com-types";
import example from "./example";
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  "com-name": "Action Bar",
  "example-visibility": "Visibility",
  "example-mode-v": "Vertical Mode",
  "example-bool": "Bool Items",
  "example-button-group": "Button Group",
  "example-toolbar": "Tool Bar",
};
export const zh_cn = {
  "com-name": "动作条",
  "example-visibility": "可见性",
  "example-mode-v": "垂直模式",
  "example-bool": "布尔选项",
  "example-button-group": "按钮组",
  "example-toolbar": "工具条",
};
export const COM_TYPE = COM_TYPES.ActionBar;

/** TiActionBar 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiActionBarMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-action-bar",
  race: TiComRace.ACTION,
  name: COM_TYPE,
  text: "i18n:ti-action-bar-com-name",
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  exampleModel: {
    fire: (val, comConf: Vars): Vars => {
      let fireName = val.name;
      if ("toggle-showDeleted" == fireName) {
        comConf.vars.showDeleted = !comConf.vars.showDeleted;
      } else if ("toggle-showMarkNum" == fireName) {
        comConf.vars.showMarkNum = !comConf.vars.showMarkNum;
      }
      return comConf;
    },
  },
  defaultProps: "simple",
  exampleProps: [
    example.simple,
    example.visiblity,
    example.modeV,
    example.boolItems,
    example.buttonGroup,
    example.toolbar,
  ],
  group: "layout" as const,
};