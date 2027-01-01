import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from "../../lib-com-types";
import { InputCodeProps } from "./ti-input-code-types";
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  "com-name": "Input Code",
};
export const zh_cn = {
  "com-name": "编号输入",
};
export const COM_TYPE = COM_TYPES.InputCode;

/** TiInputCode 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiInputCodeMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-input-code",
  race: TiComRace.INPUT,
  name: COM_TYPE,
  text: "i18n:ti-input-code-com-name",
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    display: "block",
    width: "80%",
    minWidth: "120px",
    maxWidth: "300px",
  },
  defaultProps: "simple",
  exampleProps: [
    {
      name: "simple",
      text: "i18n:simple",
      comConf: {
        placeholder: "Choose WT",
        options: "#Quantities",
        optionFilter: { type: "WAREHOUSE" },
        optionKeepRaw: true,
        value: "BO",
      } as InputCodeProps,
    },
  ],
  group: "form-core" as const,
};