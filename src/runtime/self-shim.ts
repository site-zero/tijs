/**
 * 兜底自引用模块（./runtime 构建）：仅作未命中插件重写的极端场景兜底。
 * 只导出纯类型与纯注册表/核心工具，绝不 re-export 任何组件 .vue 或 *-index.ts。
 */
export * from "../_type";
export * from "../core/registry-store";
export * from "../core/load-mode";
export * from "../core/ti-exports";
