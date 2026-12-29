# TiJS 文档

> **按任务找入口**：不知道 Prop 名、只知道想做什么（如「下拉选项随父字段联动」「改了父字段清空子字段」）？
> 先看 [任务索引 TASK-INDEX](reference/TASK-INDEX.md)：按场景域给出首选组件 / hook、最小示例、机制页与避坑。

TiJS（`@site0/tijs`）是一套 **Vue 3 + TypeScript 的 Web UI 组件库与工具核心库**：

- `core` 以通用工具命名空间为主（部分模块与 Vue 响应式、DOM 或组件注册有耦合）；
- `lib` 提供统一注册、可全局安装也可本地引入的组件、可复用特性钩子、标准字段与标准列定义。

## 按你的任务进入

| 你想完成的事 | 首选入口 |
| --- | --- |
| 第一次接入，跑通最小 `<TiLabel>` 或标准字段 `TiForm` | [快速上手](reference/00.start-here/01-getting-started.md) |
| 理解注册表、`tiGetComponent` 回退现状与 `ComRef` | [组件模型](reference/10.concepts/01-component-model.md) |
| 查共享 Props、事件适配、i18n、样式或字典机制 | [核心概念机制](reference/10.concepts/README.md) |
| 查某个 `core` 工具命名空间或函数 | [`20.core-utils/` 工具手册](reference/20.core-utils/README.md) |
| 查某个组件的 Props、事件与示例 | [`30.components/` 组件手册](reference/30.components/README.md) |
| 查 composable hook（选项、值管道、字段、校验等） | [`40.features/` 特性手册](reference/40.features/README.md) |
| 在本仓库新增组件、跑测试、构建发布、同步文档 | [`101.dev/` 开发规范](reference/101.dev/README.md) |

本站点由 `www-gen-site` 从 `doc/` 目录生成（配置见 `doc/www-gen-site.json5`）。仓库中的 `doc/skill/` 保存面向 Agent 的写作与开发流程，`doc/note/` 用于非正式过程笔记，两者均不发布到本站点。AI Agent 建议从仓库根目录的 `AGENTS.md` 开始阅读。

三份总入口按检索方式分工：[任务索引 TASK-INDEX](reference/TASK-INDEX.md)（想做什么 → 看哪几篇）、[总索引 INDEX](reference/INDEX.md)（已知组件 / 关键词 → 直达篇目）、[源码对照 SOURCEMAP](reference/SOURCEMAP.md)（源码文件 → 对应文档）。
