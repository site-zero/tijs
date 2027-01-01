import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from "../../lib-com-types";
import example from "./example";
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  "com-name": "Multi-Droplist",
  "keyword-placeholder": "Keywords",
  "example-with-icon": "With Icons",
  "example-with-tip": "With Notes",
  "example-multi-with-icon": "Multi&Icons",
  "example-multi-with-tip": "Multi&Notes",
};
export const zh_cn = {
  "com-name": "多选下拉框",
  "keyword-placeholder": "输入关键字过滤选项",
  "example-with-icon": "选项带图标",
  "example-with-tip": "选项带备注",
  "example-multi-with-icon": "多选带图标",
  "example-multi-with-tip": "多选带备注",
};
export const COM_TYPE = COM_TYPES.MultiDroplist;

/** TiMultiDroplist 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiMultiDroplistMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-multi-droplist",
  race: TiComRace.INPUT,
  name: COM_TYPE,
  text: "i18n:ti-multi-droplist-com-name",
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
    example.simple,
    example.withIcon,
    example.withTip,
    // example.multiWithIcon,
    // example.multiWithTip,
  ],
  group: "form-select" as const,
};