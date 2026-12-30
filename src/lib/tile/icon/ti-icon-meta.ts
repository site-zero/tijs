import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from "../../lib-com-types";
import { IconProps } from "./ti-icon-types";
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  "com-name": "Icon",
  "example-simple-icon": "Simple",
  "example-color-icon": "Colorized",
  "example-color-icon-val": "Colorized by Value",
  "example-image-icon": "Image",
  "example-svg-icon": "SVG",
};
export const zh_cn = {
  "com-name": "图标",
  "example-simple-icon": "简单图标",
  "example-color-icon": "颜色图标",
  "example-color-icon-val": "通过值设置颜色",
  "example-image-icon": "图片图标",
  "example-svg-icon": "SVG图标",
};
export const COM_TYPE = COM_TYPES.Icon;

/** TiIcon 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiIconMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "fas-fan",
  race: TiComRace.TILE,
  name: COM_TYPE,
  text: "i18n:ti-icon-com-name",
  i18n: {
    en_us,
    en_uk: en_us,
    zh_cn,
    zh_hk: zh_cn,
  },
  defaultProps: "simple-icon",
  exampleProps: [
    {
      name: "simple-icon",
      text: "i18n:ti-icon-example-simple-icon",
      comConf: {
        value: "zmdi-slideshare",
      } as IconProps,
    },
    {
      name: "color-icon",
      text: "i18n:ti-icon-example-color-icon",
      comConf: {
        className: "s128",
        value: "fas-snowflake",
        color: "#F00",
        opacity: 0.8,
      } as IconProps,
    },
    {
      name: "color-icon-val",
      text: "i18n:ti-icon-example-color-icon-val",
      comConf: {
        className: "s128",
        value: {
          type: "font",
          logicType: "info",
          value: "fas-snowflake",
        },
        opacity: 0.8,
      } as IconProps,
    },
    {
      name: "image-icon",
      text: "i18n:ti-icon-example-image-icon",
      comConf: {
        className: "s128",
        value: "/ti-logo.png",
      } as IconProps,
    },
    {
      name: "svg-icon",
      text: "i18n:ti-icon-example-svg-icon",
      comConf: {
        className: "s256",
        value: "/dna.svg",
      } as IconProps,
    },
  ],
  group: "basic" as const,
};