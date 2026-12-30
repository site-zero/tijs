/** 按分组动态加载聚合模块（Rollup 据此生成独立分组 chunk；同组模块只打包一次） */
import type { Component } from "vue";
import type { ComGroup } from "../core/load-mode";

export type TiGroupComponents = Record<string, Component>;

export const GROUP_LOADERS: Record<ComGroup, () => Promise<TiGroupComponents>> = {
  "basic": () => import("./groups/basic").then((m) => m.components),
  "layout": () => import("./groups/layout").then((m) => m.components),
  "html-content": () => import("./groups/html-content").then((m) => m.components),
  "form-core": () => import("./groups/form-core").then((m) => m.components),
  "form-date": () => import("./groups/form-date").then((m) => m.components),
  "form-select": () => import("./groups/form-select").then((m) => m.components),
  "upload": () => import("./groups/upload").then((m) => m.components),
  "filter": () => import("./groups/filter").then((m) => m.components),
  "data-table": () => import("./groups/data-table").then((m) => m.components),
  "schedule": () => import("./groups/schedule").then((m) => m.components),
  "form-advanced": () => import("./groups/form-advanced").then((m) => m.components),
  "rich-edit": () => import("./groups/rich-edit").then((m) => m.components),
  "code-edit": () => import("./groups/code-edit").then((m) => m.components),
  "map": () => import("./groups/map").then((m) => m.components),
};
