import type { EditRecordsProps } from "./edit-records-types";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import type { App } from "vue";
import type { ComGroup } from "../../../core/load-mode";

export const COM_TYPE = "TiEditRecords";
export const en_us = {
  "com-name": "Edit Records",
  "json-title": "JSON Data",
  "edit-title": "Edit Record",
  "example-form": "Row Edit Form",
};
export const zh_cn = {
  "com-name": "记录对象编辑",
  "json-title": "JSON 内容",
  "edit-title": "编辑记录",
  "example-form": "行编辑表单",
};

/** TiEditRecords 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiEditRecordsMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-edit-records",
  race: TiComRace.EDIT,
  name: COM_TYPE,
  text: "i18n:ti-edit-records-com-name",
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
        table: {
          className: "fit-parent",
          mainScrollMode: "cover",
        },
        newItem: {
          value: "->item-${N}",
          text: "->New Item ${N}",
        },
      } as EditRecordsProps,
    },
    {
      name: "form",
      text: "i18n:ti-edit-records-example-form",
      comConf: {
        table: {
          className: "fit-parent",
          mainScrollMode: "cover",
          columns: [
            { name: "value", title: "Key", activatedComType: "TiInput" },
            { name: "text", title: "Name", activatedComType: "TiInput" },
            { name: "tip", title: "Role", activatedComType: "TiInput" },
            {
              name: "age",
              title: "Age",
              type: "Integer",
              activatedComType: "TiInput",
              candidate: true,
            },
          ],
        },
        value: [
          { value: "alice", text: "Alice", tip: "Admin", age: 28 },
          { value: "bob", text: "Bob", tip: "Guest", age: 35 },
        ],
        form: {
          fields: [
            { name: "text", title: "Name", comType: "TiInput" },
            { name: "age", title: "Age", type: "Integer", comType: "TiInput" },
            {
              name: "tip",
              title: "Role",
              comType: "TiDroplist",
              comConf: {
                options: [
                  { value: "Admin", text: "Admin" },
                  { value: "Guest", text: "Guest" },
                ],
              },
            },
          ],
        },
      } as EditRecordsProps,
    },
  ],
  group: "form-advanced" as const,
};