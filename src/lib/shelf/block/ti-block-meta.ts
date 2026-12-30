import type { App } from "vue";
import { COM_TYPES } from '../../lib-com-types';
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'Block',
};
export const zh_cn = {
  'com-name': '布局块',
};
export const COM_TYPE = COM_TYPES.Block;

/** TiBlock 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiBlockMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: 'zmdi-border-outer',
  race: TiComRace.SHELF,
  name: COM_TYPE,
  text: 'i18n:ti-block-com-name',
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  asInner: true,
  defaultProps: 'simple',
  exampleProps: [
    {
      name: 'simple',
      text: 'i18n:simple',
      comConf: {
        className: 'fit-parent',
        title: 'MyBlock',
        name: 'mine',
        comType: 'TiRoadblock',
        comConf: {
          className: 'is-warn-r',
          icon: 'fas-person-digging',
          text: 'Construction ahead please detour',
          opacity: 0.4,
        },
      },
    },
  ],
  group: "layout" as const,
};