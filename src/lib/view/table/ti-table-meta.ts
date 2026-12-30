import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from "../../lib-com-types";
import { d10k, d1k, d300, editable, simple } from "./example";
import i18n from "./i18n";
import type { ComGroup } from "../../../core/load-mode";

export const COM_TYPE = COM_TYPES.Table;

/** TiTable 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiTableMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "fas-table-cells",
  race: TiComRace.VIEW,
  name: COM_TYPE,
  text: "i18n:ti-table-com-name",
  i18n,
  defaultProps: "simple",
  exampleProps: [simple, d300, d1k, d10k, editable],
  exampleModel: {
    "row-change": {
      scope: "data.${rowIndex}",
      key: "...",
      val: "=changed",
    },
    "select": [
      {
        key: "currentId",
        val: "=currentId",
      },
      {
        key: "checkedIds",
        val: "=checkedIds",
      },
    ],
  },
  group: "data-table" as const,
};