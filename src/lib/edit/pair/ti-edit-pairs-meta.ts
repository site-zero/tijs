import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import type { App } from "vue";
import { EditPairsProps } from "./edit-pairs-types";
import type { ComGroup } from "../../../core/load-mode";

export const COM_TYPE = "TiEditPairs";
export const en_us = {
  "com-name": "EditPairs",
  "example-groups": "Groups",
  "example-tabs": "Tabs",
};
export const zh_cn = {
  "com-name": "名值对编辑",
  "example-groups": "分组",
  "example-tabs": "标签",
};

/** TiEditPairs 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiEditPairsMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-edit-pairs",
  race: TiComRace.EDIT,
  name: COM_TYPE,
  text: "i18n:ti-edit-pairs-com-name",
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {},
  defaultProps: "simple",
  exampleProps: [
    {
      name: "simple",
      text: "i18n:simple",
      comConf: {
        value: {
          name: "xiaobai",
          age: 12,
          website: "www.site0.xyz",
          actived: true,
        },
      } as EditPairsProps,
    },
    {
      name: "groups",
      text: "i18n:ti-edit-pairs-example-groups",
      comConf: {
        formMode: "form",
        groups: [
          { text: "General", value: "g", fields: ["general.*"] },
          { text: "Address", value: "a", fields: ["address.*"] },
          { text: "Other", value: "o", fields: ["*"] },
        ],
        value: {
          general: {
            name: "xiaobai",
            title: "XiaoBai",
            age: 12,
            website: "www.site0.xyz",
            actived: true,
          },
          address: {
            city: "Beijing",
            street: "My Home Is Here",
            postcode: "10086",
            email: "zozoh@site0.xyz",
            mobile: "13910110054",
            phone: "88765543",
          },
          note: "xxx",
          comment: "hello world",
        },
      } as EditPairsProps,
    },
    {
      name: "tabs",
      text: "i18n:ti-edit-pairs-example-tabs",
      comConf: {
        formMode: "tabs",
        groups: [
          { text: "General", value: "g", fields: ["general.*"] },
          { text: "Address", value: "a", fields: ["address.*"] },
          { text: "Other", value: "o", fields: ["*"] },
        ],
        value: {
          general: {
            name: "xiaobai",
            title: "XiaoBai",
            age: 12,
            website: "www.site0.xyz",
            actived: true,
          },
          address: {
            city: "Beijing",
            street: "My Home Is Here",
            postcode: "10086",
            email: "zozoh@site0.xyz",
            mobile: "13910110054",
            phone: "88765543",
          },
          note: "xxx",
          comment: "hello world",
        },
      } as EditPairsProps,
    },
  ],
  group: "form-advanced" as const,
};
