import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import type { App } from "vue";
import { InputComboProps } from "./input-combo-types";
import type { ComGroup } from "../../../core/load-mode";

export const COM_TYPE = "TiInputCombo";
export const en_us = {
  "com-name": "Combo Input",
};
export const zh_cn = {
  "com-name": "复合输入框",
};

/** TiInputCombo 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiInputComboMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "fas-address-book",
  race: TiComRace.INPUT,
  name: COM_TYPE,
  text: "i18n:ti-input-combo-com-name",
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
        value: "Some Text",
        valueCase: "upperAll",
        autoSelect: true,
        showSizeWhen: "auto",
        showSizeAt: "top-right",
        forceShowSizeWhen: "fullsize",
        maxSize: 10,
      } as InputComboProps,
    },
  ],
  group: "form-select" as const,
};