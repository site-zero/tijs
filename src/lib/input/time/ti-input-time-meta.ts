import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from "../../lib-com-types";
import { InputTimeProps } from "./ti-input-time-types";
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  "com-name": "Time Box",
  "example-sec": "To Seconds",
  "example-big": "Big Font",
};
export const zh_cn = {
  "com-name": "时间框",
  "example-sec": "精确到秒",
  "example-big": "大字体",
};
export const COM_TYPE = COM_TYPES.InputTime;

/** TiInputTime 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiInputTimeMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-input-time",
  race: TiComRace.INPUT,
  name: COM_TYPE,
  text: "i18n:ti-input-time-com-name",
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  defaultProps: "simple",
  exampleProps: [
    {
      name: "simple",
      text: "i18n:simple",
      comConf: {
        value: "09:15",
      } as InputTimeProps,
    },
    {
      name: "sec",
      text: "i18n:ti-input-time-example-sec",
      comConf: {
        value: "12:34:56",
        timeMode: "sec",
      } as InputTimeProps,
    },
    {
      name: "big",
      text: "i18n:ti-input-time-example-big",
      comConf: {
        value: "09:15",
        timeMode: "sec",
        input: {
          boxFontSize: "h",
          boxPadding: "m",
          width: "3em",
        },
      } as InputTimeProps,
    },
  ],
  group: "form-date" as const,
};