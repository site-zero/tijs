---
title: use-data-logic-type 行逻辑类型
keywords: [hook, useDataLogicType, use-data-logic-type, LogicType, getRowType, Match, 行类型, table, tree-table, list]
status: draft
---

# `use-data-logic-type` 行逻辑类型

## 解决什么问题

表格、列表渲染每一行时，常常要按数据内容给行标一个**语义/状态类型**：比如锁定行用 `disable`、
高危告警行用 `danger`、重点行用 `primary` 等。判定规则可能是简单的字段匹配（`Match` 描述），
也可能整段交给外部函数计算。

`useDataLogicType` 把这段判定收敛成一个函数 `(data) => LogicType | undefined`：输入可以是自定义
函数，也可以是一组 `{ test, type }` 规则数组（`test` 会被编译成 `Match` 匹配器），按顺序命中即返回
对应的 `LogicType`。消费方把它挂在 `getRowType` 上，由视图层用来计算行状态色/行类名（例如
`use-table.ts` 中按返回结果挂行样式类型）。

`LogicType`（定义于 `src/_type/core-types.ts:478-491`）共 **13 个合法值**：

`"info" | "success" | "warn" | "danger" | "track" | "disable" | "text" | "number" | "primary" | "secondary" | "tip" | "star" | "fog"`

注意其中是 **`disable`**（不是 `'disabled'`），且**没有** `'group'`、`'child'`、`'root'` 这几个值。
hook 运行时不会校验 `type` 字符串内容（传错字符串运行时会原样放进返回闭包），但 **strict TS 编译会直接
报类型错误**——下面示例全部使用合法 `LogicType` 值。

## 适用组件

- **`TiTable`** —— `TableProps` 声明 `getRowType?: GetDataLogicTypeOptions`（`src/lib/view/table/ti-table-types.ts:167`），
  `src/lib/view/table/use-table.ts:130` **直接调用** `useDataLogicType` 计算行类型（结果写到行类型/`row.type`
  供样式使用）。组件文档见 [ti-table](../../30.components/view/ti-table.md)。
- **`TiList`** —— `ListProps` 声明 `getRowType`，`src/lib/view/list/use-list.ts:61` **直接调用**
  `useDataLogicType`。组件文档见 [ti-list](../../30.components/view/ti-list.md)（该组件页归 T-TILE 主责）。
- **`TiTreeTable`** —— `TreeTableProps` 经 `Omit<TableProps, 'data'>`（`src/lib/view/tree-table/ti-tree-table-types.ts:4-5`）
  继承了 `getRowType`；`TiTreeTable.vue:104-105` 把 `ListProps`（未 omit `getRowType`）通过
  `<TiTable v-bind="ListProps">` 透传给内部 `TiTable`，最终经 `useTable` **间接生效**。注意
  `src/lib/view/tree-table/use-tree-table.ts:6` 虽然 import 了 `useDataLogicType`（或相关符号），但文件内
  **没有直接调用**它——所以正确说法是「经内部 `TiTable` 间接生效」，不是 `useTreeTable` 调用本 hook
  （该文件里甚至没有 `useTreeTable` 函数）。组件文档见 [ti-tree-table](../../30.components/view/ti-tree-table.md)。

## 输入 Props

本 hook **不接收 Props 对象**，第一个参数就是配置本身 `getLogicType?: GetDataLogicTypeOptions`：

- **`undefined`** —— 未配置。
- **`(data: Vars) => LogicType | undefined`** —— 自定义函数，hook 原样返回。
- **`GetDataLogicTypeMatcher[]`** —— 规则数组，每项 `{ test?: any, type: LogicType }`；`test` 经
  `Match.parse(test, true)` 编译为匹配器（第二个参数 `true` 表示启用匹配语义解析），按数组顺序对数据求值。

## 返回值 API

`GetDataLogicTypeFeature = ReturnType<typeof useDataLogicType>`，返回值三态：

- **`undefined`** —— 未传入任何配置（`!getLogicType` 直接 return）。
- **原函数引用** —— 传入函数形态时 `return getLogicType` 原样返回。
- **`(data: Vars) => LogicType | undefined`** —— 规则数组编译出的匹配函数：逐条规则 `test.test(data)`，
  首个命中返回该规则的 `type`；全部不命中隐式返回 `undefined`。

## 配合使用

- **与 `Match` 体系**：规则里的 `test` 支持 `Match` 描述形式（字段相等、嵌套字段等），见
  [共享 Props](../../10.concepts/02-common-props.md)。
- **与表格/列表视图**：消费方把编译出的函数放进 `computed` 缓存，避免每次渲染行都重新编译 `Match`。

完整可编译示例（规则数组与函数两种形态，全部使用合法 `LogicType`）：

```ts
import { useDataLogicType } from "@site0/tijs";
import type { LogicType, Vars } from "@site0/tijs";

// 1. 规则数组形态：按顺序短路匹配
const judgeByRules = useDataLogicType([
  { test: { status: "locked", level: 1 }, type: "danger" },
  { test: { status: "locked" }, type: "disable" },
  { test: { level: 9 }, type: "warn" },
]);

const r1 = judgeByRules?.({ status: "locked", level: 1 }); // "danger"（首条短路）
const r2 = judgeByRules?.({ status: "locked", level: 2 }); // "disable"
const r3 = judgeByRules?.({ status: "open" }); // undefined

// 2. 函数形态：原样返回自定义函数
const fn = (data: Vars): LogicType | undefined => (data.locked ? "disable" : "primary");
const judgeByFn = useDataLogicType(fn);
const r4 = judgeByFn?.({ locked: true }); // "disable"

if (r1 !== "danger" || r2 !== "disable" || r3 !== undefined || r4 !== "disable") {
  throw new Error("useDataLogicType example assertion failed");
}
if (judgeByFn !== fn) {
  throw new Error("function form must return the same function reference");
}
```

## 注意事项

- **规则按顺序短路**：数组前面的规则命中后不再检查后面的，配置时注意把更具体的规则放前面。
- **全部不命中返回 `undefined`**：运行时不报错，调用方需自行兜底（如表格按无额外类型类名处理）。
- **类型靠 TS 把关**：运行时 `useDataLogicType` 不校验 `type` 是否是 13 个合法 `LogicType` 之一，
  不要依赖运行时兜底拦截拼写错误。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-data-logic-type.ts` —— 本 hook 实现。
  - `src/lib/view/table/use-table.ts`、`src/lib/view/list/use-list.ts` —— 直接调用方。
- **相关文档**
  - 匹配描述 `Match` 与规则写法：[共享 Props](../../10.concepts/02-common-props.md)。
  - 消费方组件：[ti-table](../../30.components/view/ti-table.md)、[ti-list](../../30.components/view/ti-list.md)、[ti-tree-table](../../30.components/view/ti-tree-table.md)。
