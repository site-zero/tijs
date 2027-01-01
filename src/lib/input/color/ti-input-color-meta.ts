import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import type { ComGroup } from "../../../core/load-mode";
import { COM_TYPES } from "../../lib-com-types";
import example from "./example";

export const en_us = {
  "com-name": "Color",
  "clear-color": "Clear color",
  "label-r": "R",
  "label-g": "G",
  "label-b": "B",
  "label-alpha": "Alpha",
  "ex-simple": "Auto (Hex6)",
  "ex-rgba": "RGBA string",
  "ex-rgb-tuple": "RGB tuple",
  "ex-gray": "Gray (0-255)",
  "ex-alpha": "Alpha (0-1)",
};
export const zh_cn = {
  "com-name": "颜色框",
  "clear-color": "清除颜色",
  "label-r": "红",
  "label-g": "绿",
  "label-b": "蓝",
  "label-alpha": "透明度",
  "ex-simple": "自动识别（Hex6）",
  "ex-rgba": "RGBA 字符串",
  "ex-rgb-tuple": "RGB 元组",
  "ex-gray": "灰度（0-255）",
  "ex-alpha": "透明度（0-1）",
};
export const COM_TYPE = COM_TYPES.InputColor;

/** TiInputColor 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiInputColorMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-input-color",
  race: TiComRace.INPUT,
  name: COM_TYPE,
  text: "i18n:ti-input-color-com-name",
  i18n: {
    en_us,
    en_uk: en_us,
    zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    width: "80%",
    minWidth: "220px",
    maxWidth: "360px",
  },
  defaultProps: "simple",
  exampleModel: { change: "value" },
  exampleProps: [
    example.simple,
    example.rgba,
    example.rgbTuple,
    example.gray,
    example.alpha,
  ],
  group: "form-select" as const,
};
