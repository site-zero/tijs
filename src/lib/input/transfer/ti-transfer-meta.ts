import type { App } from "vue";
import { COM_TYPES } from '../../lib-com-types';
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import example from './example';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'Transfer',
  'filter-tip': 'Filter Option Items',
  'move-up': 'Move Up',
  'move-down': 'Move Down',
  'sel-list': 'Selected Items',
  'can-none': 'No Option Items',
  'example-icon-tip': 'with Icon',
};
export const zh_cn = {
  'com-name': '穿梭框',
  'filter-tip': '过滤备选项目',
  'move-up': '上移',
  'move-down': '下移',
  'sel-list': '已选值',
  'can-none': '已经没有备选值',
  'example-icon-tip': '带图标穿梭框',
};
export const COM_TYPE = COM_TYPES.Transfer;

/** TiTransfer 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiTransferMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: 'fas-right-left',
  race: TiComRace.INPUT,
  name: COM_TYPE,
  text: 'i18n:ti-transfer-com-name',
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    width: '100%',
    height: '100%',
    maxWidth: '1200px',
    padding: '1em',
  },
  defaultProps: 'simple',
  exampleProps: [example.simple, example.icon_tip],
  group: "form-select" as const,
};