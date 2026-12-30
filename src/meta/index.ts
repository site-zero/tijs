/**
 * TiJS 组件轻量元数据（metadata）入口（零 .vue 实现引用）。
 *
 * 供交互式 JSON 装配编辑器、组件物料面板、分组/模式配置面板在不下载组件运行时的前提下，
 * 获取组件图标、标题、i18n 文案、默认配置示例（exampleProps）与所属分组（group）。
 */
import { COM_TYPE_METAS } from "../core/com-metas";
import {
  COM_GROUPS,
  COM_GROUP_MEMBERS,
  COM_GROUP_OF_COM_TYPE,
  ComGroup,
  ComMode,
  mode_map,
} from "../core/load-mode";

export { COM_GROUPS, COM_GROUP_MEMBERS, COM_GROUP_OF_COM_TYPE, mode_map, COM_TYPE_METAS };
export type { ComGroup, ComMode };

export type TiComMeta = typeof COM_TYPE_METAS[string];

/** 按 comType 字符串查询轻量元数据（兼容 PascalCase / kebab-case） */
export function tiGetComMeta(comType: string): TiComMeta | undefined {
  const direct = COM_TYPE_METAS[comType];
  if (direct) return direct;
  const foundKey = Object.keys(COM_TYPE_METAS).find(
    (k) => k.toLowerCase() === comType.toLowerCase() || k.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase() === comType.toLowerCase(),
  );
  return foundKey ? COM_TYPE_METAS[foundKey] : undefined;
}
