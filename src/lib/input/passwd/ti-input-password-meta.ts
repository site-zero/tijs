import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import type { App } from "vue";
import { COM_TYPES } from "../../lib-com-types";
import { InputPasswordProps } from "./ti-input-password-types";
import type { ComGroup } from "../../../core/load-mode";

export const COM_TYPE = COM_TYPES.InputPassword;
export const en_us = {
  "com-name": "Password Input",
  "lvl1": "Very Weak",
  "lvl2": "Weak",
  "lvl3": "Normal",
  "lvl4": "Strong",
  "lvl5": "Very Strong",
  // "lvl1": "VW",
  // "lvl2": "Wk",
  // "lvl3": "Norm",
  // "lvl4": "Str",
  // "lvl5": "VS",
};
export const zh_cn = {
  "com-name": "密码输入框",
  "lvl1": "很弱",
  "lvl2": "较弱",
  "lvl3": "一般",
  "lvl4": "强",
  "lvl5": "很强",
};

/** TiInputPassword 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiInputPasswordMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-input-password",
  race: TiComRace.INPUT,
  name: COM_TYPE,
  text: "i18n:ti-input-password-com-name",
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    width: "80%",
    minWidth: "120px",
    maxWidth: "500px",
    margin: "40px auto",
    overflow: "visible",
  },
  defaultProps: "simple",
  exampleProps: [
    {
      name: "simple",
      text: "i18n:simple",
      comConf: {
        value: "",
        placeholder: "Please input password",
      } as InputPasswordProps,
    },
  ],
  group: "form-core" as const,
};