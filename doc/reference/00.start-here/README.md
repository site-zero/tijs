---
title: 入门
keywords: [入门, 快速开始, getting started, 安装, 第一个组件, TiJS, 新手指南]
status: draft
---

# 入门

TiJS（`@site0/tijs`）是 site-zero 体系下的 Vue 3 前端基础库，由两层组成：

- **core 工具层**：以字符串、国际化、日期时间、字典、网络、数值等通用工具命名空间为主，但部分模块直接依赖 Vue 响应式 API、DOM 或组件注册逻辑，不能整体当作脱离 Vue 的纯 TypeScript 包使用。
- **lib 组件层**：六类业务组件与 composable 特性层、标准字段/列机制。参考手册收录 **72 篇常规组件文档**；运行时全局注册表当前有 **76 个键**（还含 3 个标记待删除组件与 1 个 `BatchFormName` 内部子控件），`installTiComponents(app)` 会遍历这 76 项调用各自 `install`。

## 按你的第一个目标选择路径

- **只想先看到一个组件工作**：用最小 `TiLabel` 链——样式入口 + `installTiCoreI18n` + `installTiComponents` + `updateInstalledComponentsLangs`。**不需要** `init_ti_std_fields` / `init_ti_std_columns`。
- **第一屏就要标准字段表单**：在上面最小链基础上增加一次 `init_ti_std_fields()`，再用标准字段键或元组写 `fields`；标准列键引用同理需要 `init_ti_std_columns()`。

## 本分区阅读顺序

1. [快速上手](01-getting-started.md) —— 先讲清包来源（本地已修复 tarball、工作区 link 与公共 registry 旧版本的区别），再跑最小 `TiLabel`、按需扩展标准字段表单，最后给出 `ComRef` 正确结构与 `ti-demo` 入口。
2. 跑通后按疑问进入 [核心概念机制](../10.concepts/README.md)：组件模型与注册表、共享 Props、事件、i18n、样式、字典各自成篇，机制只在那里展开。

如果已经带着具体任务来（比如「下拉选项随父字段联动」「改了父字段清空子字段」），不必按顺序读，直接查 [按任务找入口（TASK-INDEX）](../TASK-INDEX.md)。

## 之后去哪里

| 你想做的事 | 去哪里 |
| --- | --- |
| 不知道 Prop 名，只知道想做什么（级联、联动、校验…） | [按任务找入口（TASK-INDEX）](../TASK-INDEX.md) |
| 理解 `comType/comConf`、全局标签、注册表键与 `tiGetComponent` | [概念篇 · 组件模型](../10.concepts/01-component-model.md) |
| 查某个工具命名空间的 API（`Str`、`I18n`、`DateTime`、`Dicts`…） | [`20.core-utils/`](../20.core-utils/README.md) |
| 查某个组件的 Props、事件与示例 | [`30.components/`](../30.components/README.md) |
| 复用只读、选项、校验等 composable 钩子 | [`40.features/`](../40.features/README.md) |
| 在本仓库内新增组件、跑测试、构建发布 | [开发规范](../101.dev/README.md) |

## 延伸阅读

- **源码入口**：`src/index.ts`（包根源码聚合出口）；`src/core/ti-coms.ts`（组件注册表与核心 i18n 安装函数）
- **相关文档**：仓库根 [`README.md`](../../../README.md)（项目定位与最小入口）；[快速上手](01-getting-started.md)
