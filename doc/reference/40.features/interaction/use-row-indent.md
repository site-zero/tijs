---
title: use-row-indent 行缩进与展开图标
keywords: [hook, useRowIndent, use-row-indent, RowIndentProps, rowIndents, rowStauts, rowIndicators, getRowIcon, 缩进, 展开折叠]
status: draft
---

# `use-row-indent` 行缩进与展开图标

## 解决什么问题

`useRowIndent` 把树型列表的缩进深度、行展开/收起状态、展开指示字符和行图标四件事聚合成每行的视图描述 `getRowIndentation(id, rawData, rowIcon)`（`src/lib/_features/use-row-indent.ts:25-91`），让 `TiList` 等列表组件不必在每行模板里分别查多个 Map。

> **关键限制（先读 `T04-F23` 与实测源码真相）**：
> 1. **只有传了 `rowStauts`（注意属性名源码拼写就是 `rowStauts`，末尾是 `s` 不是 `e`）才会返回缩进与状态**：`if (props.rowStauts)` 分支才查 `rowIndents`、算 `indicator`、调图标逻辑；未传 `rowStauts` 时恒返回 `{ id, indent: 0, rowIcon }`（`:80-83`）——**忽略 `rowIndents` 与 `props.getRowIcon`**。
> 2. **普通函数形式的 `getRowIcon` 在当前实现里不会被调用**：第 42 行先判 `isIconInput(props.getRowIcon)`，而 `isIconInput`（`core-types.ts:171-182`）按「`_.isObject(v)` 且自有可枚举键都落在白名单键内」判断——普通函数的 `_.keys(fn)` 为空数组（空集是任意白名单子集），所以**普通函数被误判为常量图标输入**而进入 `:42-45` 常量分支（返回 `rowIcon ?? props.getRowIcon`，行无图标时把函数对象本身当图标返回）。同理 `[]` 空数组也会被判为 `true`。带非白名单自有键的函数（例如 Vitest 的 `vi.fn()` 带 `mock` 属性）才不会进首分支、从而落到 `:51` 的 `_.isFunction` 分支。这是已核实的源码现状，不要在文档里承诺「传普通箭头函数 `getRowIcon` 会按行被调用」。
> 3. **第 3 参行自带 `rowIcon` 优先于常量配置**：常量分支返回 `rowIcon ?? (props.getRowIcon as IconInput)`（`:43-45`）——第 3 参行图标非空时盖住 `props.getRowIcon` 常量。

## 适用组件

`RowIndentProps`（`src/_type/lib-type-row-indent.ts`，字段含 `rowIndents`、`rowStauts`、`rowIndicators`、`getRowIcon`）在各组件公开程度不同：

- **`TiList`（唯一公开完整支持且唯一直调 `useRowIndent` 的组件）**：`TiList.vue:56` 直接调用 `useRowIndent`，`ListProps` 完整继承 `RowIndentProps`（`lib-type-row-indent.ts` 的注释虽提 List/Table，但实际接线以源码为准）。在 `TiList` 上公开传 `rowIndents`/`rowStauts`/`rowIndicators`/`getRowIcon` 有效（`getRowIcon` 传函数仍受上述 `isIconInput` 现状限制）。
- **`TiTree`（部分字段间接生效）**：`TiTree.vue` 内部经由下层 `TiList` 显示行，但 `TreeProps` 只从 `RowIndentProps` Pick 了部分字段（如 `rowIndicators`/`getRowIcon` 子集，以 `ti-tree-types.ts` 声明为准），并未公开完整继承 `RowIndentProps`。在 `TiTree` 上写 `rowIndents` 不会自动生效（缩进主要由 `TiTree` 的树深度与 `useTreeData` 提供）。
- **`TiTreeTable`（不是消费方，`row-indents` 链断在 `TiTable`）**：`TiTreeTable.vue:107-108` 附近把行相关配置往 `TiTable` 透传，但 `TableProps`（`ti-table-types.ts:192-200` 区间）**没有包含 `RowIndentProps`**，全库 `useRowIndent` 只在 `TiList.vue:56` 被调用——`TiTreeTable`/`TiTable` 并不调用 `useRowIndent`，`row-indents` 透传链断在 `TiTable`。旧文档把 `TiTreeTable` 列为 `useRowIndent` 消费方是错误的（`T04-F06`，总报告 3.2 由 P1 降为 P2，但事实必须写准）。

## 输入 Props

`useRowIndent(props: RowIndentProps)`（`RowIndentProps` 在 `src/_type/lib-type-row-indent.ts`，hook 源码 `src/lib/_features/use-row-indent.ts:25-91`）：

- `rowIndents?: Map<TableRowID, number>`：行 ID 到缩进级数的映射（`0` 表示不缩进）；仅在 `rowStauts` 存在时读取（`:65`），缺省某行时取 `0`。
- `rowStauts?: Map<TableRowID, 'open' | 'closed'>`（注意拼写）：行 ID 到展开状态的映射（`RowIndentStatus = 'open' | 'closed'`）；某行未在 Map 中时 `row_st` 为 `undefined`（`:64`），此时 `indicator` 也为 `undefined`（`__get_indicator` 对 nil 直接返回，`:30-32`）。注释里说「默认 'closed'」只是注释，代码里并未把 `undefined` 填成 `'closed'`。
- `rowIndicators?: Record<'open' | 'closed', string>`：状态到指示符字符串的映射（如 `{ open: '▾', closed: '▸' }`）；不传则 `indicator` 恒为 `undefined`（`:36-38`）。只有 `row_st` 非空才查表（`:28-35`）。
- `getRowIcon?: IconInput | SelectValueArm<IconInput, any> | RowIconGetter`：行图标配置，4 种分支按源码顺序（`:42-55`）：
  1. `isIconInput(props.getRowIcon)` 为真（含字符串/图标对象常量、普通函数、空数组）：走常量分支 `({ rowIcon }) => rowIcon ?? props.getRowIcon`；
  2. `_.isArray(...) && !_.isEmpty(...)` 非空数组：走 `Util.buildSelectArms` 分支（`:46-50`），把 `[iconValue, match]` 形式的选择臂作用在载荷 `{ rowId, rowStatus, rawData, rowIndent, rowIcon }` 上，匹配结果为空时回退 `payload.rowIcon`；
  3. `_.isFunction(...)`：直接把函数作为 `RowIconGetter` 使用（仅当该函数带非白名单自有可枚举键时才到达此分支，如带 `mock` 属性的 mock 函数）；
  4. 其他（含未传 `getRowIcon`）：`({ rowIcon }) => rowIcon`（原样透传第 3 参行图标）。

## 返回值 API

返回 `{ getRowIndentation }`（`src/lib/_features/use-row-indent.ts:88-90`）：

- `getRowIndentation(id: TableRowID, rawData: Vars, rowIcon?: IconInput): RowIndentation`（`:58-84`）返回 `RowIndentation`（类型在 `:13-19`）：
  - 传了 `rowStauts` 时：`{ id, indent, rowStatus: row_st, indicator, rowIcon }`，其中 `rowStatus`/`indicator` 在 Map 未记录该行时为 `undefined`；
  - 未传 `rowStauts` 时：`{ id, indent: 0, rowIcon }`（对象里没有 `rowStatus`/`indicator` 键或值为 undefined，按字面量 `:82` 只含 `id, indent, rowIcon` 三个键）。

## 配合使用

下面示例同时传了 `rowStauts` 和 `rowIndents`，`getRowIcon` 用常量 `'fas-folder'`，而第 3 参传入行自带图标 `'fas-star'`——按 `rowIcon ?? 常量` 规则第 3 参优先，返回 `{ id: 'n1', indent: 2, rowStatus: 'open', indicator: '▾', rowIcon: 'fas-star' }`：

```ts
import { useRowIndent, type RowIndentProps } from '@site0/tijs';

export function demoRowIndent() {
  const props: RowIndentProps = {
    rowIndents: new Map([['n1', 2]]),
    rowStauts: new Map([['n1', 'open']]), // 注意拼写是 rowStauts
    rowIndicators: { open: '▾', closed: '▸' },
    getRowIcon: 'fas-folder',             // 常量图标：行自带的 rowIcon（第 3 参）优先于它
  };
  const indent = useRowIndent(props);
  const rawRow = { icon: 'fas-star', title: '节点' };
  return indent.getRowIndentation('n1', rawRow, rawRow.icon);
}
```

在 `TiList` 中若由组件内部管理 `rowStauts`/`rowIndents` 响应式 Map，使用方可通过公开 props 传入对应 Map 引用；业务自定义渲染行缩进时，直接用 `getRowIndentation(rowId, rawRow, rawRow.icon)` 的返回值绑定缩进样式（例如 `padding-left` 按 `indent` 计算）与指示字符。

## 注意事项

- 属性名务必写 `rowStauts`（源码 `lib-type-row-indent.ts` 与 `use-row-indent.ts:63` 均为此拼写）；写成 `rowStatus` TypeScript 会报未知属性，运行时则走无 `rowStauts` 的默认分支导致缩进恒为 0。
- `rowIndicators` 的值类型是 `string`（字符/文本符号，如 `'▾'`），不是组件配置对象；示例中未提供 HTML 标签字符串，与类型定义一致。
- 如果确实需要「按行动态计算图标」的函数逻辑，在当前源码下直接传普通函数会被 `isIconInput` 拦截（见首段警告），需先评估该已知限制；不要在未改源码的情况下依赖普通函数 `getRowIcon` 被调用。
- `rowIndents` 和 `rowStauts` 由调用方负责同步更新；hook 不维护 Map 的内容，只持有对 `props` 对象属性的引用查找（每次调用时读 `props.rowStauts.get(id)`）。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-row-indent.ts`
  - `src/_type/lib-type-row-indent.ts`
  - `src/lib/view/list/TiList.vue`
  - `src/lib/view/tree/TiTree.vue`
  - `src/lib/view/tree-table/TiTreeTable.vue`
- **相关文档**
  - [共享 Props](../../10.concepts/02-common-props.md)
  - [use-tree-data 树型数据组织](use-tree-data.md)
  - [TiList 列表](../../30.components/view/ti-list.md)
  - [TiTree 树](../../30.components/view/ti-tree.md)
  - [TiTreeTable 树状表格](../../30.components/view/ti-tree-table.md)
