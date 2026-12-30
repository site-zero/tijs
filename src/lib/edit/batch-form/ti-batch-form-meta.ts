import type { BatchFormProps } from "./ti-batch-form-types";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import type { App } from "vue";
import type { ComGroup } from "../../../core/load-mode";

export const COM_TYPE = "TiBatchForm";
export const en_us = {
  "com-name": "Batch Form",
};
export const zh_cn = {
  "com-name": "批量表单",
};

/** TiBatchForm 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiBatchFormMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "zmdi-assignment-check",
  race: TiComRace.EDIT,
  name: COM_TYPE,
  text: "i18n:ti-batch-form-com-name",
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  exampleModel: {
    change: {
      key: "data",
      val: "=..",
      mode: "assign",
    },
  },
  defaultProps: "simple",
  exampleProps: [
    {
      name: "simple",
      text: "i18n:simple",
      comConf: {
        data: { age: 23, name: "xiaobai" },
        style: { width: "300px" },
        layoutHint: 1,
        changeMode: "all",
        maxFieldNameWidth: "120px",
        fields: [
          "#INPUT=name/Name is for very long text",
          "#INPUT-INT=age/Age",
          "#TOGGLE=is_admin/Is Admin",
        ],
      } as BatchFormProps,
    },
  ],
  group: "form-advanced" as const,
};