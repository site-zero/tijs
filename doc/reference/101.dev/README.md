---
title: 开发者参考手册
keywords: [开发规范, 源码布局, 新增组件, 测试, 构建发布, 文档同步, 弃用组件]
status: draft
---

# 开发者参考手册

本分区面向在 `@site0/tijs` 仓库内提交代码的开发者。参考手册其余分区回答「组件怎么用、机制为什么这样」，本分区回答仓库内的工程任务：**源码怎么布局、新增组件按哪套现行流程、测试怎么写与跑、构建发布跑哪些命令、文档与版本如何同步**。

## 按工程任务进入

如果你是第一次在本仓库动手，先按任务找到对应篇，不必顺读全部源码目录：

| 你的任务 | 首选篇目 | 一句话先记住的约束 |
| --- | --- | --- |
| 找某个模块或组件目录位置 | [仓库源码布局](01-source-layout.md) | `src/core` 并非完全无 Vue 依赖；组件注册表在 `src/core/ti-coms.ts` |
| 新增一个仓库组件 | [新增一个组件](02-add-component.md) | 用 `init-vue` 起步 + 本地 `COM_TYPE` 字符串 + 类 `all-*.ts` 登记；新组件不改 `COM_TYPES`；生成骨架必须修正 `install` 第二参数 |
| 写或跑 Vitest 单测 | [Vitest 测试约定](03-testing.md) | 测试覆盖六个领域目录（含组件层）；`npm test` 是 watch，非 watch 用 `vitest run`；先 build 再跑 Vitest |
| 构建、检查包内容或准备发布 | [构建与发布](04-build-and-release.md) | `npm run build` 产出 `dist/`、`types/` 与 `dist/sass/`；pack/publish 前必须先 build 并跑 `npm run test:package` |
| 补组件文档或处理弃用组件 | [文档与弃用规则](05-doc-and-deprecation.md) | 源码为准、机械/能力型 Props 分开、Props/Events 核对真实消费、索引按需同步与版本规则 |

## 建议阅读顺序

1. [仓库源码布局](01-source-layout.md) —— 目录职责、六个类注册表与单组件文件组成。
2. [新增一个组件](02-add-component.md) —— 从 `init-vue`、本地 `COM_TYPE`、Props/视图/index 骨架到 `all-*.ts` 登记与自检。
3. [测试约定](03-testing.md) —— Vitest 目录、环境、写法与 watch/非 watch 命令。
4. [构建与发布](04-build-and-release.md) —— `npm run build` 四段管线、`exports`/Sass 产物、包检查与发版步骤。
5. [文档与弃用规则](05-doc-and-deprecation.md) —— 文档同步、作者侧 Props/事件/示例核对与 deprecated 规则。

## 延伸阅读

- **源码入口**：`src/index.ts`、`src/lib/index.ts`、`src/lib/lib-com-types.ts`（旧常量表）、`vite.config.ts`、`package.json`
- **相关文档**：[核心概念机制](../10.concepts/README.md)（组件模型、共享 Props、i18n 的设计与行为）、[组件手册](../30.components/README.md)（六类划分与组件索引）、[写作规范](../../skill/write-tijs-doc.skill.md)、[组件开发规范](../../skill/write-tijs-com.skill.md)
