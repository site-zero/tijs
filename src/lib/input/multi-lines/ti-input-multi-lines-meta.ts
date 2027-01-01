import type { TiComInfo } from "../../../_type/core-types";
import type { InputMultiLinesProps } from "./ti-input-multi-lines-types";
import { TiComRace } from "../../../_type/core-types";
import type { App } from "vue";
import type { ComGroup } from "../../../core/load-mode";

export const COM_TYPE = "TiInputMultiLines";
export const en_us = {
  "com-name": "TiInputMultiLines",
  "as-empty": "No Data",
};
export const zh_cn = {
  "com-name": "多行输入框",
  "as-empty": "无数据",
};

/** TiInputMultiLines 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiInputMultiLinesMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-input-multi-lines",
  race: TiComRace.INPUT,
  name: COM_TYPE,
  text: "i18n:ti-input-multi-lines-com-name",
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    minWidth: "200px",
    width: "90%",
  },
  defaultProps: "",
  exampleProps: [
    {
      name: "simple",
      text: "i18n:simple",
      comConf: {
        value: "Rose,Tulip,Sunflower",
        emptyAsNull: false,
        autoFilterNilItem: true,
      } as InputMultiLinesProps,
    },
  ],
  group: "form-core" as const,
};