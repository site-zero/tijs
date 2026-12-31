---
title: use-selectable 列表选区
keywords: [hook, useSelectable, use-selectable, 选择, 选区, currentId, checkedIds, 多选, 单选, checkAll, toggleId, selectRange]
status: draft
---

# `use-selectable` 列表选区

## 解决什么问题

`useSelectable` 为列表、表格、卡片墙、开关组提供统一的选区模型：以响应式 `SelectableState`（`checkedIds` Map、`currentId`、`lastSelectId`、`lastSelectIndex` 等）记录选中项，支持单选/多选、Ctrl/Shift 组合键、范围选择、最大最小勾选数约束，以及通过 `doAndEmit` 把变更包装成 `select` 事件载荷（`src/lib/_features/use-selectable.ts:7-821`）。

> **关键限制（先读 `H14` / `T04-F03`、`T04-F18`、`T04-F02`）**：
> 1. **`getItem` 必须返回真实非负 `index` 和 `rawData`**：返回 `{ rawData, id, index }`，其中 `index` 是该项在数据数组中的**真实非负下标**（找不到时返回 `undefined`，不要返回 `index: -1`——负下标会被 `canSelectItem`/`canCheckItem` 方法里的 `item.index < 0` 守卫拒绝，使后续范围选择/选中行为失效）。旧文档示例写成 `listData.value[/* 下标 */]` 是**语法错误（SyntaxError）**，且 `index: -1` 不可用（`V1.md` 85-86 / 总报告 101）。正确写法如示例 B19 的 `const index = list.findIndex(...)`（找不到 `return undefined`）。
> 2. **`clampSelect` 不是每次写操作后都自动执行，也没有在返回 API 里导出**：返回对象（`:791-821` 共 21 个键）里没有 `clampSelect`。内部调用它的入口是 `checkAll`、`selectNone`、`selectId`、`toggleId` 和 `select` 的 shift 分支等（见 `:591-669`）；`updateSelection`、`resetSelection` 以及 multi 模式直接调用 `selectRange` **不会自动调 `clampSelect`**（`clampSelect` 定义在 `:513-589`）。而且 `clampSelect` 在 `lastSelectId` 为 nil 时首行早退（`:516`）——例如 `selectNone` 不清 `lastSelectId`（`:604-608`），所以若 `minChecked > 0`，`selectNone` 内部 clamp 可能把勾选再补回来，「全清」不一定得到空选区。

## 适用组件

严格区分「直接调用 hook」「公开 Props 完整支持」「仅部分支持/间接」：

- **`TiList`（公开完整支持）**：`ListProps` 完整继承 `SelectableProps`（`ti-list-types.ts:135`），内部经 `use-list.ts:43` 直接调用 `useSelectable`。
- **`TiTable`（公开完整支持）**：`TableProps` 继承/包含 `Partial<SelectableProps>`（`ti-table-types.ts:196`），内部在 `use-table.ts:116` 直接调用。`TiTreeTable` 经由 `TreeTableProps`（`ti-tree-table-types.ts:7` 继承 `TableProps` 并 Omit `data`）**间接经 `TiTable`** 获得选择链：`TiTreeTable.vue → TiTable → use-table.ts:116`。
  - 注意：`src/lib/view/tree-table/use-tree-table.ts:16-23` 只是 import 了选择相关符号的**空壳（未实际调用 `useSelectable`）**，不是 `useSelectable` 的消费方（旧文档把 `use-tree-table.ts` 列作消费方属于把 import 当成消费，`T04-F19`）。
- **`TiTree`（经 `TiList` 间接生效）**：树内部由 `TiList` 渲染行选择，选择 Props 支持以 `TreeProps` 实际继承的子集为准。
- **`TiWall`（公开支持）**：`WallProps` 继承 `SelectableProps`（`ti-wall-types.ts:23`），内部经 `use-wall.ts:29` 直调。
- **`TiFalls`（公开支持）**：`FallsProps` 继承 `SelectableProps`，内部在 `use-falls.ts` 直接调用 `useSelectable`，选择模型、`select` 载荷与 `canSelect`/`fuse` 门控均对齐 `TiWall`。
- **`TiSwitcher`（只部分公开支持 `SelectableProps`！）**：`TiSwitcher` 确实调用 `useSelectable`（`use-switcher.ts:129-152`），但公开的 `SwitcherProps` 只从 `SelectableProps` Pick 了 `minChecked` 和 `maxChecked`（再加自身的 `multi`）（`ti-switcher-types.ts:11-13`）。hook 内部固定写死 `getId: 'value'`，`canSelect`/`showChecker` 由 `readonly` 推导，**不采用外部传的 `SelectableProps` 其余字段**。因此在 `TiSwitcher` 配置里写 `checkedIds`、`currentId`、`canSelect` 等 `SelectableProps` 字段**不会生效**；能用 `TiSwitcher` 公开控制的选区相关 prop 是 `multi`、`minChecked`、`maxChecked`（以及按 `value` 读取的选项数据）。

## 输入 Props

`useSelectable<T>(props: SelectableProps, options)`（`SelectableProps` 定义在 `src/lib/_features/use-selectable.ts:42-112`；第 2 参工具/options 接口见源码与示例）：

- 第 1 参 `SelectableProps` 常用字段（精确默认值以 `:42-112` 源码为准）：
  - `multi?: boolean`：是否多选；影响 `select`/`toggleId` 分支（如 `:616` 的 `!multi && !canSelect` 早退、`:629` 的 `!canSelect && multi` toggle 分支）。
  - `canSelect?: boolean`（能否选中开关，`SelectableProps` **没有 `canCheck` 属性**）：`canSelect` 控制能否选中——默认 `canSelectItem` 在未配置 `props.canSelectItem` 规则时看它（`props.canSelect ? true : false`），而默认 `canCheckItem` 在未配置 `props.canCheckItem` 规则时看 `props.multi`（`props.multi ? true : false`）。`SelectableProps` 另有可选匹配规则 `canSelectItem?`/`canCheckItem?`（`Vars | Vars[] | CanItemMatch`，`:104,111`）与 `multi?: boolean`。hook 方法 `canSelectItem(item)`（`:458-471`）与 `canCheckItem(item)`（`:490-502`）**先做 `id` 非 nil/未定义、`rawData` 非空、`item.index >= 0` 守卫，再应用各自规则**（自定义函数规则或上述 props 回退）；`toggleId`（`:674`）要求 `canSelectItem(item)` 与 `canCheckItem(item)` **两个方法同时通过**才继续。
  - `minChecked?` / `maxChecked?`：最小/最大勾选数量约束，由 `clampSelect`（`:513-589`）收敛。
  - 其他可选配置（`getId` 等键名或匹配项）见 `:42-112` 类型声明；在 `TiSwitcher` 中这些字段不对外暴露（见上节）。
- 第 2 参 options 关键回调：
  - `getItem(id: TableRowID): SelectableItem<T> | undefined`：`SelectableItem`（`:7-11`）要求 `{ id, rawData: T, index: number }`。**`index` 必须是 `list` 中真实非负数组下标，`rawData` 是该行原始数据对象**；不存在时返回 `undefined`。
  - 其他 options 字段按 `src/lib/_features/use-selectable.ts` 参数类型声明传入。
- `SelectableState<ID>`（`:19-25`，通常用 `reactive` 创建）：
  - `checkedIds: Map<ID, boolean>`：选中的 ID 集合 Map（示例用 `new Map<string, boolean>()`）；
  - `currentId: ID | null`；`ids: ID[]`；`lastSelectId?: ID`；`lastSelectIndex: number`。

## 返回值 API

返回对象共 21 个键（`src/lib/_features/use-selectable.ts:791-821`），不含 `clampSelect`。常用方法及精确语义：

- 查询与标准化：
  - `getCheckedData(list, state)`（`:213-225`）：返回当前勾选项的原始数据数组（保持列表数据顺序），示例用 `.map(r => r.id)` 得到 `['a', 'c']`；
  - `getCurrentData`（`:226-236`）：**返回的是首个勾选项数据，不是 `currentId` 指向的那一项**（`T04-F02`，总报告 3.2 由 P1 降为 P2，事实本身不变）。同理 `SelectEmitInfo`（`:26-35`）中的 `current` 也是首个勾选项语义，`checkedIds` 字段类型是 `ID[]`（`:26-35`）。如果你要的是当前主选中行，请用 `state.currentId` 自行在列表里查找，不要依赖 `current`；
  - `isIDChecked`（`:162-177`）、`getCheckStatus`（`:425-439`）：查某项/整体勾选状态。
- 选择写操作：
  - `updateSelection(state, list)`（`:283-384`）：按配置初始化/同步选区状态（示例首次渲染时调用以对齐 `list` 与 `state`）；**内部不调 `clampSelect`**。
  - `resetSelection(state, ...)`（`:405-410`）：重置选区（把 `currentId` 置 `undefined`，**不清 `lastSelectIndex`**）；**内部不调 `clampSelect`**。
  - `select(state, id, keyboardStatus)`（`:610-649`）：处理普通点击 / Ctrl/Cmd / Shift（示例传入 `KeyboardStatus` `{ ctrlKey: true }` 走 toggle 路径）；`select(shift)` 分支内部会调 `clampSelect`。
  - `selectId`（`:651-669`）、`toggleId`（`:671-703`）：按 ID 选择/切换，内部调 `clampSelect`（受 `lastSelectId` nil 早退 `:516` 影响）。
  - `selectRange(state, ..., toId)`（`:705-789`）：范围选择；`:769-772` 的 `'yes'`（多选态对齐逻辑）按 `toId` 目标状态对齐区间内项；multi 模式直接调 `selectRange` **不会自动调 `clampSelect`**，批量写入后若受 `minChecked`/`maxChecked` 约束需自行检查边界。
  - `checkAll`（`:591-602`）、`selectNone`（`:604-608`）：全选/全不选，内部调 `clampSelect`；`selectNone` 不清 `lastSelectId`，`minChecked > 0` 时勾选可能被回补。
- 事件包装与信息构造：
  - `doAndEmit(state, list, action, emit)`（`:262-281`）：执行传入的 `action` 闭包（选择变更函数），再构造 `SelectEmitInfo` 并调用 `emit('select', info)`（示例 emit 回调签名为 `(event, info) => ...`，`event` 为 `'select'`）。
  - `getSelectionEmitInfo`（`:238-260`）：构造 `SelectEmitInfo`（含 `checkedIds: ID[]` 等字段）。

## 配合使用

下面示例复刻正确 `getItem` 写法（`findIndex` 真实下标，找不到返回 `undefined`）：初始化后先点 `'a'`，再按住 Ctrl 点 `'c'`（走 toggle），最终 `checkedIds` 为 `['a', 'c']`，`emitLog` 为 `['select:a:a', 'select:a:a,c']`（事件名、当时的 `currentId` 与逗号连接的 `checkedIds`）：

```ts
import { reactive } from 'vue';
import { useSelectable, type KeyboardStatus, type SelectableState } from '@site0/tijs';

// list 为响应式数据数组；每个 row 有唯一 id 字符串
export function demoSelectable(list: { id: string; name: string }[]) {
  const selection = reactive<SelectableState<string>>({
    currentId: null,
    checkedIds: new Map<string, boolean>(),
    ids: [],
    lastSelectId: undefined,
    lastSelectIndex: -1,
  });

  const sel = useSelectable<string>(
    { multi: true, canSelect: true },
    {
      // getItem 必须返回真实非负数组下标 index 和对应 rawData；index:-1 会被放行校验拒绝
      getItem: (id) => {
        const index = list.findIndex((row) => row.id === id);
        if (index < 0) return undefined;
        return { rawData: list[index], id: list[index].id, index };
      },
    },
  );

  const emitted: string[] = [];
  sel.updateSelection(selection, list);

  const clickRow = (rowId: string, se: KeyboardStatus = {}) => {
    sel.doAndEmit(
      selection,
      list,
      () => sel.select(selection, rowId, se),
      (event, info) => emitted.push(`${event}:${info.currentId}:${info.checkedIds.join(',')}`),
    );
  };

  clickRow('a');
  clickRow('c', { ctrlKey: true }); // ctrl/meta 键走 toggleId；普通点击 selectId
  return {
    checkedIds: sel.getCheckedData(list, selection).map((r) => r.id),
    emitLog: emitted,
  };
}
```

若从组件列表 UI 接入：确保 `useSelectable` 的 `getItem` 始终从你最新的响应式列表 `list.value`（或 `reactive` 数组）里查真实下标；当列表被过滤/排序导致顺序变化时，及时调用 `updateSelection` 同步，并对需要 `minChecked` 约束的场景用已导出的 `updateSelection` 之外公开方法组合，而不是试图调用未导出的 `clampSelect`。

## 注意事项

- **`getItem` 切勿写死 `index: -1` 或 `listData.value[/* ... */]`**：前者让依赖下标的范围选择/边界收敛失效（返回 `-1` 还能通过类型检查，危害隐蔽）；后者直接语法报错无法编译。用 `findIndex` 并在 `< 0` 时返回 `undefined` 是唯一稳妥模式（已写入示例与兼容测试）。
- **未导出的 `clampSelect` 不要通过 `(sel as any).clampSelect` 调用**：类型与实现都不保证它存在。需要强制收敛勾选数时，用公开的选择方法（如 `toggleId`/`selectId`）触发内部 clamp，并注意 `lastSelectId` 为 nil 时首行早退（`:516`）。
- `checkedIds` 是 `Map<ID, boolean>` 而非 `Set`/`Array`：遍历或转数组用 `getCheckedData(list, state)` 或 `[...state.checkedIds.keys()]` 并过滤对应布尔值，不要假设 `state.checkedIds.length` 存在。
- `SelectEmitInfo` 的 `checkedIds` 是 `ID[]`（`:26-35`）——下游组件页若对数组调用 `.keys()` 得到的是**数字下标迭代器**而不是选中 ID 数组（这是组件页消费侧需注意的独立事实，静态源码可查；本 hook 自身的 `SelectEmitInfo.checkedIds` 类型契约就是 ID 数组）。
- 键盘参数 `KeyboardStatus` 是 `{ ctrlKey?, metaKey?, shiftKey? ... }` 类普通对象（示例用 `{ ctrlKey: true }` 或默认 `{}`），直接传 DOM 键盘事件前请按类型声明确认字段兼容。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-selectable.ts`
  - `src/lib/view/list/use-list.ts`
  - `src/lib/view/table/use-table.ts`
  - `src/lib/view/tree-table/use-tree-table.ts`
  - `src/lib/view/wall/use-wall.ts`
  - `src/lib/input/switcher/use-switcher.ts`
- **相关文档**
  - [use-row-indent 行缩进与展开图标](use-row-indent.md)
  - [use-tree-data 树型数据组织](use-tree-data.md)
  - [TiList 列表](../../30.components/view/ti-list.md)
  - [TiTable 表格](../../30.components/view/ti-table.md)
  - [TiTreeTable 树状表格](../../30.components/view/ti-tree-table.md)
  - [TiWall 墙贴](../../30.components/view/ti-wall.md)
  - [TiFalls 瀑布贴](../../30.components/view/ti-falls.md)
  - [TiSwitcher 开关组](../../30.components/input/ti-switcher.md)
  - [use-std-list-item 列表项标准化](use-std-list-item.md)
