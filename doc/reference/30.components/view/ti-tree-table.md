---
title: TiTreeTable 树状表格
keywords: [树状表格, tree-table, TiTreeTable, 树形表格, 层级表格, 展开, 视图]
status: draft
---

# TiTreeTable 树状表格

## 介绍

`TiTreeTable` 是视图类（`VIEW`）的树数据多列表格包装器，源码目录 `src/lib/view/tree-table/`，注册表 `tags` 标注 `['ing']`（进行中）。它用 `useTreeData` 构建树层级并按展开状态扁平化节点，然后把扁平化后的节点数组作为 `:data` 交给底层 `TiTable` 渲染列。列定义、`getRowType`、`changeMode`/`linkFields`、编辑与表格事件大多来自 `TableProps`；树数据机制的唯一定义见 [use-tree-data](../../40.features/interaction/use-tree-data.md)。

使用前必须认清的**当前真实能力边界**（源码逐行核对 + 组件挂载实测）：

1. **缩进/箭头链路断在 `TiTable` 前**：内部 `_node_status` 驱动 `getFlattenData()` 过滤可见行（`isNodeOpen` 决定哪些行入 `data`），但 `useRowIndent` **只在 `TiList.vue` 调用**，`TiTable` 不消费 `rowIndents`/`rowStauts`（不在 `TableProps`）。`:row-indents`、`:row-stauts` 仅作为未声明属性透传到表格根 DOM（如 `row-indents="[object Map]"`），而 `TiTable` 把 `row.indent` 写死 `0`，`TableRow` 仅 `indent>0` 才画 `.row-indent`——**当前既无缩进块也无展开箭头**（`rowIndicators` 无展开 UI）。
2. **`toggle:status` 在 `TiTreeTable` 上不会发出**：`TiTable` 既没有展开指示图标，也没有 `toggle:status` emit，`TiTreeTable` 的 `onToggleRowStatus` 内 handler 不会被用户点击触发。初始被关闭节点隐藏的后代行在纯 UI 上没有展开按钮可点。因此当前若用 `TiTreeTable` 展示树形数据，建议把 `isNodeOpen` 设为覆盖演示深度的值（当前修正后的注册表 5 个示例均已设为 `5`）并配合 `id`/`pid` 列看清层级关系；需要完整交互折叠树请优先用 `TiTree`。
3. **`rowIndicators` / `getRowIcon` 不产生树图标**：这两个 Prop 虽通过 `Pick<RowIndentProps, ...>` 声明且未被 `ListProps` omit，但底层 `TiTable` 不调用 `useRowIndent`，所以它们不会像在 `TiTree` 里那样驱动展开图标与状态行图标。行缩进机制本身的唯一说明见 [use-row-indent](../../40.features/interaction/use-row-indent.md)，不要把它当成 `TiTreeTable` 已支持的能力。

## 例子

### JSON 配置

```json
{
  "isNodeOpen": 5,
  "columns": [{"name":"id","width":80},{"name":"pid","width":80},{"name":"text"}],
  "data": [{"id":1,"text":"Mammal"},{"id":11,"text":"DOG","pid":1},{"id":12,"text":"CAT","pid":1}]
}
```

### Vue 标签调用

```xml
<TiTreeTable :columns="columns" :is-node-open="5" :data="treeData" @select="onSelect" @cell-open="onCellOpen" />
```

`columns`、`treeData` 与 JSON 中的对应字段一致；当前渲染为多行扁平表格（包含父子所有行，因为 `isNodeOpen` 为 `5`），层级关系可在 `id`/`pid` 列中核对。

## 控件参数

### 数据

- **`data`（`Vars | Vars[] | null | undefined`，`TreeTableProps` 必填键，无默认值）**：扁平数组或**单个嵌套根对象**（`childrenKey` 默认 `"children"`）；数组走扁平分支不展开元素 `children`。与 `TiTree` 同 `useTreeData` 回退（`data.id ?? data.value`、`data.parentId ?? data.pid`），传 `TiTable` 的是 omit `children` 的浅拷贝；扁平父 ID 须在列表内否则 DFS 抛错（见 [ti-tree](ti-tree.md)、[use-tree-data](../../40.features/interaction/use-tree-data.md)）。
- **`columns`（`ColumnRefer[]`，必填）**：列定义，格式同 `TiTable`（每项 `{ name, title?, width?, ... }` 或字符串简写）。注意 `columns` 决定 `TableColumns` 与 `changeMode`/`linkFields` 字段映射；数组为空 `[]` 时表格不会渲染业务列（原注册表示例曾写 `columns: []`，本次已改为明确的 `id`、`pid`、`text` 列）。
- **树归属参数（继承 `TreeDataProps`）**：`getNodeId`（`string | ((data:Vars)=>TableRowID|undefined)`，默认 `id ?? value`）、`getParntNodeId`（同类型，默认 `parentId ?? pid`，历史拼写 `Parnt` 保留）、`childrenKey`（默认 `"children"`）、`virtualRootNode`、`forceUseVirtualRoot`（`"list"|"node"|"both"|null`）、`isLeafNode`。树节点 ID 看 `getNodeId` 而 `TiTable` 行 ID 看下方 `getId`，两者默认都取 `id` 最稳。
- **`getId`（`string | ((data, index) => TableRowID)`，底层 `TiTable` 默认 `"id"`）**：内部表格行 ID。若数据只有 `value` 没有 `id` 且没设 `getId`，`TiTable` 行 ID 回退为 `` `row-${index}` ``；而 `onRowOpen` 拿这个 `row.id` 去 `_tree.getNode(row.id)` 查节点会查不到并 `emit('open', undefined)`。所以请保证数据含 `id`（推荐）或显式对齐 `getId` 与 `getNodeId`。
- **当前项 / 勾选项**：`currentId`、`checkedIds` 继承自 `TableProps` 并传给内部 `TiTable` 控制选区；`getRowType` 继承自 `TableProps`（详见「行为」与 [use-data-logic-type](../../40.features/value/use-data-logic-type.md)）。

### 行为

- **`isNodeOpen`（`number | Vars | Vars[] | (node) => boolean`，数字缺省回退 `1`）**：`resetNodeStatus` 的默认展开规则，数字 `N` 表示 `depth < N` 的节点为 `open`（`N=1` 只展开根，第一层子行可见但第二层以下被过滤）。因 UI 无展开箭头，需显示完整层级请显式传较大值（修正后注册表 5 例均为 `5`）。
- **`autoOpen`（`number`，默认 `0`）**：内部行 `select` 处理函数中，`currentId` 非空且 `autoOpen > 0` 时调用 `setNodeStatus` 自动打开对应深度。但由于 `TiTable` 没有展开按钮，单靠 UI 点击 `select` 触发 `autoOpen` 时新的后代行是否会显示取决于当前 `getFlattenData` 是否重新计算（`_node_status` 是 `reactive(Map)`，变化会触发 computed 重算，新打开的后代行会插入 `TreeFlatenData`）。
- **`rowIndicators` / `getRowIcon`**：继承 `RowIndentProps` 的两个字段，但在当前 `TiTable` 链上**不渲染展开指示与缩进行图标**（见开篇边界说明，勿按 `TiTree` 的效果预期配置）。
- **表格类字段**：`multi`、`canSelect`、`showChecker`、`editable`、`rowEditable`、`columnResizable`、`showHeader`、`mainScrollMode`、`keepColumns`、`getRowType` 等 `TableProps` 字段（除 omit 的 `data` 等外）经 `ListProps` `v-bind` 透传 `TiTable`（其默认 `editable/showChecker/showRowIndex` 为 true）；`TreeTable` 自身 `withDefaults` 设 `size:'m'`、`canSelect:true`、`canHover:true`、`allowUserSelect:false`、`highlightChecked:true`、`autoOpen:0`。
- **`getRowType`（`GetDataLogicTypeOptions`，无默认值）**：经 `ListProps` 透传给内部 `TiTable`，由 `TiTable` 的 `use-table.ts` 调用 `useDataLogicType` 生效（不是 `use-tree-table.ts` 直接调用——`src/lib/view/tree-table/use-tree-table.ts` 只是一个未被 `TiTreeTable.vue` 调用的空壳导出 `useList`，虽有 `useDataLogicType` 的 import 但函数体内从未调用它）。规则语法与 `use-data-logic-type` hook 见 [use-data-logic-type](../../40.features/value/use-data-logic-type.md)。
- **`changeMode` / `linkFields`**：继承自 `TableProps` 并经 `ListProps` 传给内部 `TiTable`，生效规则与 `TiTable` 完全一致（`changeMode` 支持 `'diff' | 'all'`，默认 `'diff'`；`linkFields` 目标列须为可见非 `candidate` 列且在初始化时传入）。详见 [ti-table](ti-table.md)。
- **选择能力继承参数（`SelectableProps` 经 `ListProps` 透传内部 `TiTable` 生效，见 [use-selectable](../../40.features/interaction/use-selectable.md)）**：
- `autoPickCurrent`（`boolean`，未传时透传 `undefined` 触发 `TiTable` `withDefaults` 默认 `true`）：勾选后若勾选非空而 `currentId` 不在其中则自动回填 `currentId`，传 `false` 关闭。
- `minChecked` / `maxChecked`（`number`，无默认值）：点选勾选触发 `clampSelect` 时约束勾选数下限/上限（挂载不补满；多选不足先恢复锚点再补齐、超限优先裁非锚点项）。
- `canSelectItem` / `canCheckItem`（`Vars | Vars[] | CanItemMatch`，无默认值）：按行判定可否点选/勾选（函数入参行项，非函数 `Match.parse` 匹配行数据；`canSelectItem` 未设回退 `canSelect`）。
- `dftIdPrefix`（`string`，缺省 `'row'`）：内部 `TiTable` 行 `id` 缺失时回退 `` `${dftIdPrefix ?? 'row'}-${index}` `` 的前缀。

### 外观

- **`mainFontSize`、`rowGap`、`colGap`、`rowMinHeight`、`colDefaultWidth`、`mainStyle`、`style`、`emptyRoadblock` 等**：继承 `TableProps` 并透传给内部 `TiTable`（`TiTreeTable` 的 `ListProps` 只 omit 了 `data` 和树/缩进键，未 omit `style`/`className`），用法与 [ti-table](ti-table.md) 相同。
- **`indentSize`（`string | number`，无默认值）**：虽声明且透传给 `TiTable`，但当前行 `indent` 恒为 `0`，所以不会显示缩进块宽度变化。
- **`size`（`AspectSize`，默认 `"m"`）**：`TreeTable` `withDefaults` 默认 `"m"`，`size` 留在 `ListProps` 中传给 `TiTable`；表格行高/字号主要由 `rowMinHeight`、`mainFontSize` 等表格参数控制。

### 回调

- **`isLeafNode`（函数形态 `(node: TreeNode) => boolean`）**：建树 DFS 时用于判定叶子并清理 `hie.children`。
- **`getNodeId` / `getParntNodeId`（函数形态）**：取树节点与父节点 ID（默认回退 `id ?? value` / `parentId ?? pid`）。
- **`getRowType`**：行逻辑类型判定 hook 配置（对象/数组/函数等 `GetDataLogicTypeOptions` 支持形态，见链接的 hook 页），由内部 `TiTable` 调用。
- `getRowIcon` 在当前表格链上不会被 `useRowIndent` 调用，详见上文边界说明。

### 嵌套

- **`head` / `tail`（`TextFragment`）**：继承自 `TableProps` 并经 `ListProps` 传给 `TiTable`；同时父组件给 `TiTreeTable` 传的同名 `slot` 可按 Vue 单根组件 slots fallthrough 透到内部 `TiTable` 的同名插槽（`TiTreeTable` 模板没有显式 `<slot>` 标签，依赖单根 fallthrough）。
- **列内**：每个单元格由列定义的 `comType` / `comConf`（展示态，默认 `TiLabel`）与 `activatedComType` / `activatedComConf`（激活态）决定，位置由 `TiTable` 排布；当前首列前不会插入树展开指示器。

### 事件

实测与类型需分开看：

- **类型声明 `TreeEmitter` 只声明两个事件**：`(event: 'select', payload: TreeSelectEmitInfo)` 与 `(event: 'open', payload: TreeNode)`。`TiTreeTable.vue` 的 `defineEmits<TreeEmitter>()` 与 `TiTree.vue` 相同，公开 TS 类型里**没有** `toggle:status`、`cell-open`、`row-change`、`cell-change`。
- **运行期实际行为（Vue 事件 fallthrough 实测）**：
  - **`select`**（已声明，显式重发）：`onRowSelect` 收 `TiTable` 的 `select` 后组出 `TreeSelectEmitInfo`：基础选区字段（`currentId`、数组 `checkedIds`、`current`、`checked`、`index`）+ `path`（`getAncestorNodes` 含自身，虚根不在 `nodes` 自动略过）、`currentNode`、`checkedNodes`（仅 `checkedNodes` 受数组 `.keys()` 下标缺陷影响，`currentNode` 直接 `getNode(id)` 不受其影响；**取勾选行请用 `checked` 勿用 `checkedNodes`**）。
  - **`open`**（已声明，显式重发）：`TiTable` 双击行首标记格或点激活行指示图标发 `open`（`TableRowData`），`TiTreeTable` 用 `row.id` 查 `_tree.getNode(row.id)` 后向外发 `TreeNode`（行字段在 `.data`；若 `getId` 与节点 ID 不一致查到 `undefined` 也会照原样发出 `undefined`）。双击普通数据单元格发的是 `TiTable` 的 `cell-open`。
  - **`cell-open`、`cell-change`、`row-change`**（未在 `TreeEmitter` 声明，**fallthrough 到内部 `TiTable`**）：监听器作为 fallthrough props 合到单根 `<TiTable>` 上由其触发，**载荷是 `TiTable` 原始表格载荷不经包装**：`cell-open` 为 `TableEventPayload`（双击数据格触发，单击走内部 `cell-select`），`cell-change` 为 `TableCellChanged`，`row-change` 为 `TableRowChanagePayload`（`changed` 为差异或整行对象）。
  - **`toggle:status`**（未声明且运行期也不发）：`TiTreeTable` 外层若监听 `@toggle:status`，该监听器 fallthrough 到 `TiTable` 上，但 `TiTable` 从不发出 `toggle:status`，组件内部 `onToggleRowStatus` 也不向外 `emit`，所以**该监听器在当前组件上不会被触发**。

> 继承自 `TableProps` 的机械共享 Props 说明见 [共享 Props](../../10.concepts/02-common-props.md) 与 [ti-table](ti-table.md)。

## 更多例子

`TiTreeTableInfo.exampleProps` 共 5 项（`simple`、`with_icon`、`with_tip`、`multi_with_icon`、`multi_with_tip`）。源例 `data` 由同目录 `mock_data.ts` 的 `getListData` 生成 6 行（`id` 为 1..6，`pid` 关系：2,3→1、4,5→2、6→3）。文档各例统一保留源例第 1、3 两行（根 `id=1` 与子节点 `id=3`，`pid: 1` 引用闭合；`simple` 的 `currentId: 3` 与 `checkedIds` 键 `"3"` 仍在候选内），并保留 `columns` 的 `id`、`pid`、`text` 三列以在无展开箭头 UI 的现状下看清层级。每组 JSON 与 XML 字段和值严格等价（内联同一组数据）。

### 简单树状表格（`simple`）

**JSON 配置**

```json
{
  "columns": [{"name":"id","width":80},{"name":"pid","width":80},{"name":"text"}],
  "isNodeOpen": 5,
  "className": "border-solid fit-parent",
  "currentId": 3,
  "checkedIds": {"3":true},
  "data": [{"id":1,"value":1,"text":"This is a DOG"},{"id":3,"value":3,"pid":1,"text":"This is a HIPPO"}]
}
```

**Vue 标签**

```xml
<TiTreeTable
  :columns='[{"name":"id","width":80},{"name":"pid","width":80},{"name":"text"}]'
  :is-node-open="5"
  class-name="border-solid fit-parent"
  :current-id="3"
  :checked-ids='{"3":true}'
  :data='[{"id":1,"value":1,"text":"This is a DOG"},{"id":3,"value":3,"pid":1,"text":"This is a HIPPO"}]' />
```

省略源例 `size`（`ex-tree-table-simple.ts` 第 13 行）：`TreeTableProps` 类型未声明 `size`（`ti-tree-table-types.ts` 为 `Omit<TableProps, 'data'>` 等交叉类型），为使精简配置直接通过严格 `TreeTableProps` 类型断言而移除。 `data` 补为上述源字段精简的 2 行，补齐原 JSON 节选写全必填键。

> 文档为精简示意（data 保留父子闭合的 2 个代表节点并省略类型外的 size）；完整数据与源配置见源码 `src/lib/view/tree-table/example/ex-tree-table-simple.ts`（exampleProps key：`simple`）。

### 带图标（`with_icon`）

**JSON 配置**

```json
{
  "columns": [{"name":"id","width":80},{"name":"pid","width":80},{"name":"text"}],
  "isNodeOpen": 5,
  "className": "border-dashed fit-parent",
  "currentId": null,
  "checkedIds": {},
  "data": [{"id":1,"value":1,"text":"This is a DOG","icon":"fas-dog"},{"id":3,"value":3,"pid":1,"text":"This is a HIPPO","icon":"fas-hippo"}]
}
```

**Vue 标签**

```xml
<TiTreeTable
  :columns='[{"name":"id","width":80},{"name":"pid","width":80},{"name":"text"}]'
  :is-node-open="5"
  class-name="border-dashed fit-parent"
  :current-id="null"
  :checked-ids='{}'
  :data='[{"id":1,"value":1,"text":"This is a DOG","icon":"fas-dog"},{"id":3,"value":3,"pid":1,"text":"This is a HIPPO","icon":"fas-hippo"}]' />
```

省略源例 `size`（`ex-tree-table-with-icon.ts` 第 12 行）：`TreeTableProps` 类型未声明 `size`（`ti-tree-table-types.ts` 为 `Omit<TableProps, 'data'>` 等交叉类型），为使精简配置直接通过严格 `TreeTableProps` 类型断言而移除。 原 JSON 节选漏写的 `data` 已补 2 行（对应 `icon: true, tip: false`，含 `icon`）。

> 文档为精简示意（data 补齐源例 2 行含 icon 数据并省略类型外的 size）；完整数据与源配置见源码 `src/lib/view/tree-table/example/ex-tree-table-with-icon.ts`（exampleProps key：`with_icon`）。

### 带备注（`with_tip`）

**JSON 配置**

```json
{
  "columns": [{"name":"id","width":80},{"name":"pid","width":80},{"name":"text"}],
  "isNodeOpen": 5,
  "className": "tip-block fit-parent",
  "currentId": null,
  "checkedIds": {},
  "data": [{"id":1,"value":1,"text":"This is a DOG","tip":"Dogs are natural chewers and bones provide them with a satisfying activity that can help clean their teeth and keep them mentally stimulated. "},{"id":3,"value":3,"pid":1,"text":"This is a HIPPO","tip":"Hippo like bath"}]
}
```

**Vue 标签**

```xml
<TiTreeTable
  :columns='[{"name":"id","width":80},{"name":"pid","width":80},{"name":"text"}]'
  :is-node-open="5"
  class-name="tip-block fit-parent"
  :current-id="null"
  :checked-ids='{}'
  :data='[{"id":1,"value":1,"text":"This is a DOG","tip":"Dogs are natural chewers and bones provide them with a satisfying activity that can help clean their teeth and keep them mentally stimulated. "},{"id":3,"value":3,"pid":1,"text":"This is a HIPPO","tip":"Hippo like bath"}]' />
```

省略源例 `size`（`ex-tree-table-with-tip.ts` 第 13 行）：`TreeTableProps` 类型未声明 `size`（`ti-tree-table-types.ts` 为 `Omit<TableProps, 'data'>` 等交叉类型），为使精简配置直接通过严格 `TreeTableProps` 类型断言而移除。 原 JSON 节选漏写的 `data` 已补 2 行（对应 `icon: false, tip: true`，保留原 `tip` 文案）。

> 文档为精简示意（data 补齐源例 2 行含 tip 数据并省略类型外的 size）；完整数据与源配置见源码 `src/lib/view/tree-table/example/ex-tree-table-with-tip.ts`（exampleProps key：`with_tip`）。

### 多选带图标（`multi_with_icon`）

**JSON 配置**

```json
{
  "columns": [{"name":"id","width":80},{"name":"pid","width":80},{"name":"text"}],
  "isNodeOpen": 5,
  "className": "border-dotted fit-parent",
  "multi": true,
  "currentId": null,
  "checkedIds": {},
  "canSelect": false,
  "showChecker": true,
  "data": [{"id":1,"value":1,"text":"This is a DOG","icon":"fas-dog"},{"id":3,"value":3,"pid":1,"text":"This is a HIPPO","icon":"fas-hippo"}]
}
```

**Vue 标签**

```xml
<TiTreeTable
  :columns='[{"name":"id","width":80},{"name":"pid","width":80},{"name":"text"}]'
  :is-node-open="5"
  class-name="border-dotted fit-parent"
  :multi="true"
  :current-id="null"
  :checked-ids='{}'
  :can-select="false"
  :show-checker="true"
  :data='[{"id":1,"value":1,"text":"This is a DOG","icon":"fas-dog"},{"id":3,"value":3,"pid":1,"text":"This is a HIPPO","icon":"fas-hippo"}]' />
```

原 JSON 节选漏写的必填 `data` 已补 2 行（对应 `icon: true, tip: false`）；`canSelect: false`、`showChecker: true` 等交互开关与源例一致。

> 文档为精简示意（data 补齐源例 2 行含 icon 数据）；完整数据与源配置见源码 `src/lib/view/tree-table/example/ex-tree-table-multi-with-icon.ts`（exampleProps key：`multi_with_icon`）。

### 多选带备注（`multi_with_tip`）

**JSON 配置**

```json
{
  "columns": [{"name":"id","width":80},{"name":"pid","width":80},{"name":"text"}],
  "isNodeOpen": 5,
  "className": "tip-block border-dotted fit-parent",
  "multi": true,
  "currentId": null,
  "checkedIds": {},
  "data": [{"id":1,"value":1,"text":"This is a DOG","icon":"fas-dog","tip":"Dogs are natural chewers and bones provide them with a satisfying activity that can help clean their teeth and keep them mentally stimulated. "},{"id":3,"value":3,"pid":1,"text":"This is a HIPPO","icon":"fas-hippo","tip":"Hippo like bath"}]
}
```

**Vue 标签**

```xml
<TiTreeTable
  :columns='[{"name":"id","width":80},{"name":"pid","width":80},{"name":"text"}]'
  :is-node-open="5"
  class-name="tip-block border-dotted fit-parent"
  :multi="true"
  :current-id="null"
  :checked-ids='{}'
  :data='[{"id":1,"value":1,"text":"This is a DOG","icon":"fas-dog","tip":"Dogs are natural chewers and bones provide them with a satisfying activity that can help clean their teeth and keep them mentally stimulated. "},{"id":3,"value":3,"pid":1,"text":"This is a HIPPO","icon":"fas-hippo","tip":"Hippo like bath"}]' />
```

原 JSON 节选漏写的必填 `data` 已补 2 行（源例 `multi_with_tip` 为 `getListData({ icon: true, tip: true })`，同时含 `icon` 与 `tip`）。

> 文档为精简示意（data 补齐源例 2 行含 icon 与 tip 数据）；完整数据与源配置见源码 `src/lib/view/tree-table/example/ex-tree-table-multi-with-tip.ts`（exampleProps key：`multi_with_tip`）。

## 总结

`TiTreeTable` 当前本质是「`useTreeData` 建树与按展开状态过滤 + `TiTable` 多列渲染」（注册表标记 `ing`）。数据支持扁平数组与单个嵌套根对象，字段回退 `id ?? value` 与 `parentId ?? pid`；列、`getRowType`、`changeMode`/`linkFields` 与表格 `cell-open`/`row-change`/`cell-change` 事件通过 `ListProps` 透传或事件 fallthrough 生效。
## 延伸阅读

- **源码入口**
  - `src/lib/view/tree-table/ti-tree-table-index.ts` —— 注册表信息与 5 个示例引用。
  - `src/lib/view/tree-table/ti-tree-table-types.ts` —— `TreeTableProps`。
  - `src/lib/view/tree-table/TiTreeTable.vue` —— 建树、`ListProps` omit 与向 `TiTable` 投递数据。
  - `src/lib/view/tree-table/example/` —— 修正后的 5 个示例与 `mock_data.ts`。
- **相关文档**
  - 底层表格：[ti-table](ti-table.md)。
  - 纯树形列表：[ti-tree](ti-tree.md)。
  - 树数据特性：[use-tree-data](../../40.features/interaction/use-tree-data.md)。
  - 行逻辑类型判定 hook（`getRowType` 继承自 `TableProps` 并透传内部 `TiTable` 生效）：[use-data-logic-type](../../40.features/value/use-data-logic-type.md)。
  - 行缩进机制（当前仅 `TiList` 调用）：[use-row-indent](../../40.features/interaction/use-row-indent.md)。
