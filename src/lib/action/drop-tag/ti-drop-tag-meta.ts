import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from "../../lib-com-types";
import { DropTagProps } from "./ti-drop-tag-types";
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  "com-name": "Drop Tag",
  "example-only-icon": "Icon Only",
  "example-with-tip": "With Tip",
};
export const zh_cn = {
  "com-name": "下拉标签",
  "example-only-icon": "仅图标",
  "example-with-tip": "带提示",
};
export const COM_TYPE = COM_TYPES.DropTag;

/** TiDropTag 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiDropTagMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-drop-tag",
  race: TiComRace.ACTION,
  name: COM_TYPE,
  text: "i18n:ti-drop-tag-com-name",
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    position: "relative",
    width: "80%",
    minWidth: "100px",
    maxWidth: "300px",
    padding: "3em",
  },
  defaultProps: "simple",
  exampleProps: [
    {
      name: "simple",
      text: "i18n:simple",
      comConf: {
        value: "zh-cn",
        options: "#Languages",
        tipListMinWidth: "150px",
      } as DropTagProps,
    },
    {
      name: "only-icon",
      text: "i18n:ti-drop-tag-example-only-icon",
      comConf: {
        value: "auto-color-mode",
        options: "#ColorThemes",
        tipListMinWidth: "120px",
        boxFontSize: "b",
        hideText: true,
        hideTip: true,
      } as DropTagProps,
    },
    {
      name: "with-tip",
      text: "i18n:ti-drop-tag-example-with-tip",
      comConf: {
        value: "KG",
        options: "#Quantities",
        optionFilter: { type: "WEIGHT" },
        optionKeepRaw: true,
        tipListMinWidth: "350px",
        tipFormat: "VTP",
        tipItemTagStyles: {
          value: { width: "4em", color: "inherit" },
        },
        getTip: "type",
      } as DropTagProps,
    },
  ],
  group: "basic" as const,
};
