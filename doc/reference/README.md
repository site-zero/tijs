---
title: TiJS 参考手册
keywords: [参考手册, reference, 文档索引, 组件, 工具, 概念, feature, 分区导航]
status: draft
---

# TiJS 参考手册

> 面向二次开发者与 AI Agent 的 TiJS 机制、工具、组件与 feature 手册。
> 写作规范见 `doc/skill/write-tijs-doc.skill.md`。

**不知道查哪篇、只知道想做什么？** 先看 [按任务找入口（TASK-INDEX）](TASK-INDEX.md)：
按场景域整理高频任务，每条给出首选入口、最小示例、机制页与备选 / 避坑。

三份总入口分工：

- [TASK-INDEX.md](TASK-INDEX.md)：人工策划的任务导航——「想做什么」→ 首选入口 / 示例 / 机制 / 避坑；
- [INDEX.md](INDEX.md)：全量篇目清单——已知组件 / API 名时按关键词直达；
- [SOURCEMAP.md](SOURCEMAP.md)：源码 ↔ 文档反查——从源码文件找对应篇目。

## 分区导航

| 分区 | 内容 | 目录 |
| --- | --- | --- |
| 入门 | 安装与包来源选择、`TiLabel` 最小闭环、标准字段/列按需扩展 | [`00.start-here/`](00.start-here/README.md) |
| 概念机制 | 全库共同地基（注册表、共享 Props、事件、i18n、样式、字典） | [`10.concepts/`](10.concepts/README.md) |
| core 工具 | `src/core/` 各命名空间 API | [`20.core-utils/`](20.core-utils/README.md) |
| 组件 | 72 篇常规组件参考文档（另有 3 个弃用组件不建使用页，清单口径见组件模型） | [`30.components/`](30.components/README.md) |
| feature hook | `src/lib/_features/` 可复用特性与字段/选项等专题教程 | [`40.features/`](40.features/README.md) |
| 开发规范 | 源码布局、新增组件、测试与构建发布、文档同步 | [`101.dev/`](101.dev/README.md) |

## 阅读建议

- **只知道想做什么**：先看 [TASK-INDEX](TASK-INDEX.md)，按任务找到首选篇目；不要从头翻 INDEX。
- **第一次接触**：先读 [快速上手](00.start-here/01-getting-started.md)，用最小闭环跑通 `TiLabel`，再按任务补标准字段/列初始化；概念篇按需选读。
- **查某个组件**：先到 [组件手册](30.components/README.md) 按类检索，再读对应组件篇。
- **查工具或 hook**：分别到 [`20.core-utils/`](20.core-utils/README.md) 与 [`40.features/`](40.features/README.md) 按主题分组查找。
- **实现新组件前**：读概念篇的共享 Props、事件绑定、i18n 与字典模型，再读 [`101.dev/`](101.dev/README.md) 的开发规范与组件范本。

## 篇目覆盖

- 任务导航：`TASK-INDEX.md`（人工策划的任务入口，不计入分区篇目）。
- 入门篇：`00.start-here/` 2 篇（README + 快速上手）。
- 概念机制篇：`10.concepts/` 7 篇（README + 六篇机制）。
- 工具篇：`20.core-utils/` 按命名空间组织（另含分区 README）。
- 组件篇：`30.components/` 72 篇常规组件文档；`TiFilter`、`TiComboFilter`、`TiFilterBar` 只在索引标注弃用、不建使用教程。
- Feature 篇：`40.features/` 按 value / options / shared / interaction / field / range / validate 分组，另含概述与专题教程。
- 开发规范篇：`101.dev/` 6 篇（README + 五篇工程流程）。

> 「已建齐」只表示篇目覆盖完整，不等同于逐篇源码复核完成；各篇 front-matter 的
> `status: draft | done | deprecated` 才表示具体核对状态。

## 延伸阅读

- **源码入口**：`src/index.ts`（源码聚合出口）、`src/core/ti-coms.ts`（组件注册表）
- **相关文档**：[入门分区](00.start-here/README.md)、[核心概念机制](10.concepts/README.md)、[开发规范](101.dev/README.md)
