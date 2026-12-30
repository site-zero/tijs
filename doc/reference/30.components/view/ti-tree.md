---
title: TiTree 树
keywords: [树, tree, TiTree, 树形列表, 层级, 折叠展开, 视图]
status: draft
---

# TiTree 树

## 介绍

`TiTree` 是视图类（`VIEW`）的树形列表，源码目录 `src/lib/view/tree/`。它用 `useTreeData` 把扁平数组或单个嵌套根对象归纳成树、按节点展开状态扁平化成行，再交给底层 `TiList` 渲染缩进、展开指示图标、行图标与选区。树数据构建与虚拟根的完整机制统一见机制篇 [use-tree-data](../../40.features/interaction/use-tree-data.md)，本页只列组件 Props 入口与组件层接线事实，不复制第二套机制定义。

使用时需要注意：

- **输入两种形态**：扁平数组 `Vars[]` 或**单个**嵌套根对象 `Vars`（按 `childrenKey` 默认 `"children"` 读子节点）。传数组一律走扁平分支，不把元素的 `children` 当嵌套展开（勿传「嵌套根对象数组」）。嵌套根对象分支的子节点列表已正确初始化，不会抛 `sub_ids` 未初始化 `TypeError`（机制细节见 [use-tree-data](../../40.features/interaction/use-tree-data.md)）。
- **默认字段回退**：未配置 `getNodeId` 时按 `data.id ?? data.value` 取节点 ID；未配置 `getParntNodeId` 时按 `data.parentId ?? data.pid` 取父 ID。两组都是 `??` 回退（`0` 这样的数字 ID 不会被跳过）。只有父 ID 解析为 `null`/`undefined` 的行才算顶层节点，并非「不传 `getParntNodeId` 就全挂虚拟根」。
- **展开指示图标是 HTML 字符串**：默认 `rowIndicators` 是 `<i class="zmdi zmdi-chevron-down"></i>` / `chevron-right` 片段，由 `TiList` 用 `v-html` 渲染；若自定义 `rowIndicators` 字符串，请使用可信内容。点击指示图标由组件内部自行切换展开状态，不要求外部维护状态表。

## 例子

### JSON 配置

```json
{
  "size": "t",
  "borderStyle": "dotted",
  "isNodeOpen": 1,
  "autoOpen": 1,
  "data": [{"id":0,"text":"I am Root"},{"id":1,"text":"I am Child 1","pid":0},{"id":2,"text":"I am Child 2","pid":0}]
}
```

### Vue 标签调用

```xml
<TiTree size="t" border-style="dotted" :is-node-open="1" :auto-open="1" :data="treeData" @select="onSelect" @open="onOpen" />
```

`treeData` 为上面同结构的数组或 `{ id: 0, text: '根', children: [...] }` 单个嵌套根对象；`onSelect` / `onOpen` 为宿主监听函数。

## 控件参数

### 数据

- **`data`（`Vars | Vars[] | null | undefined`，`TreeProps` 必填键，无默认值）**：扁平节点数组或单个嵌套根对象；`null`/`undefined` 回退 `[]` 走 `TiList` 空态。扁平节点 ID 须由 `getNodeId`（默认 `id ?? value`）取到非空 `string|number`（`isTableRowID`），否则 `_gen_hierarchy` 抛 `Error: Can not get ID from data`；父 ID 必须在同一扁平数组中存在（顺序不限），否则 DFS 对缺数据占位层级抛 `Error: Can not find data node:...`。
- **`getNodeId`（`string | ((data: Vars) => TableRowID | undefined)`，默认按 `id ?? value`）**：节点 ID 读取方式。传字符串时用 `_.get(data, key)`（支持嵌套路径），传函数时自定义；缺省回退顺序为 `data.id ?? data.value`。
- **`getParntNodeId`（`string | ((data: Vars) => TableRowID | undefined)`，默认按 `parentId ?? pid`）**：父节点 ID 读取方式。**公开 Prop 名拼写就是 `getParntNodeId`**（源码少了 `e`），写成 `getParentNodeId` 不会匹配到声明的 Prop。传字符串时用 `_.get`；未指定时读 `data.parentId ?? data.pid`，解析不到父 ID 的节点归为顶层。
- **`childrenKey`（`string`，默认 `"children"`）**：若数据本身是嵌套结构，从哪个键读子节点。（支持嵌套 `children` 与扁平数组两种输入形态：`buildTree` 对非数组嵌套根在 T-FEATURE 已修复 `sub_ids` 初始化缺陷、不再抛 `TypeError`；机制、前置条件与虚拟根细节统一见 [use-tree-data](../../40.features/interaction/use-tree-data.md)。）
- **`virtualRootNode`（`TableRowID | Vars`，无默认值）**：自定义虚拟根 ID 或节点对象（对象时 ID 由 `getNodeId` 取出）。未传时默认 ID 为 `'%VIRTUAL-ROOT%'`。扁平列表有多个顶层节点、或 `forceUseVirtualRoot` 命中 `list`/`both` 时创建虚拟根作为 `rootId`；虚拟根本身不会出现在扁平化行数据里（`getFlattenData` 跳过 `virtual` 节点），子节点层级深度对外计算时也会扣除虚根深度。
- **`forceUseVirtualRoot`（`"list" | "node" | "both" | null`，默认不强制）**：是否强制使用虚拟根（`"list"` 列表强制、`"node"` 单根强制、`"both"` 都强制），由 `useTreeData` 消费。
- **`isLeafNode`（`Vars | Vars[] | ((node: TreeNode) => boolean)`，无默认值）**：叶子节点判定。缺省按 `!nd.children || nd.children.length == 0`（建树时节点无子节点即为叶）；传对象/数组走 `Match.parse` 匹配 `{ ...hie, data }` 上下文，传函数时函数参数也是 `{ ...hie, data }` 形态的数据对象。被判定为叶子的节点 `children` 会被清为 `undefined` 且不再向下展开。
- **选区与 ID**：`currentId`、`checkedIds` 来自 `SelectableProps`；`getId` 传给底层 `TiList` 决定列表项 ID（`TiList` 默认 `data.id ?? data.value`，建议与 `getNodeId` 保持一致，否则 `open` 的节点查找与树 ID 可能错位）。

### 行为

- **`isNodeOpen`（`number | Vars | Vars[] | ((node: TreeNode) => boolean)`，默认按深度 `1`）**：建树后重置节点展开状态时的默认展开规则。传数字 `N` 时仅 `nd.depth < N` 的非叶节点标为 `open`（`0` 全部关闭、`1` 仅根展开、`2` 根与第一层非叶节点展开；虚拟根被跳过时深度语义见机制篇）；也可传 Match 或函数。
- **`autoOpen`（`number`，默认 `0`）**：`TiTree` 的选区回调里实现：当用户选区变化且 `currentId` 非空、`autoOpen > 0` 时，取当前节点层级并对它调用 `setNodeStatus(id, 'open', autoOpen - 1)`（`1` 只展开自己这一级状态，`2` 含直接子节点中非叶状态，依此类推，最大深度以 `walkDFS` 遍历到的层级为准）。
- **`rowIndicators`（`Record<'open' | 'closed', string>`，默认 `{ open: '<i class="zmdi zmdi-chevron-down"></i>', closed: '<i class="zmdi zmdi-chevron-right"></i>' }`）**：传给 `TiList` 的展开/收起指示图标 HTML 片段。`TiTree` 在 `ListProps` 中只剔除了 `rowIndents` 与 `rowStauts`，保留 `rowIndicators` 透传给 `TiList`。
- **`getRowIcon`（`IconInput | SelectValueArm | RowIconGetter`，无默认值）**：`TiTree` 把该 Prop 留在 `ListProps` 里传给 `TiList`，并额外给 `TiList` 绑定 `:row-stauts="_node_status"`，所以 `useRowIndent` 在列表项渲染时能按行状态/缩进解析行图标。
- **列表类交互开关**：`multi`（`TiList` 与 `TiTree` 的 `withDefaults` 均未设 `multi`，未传即为 falsy 走单选分支，需多选须显式传 `multi: true`）、`canSelect`（`TiTree` 默认 `true`）、`canHover`（默认 `true`）、`showChecker`、`allowUserSelect`（`TiTree` 默认 `false`）、`highlightChecked`（`TiTree` 默认 `true`）等继承自 `ListProps` 并透传给 `TiList`。`TiTree` 的 `size` 默认 `"m"`，`autoI18n` 默认 `true`，`textAsHtml` 默认 `true`。
- **选择能力继承参数（继承 `ListProps` 中的 `SelectableProps`，经 `TiList` 的 `useSelectable` 生效，见 [use-selectable](../../40.features/interaction/use-selectable.md)）**：
- `autoPickCurrent`（`boolean`，底层 `TiList` `withDefaults` 默认 `true`）：勾选后若勾选集非空而 `currentId` 不在勾选集中，自动回填 `currentId` 为本次勾选行（否则首个勾选键）；传 `false` 关闭。
- `minChecked` / `maxChecked`（`number`，无默认值）：用户点选勾选触发 `clampSelect` 时限制勾选数下限/上限（挂载不无条件补满；多选不足先恢复锚点再补齐、超限优先裁非锚点项，单选空选保底回选规则同 hook 页）。
- `canSelectItem` / `canCheckItem`（`Vars | Vars[] | CanItemMatch`，无默认值）：按行判定可否点选/勾选（函数入参行项，非函数经 `Match.parse` 匹配行数据；`canSelectItem` 未配置时回退 `canSelect`）。
- `dftIdPrefix`（`string`，缺省 `'row'`）：内部选择项 `id` 缺失时的回退 ID 前缀（建议显式设 `getId` 与 `getNodeId` 对齐）。

### 外观

- **`size`（`AspectSize`，默认 `"m"`）**、**`borderStyle`（`CssBorderStyle`，无默认值）**、**`textFormat`（`string | ((it, raw) => string)`，无默认值）**、**`tipWidth`**、**`emptyRoadblock`**、**`className` / `style`** 等列表与容器外观字段继承自 `ListProps` 并透传底层 `TiList`（`TiList` 根 class 合并规则以 `TiList` 实现为准，具体见 [ti-list](ti-list.md)）。

### 回调

- **`getNodeId` / `getParntNodeId`（函数形态时）**：在构建层级（`_gen_hierarchy`）时调用，返回 `TableRowID`（函数形态签名 `(data: Vars) => TableRowID | undefined`；注意这是树 ID 回调，不是表格 `getId` 的 `(data, index)` 签名）。
- **`isLeafNode`（函数形态时）**：建树 DFS 时以 `{ ...hie, data }` 为参数调用，返回 `boolean`。
- **`getRowIcon`（函数形态时）**：由 `TiList` 内部 `useRowIndent` 在渲染行图标时调用（`RowIconGetterPayload` 含 `rowId`、`rowStatus`、`rawData`、`rowIndent`、`rowIcon`）。

### 嵌套

- **`head` / `tail`（`TextFragment`）**：继承自 `ListProps` 并留在 `ListProps` 里透传给 `TiList`，对应首尾扩展区；`TiTree` 模板本身不写 `<slot>` 转发，父组件向 `TiTree` 传同名 `slot` 会作为 attrs/slots fallthrough 落到单根 `TiList` 上由 `TiList` 的同名 `<slot>` 接收（Vue 单组件根自动透传 slots 规则）。
- **行内**：行首依次为缩进占位、展开指示图标（`v-html`）、（按条件显示的）勾选标记、图标与文字，由 `TiList` 渲染。

### 事件

- **`select`**（`TreeEmitter` 声明）：底层 `TiList` 发出 `select` 后，组件内部 `onRowSelect` 可能先处理 `autoOpen`，然后向外重新 `emit('select', re)`。载荷 `re` 为 `TreeSelectEmitInfo`：
  - 基础字段来自列表选区：`currentId`、`checkedIds`（ID 数组）、`current`（当前行原始数据引用）、`checked`（勾选行原始数据数组）、`index`、`oldCurrentId`、`oldCheckedIds` 等；列表的 `current`/`checked` 基于传入 `TiList` 的扁平化节点数据（浅拷贝去 `children`）。
  - 扩展字段 `path`：`getAncestorNodes(id)` 结果——`TreeNode[]` 链，**包含当前节点自身**（源码 `getAncestorNodes` 默认 `includeSelf = true`），按根到当前节点顺序排列，虚拟根因不在 `nodes` 数据表中自动跳过；注意源码 `getAxis` 用 `while (hie.parentId)` 真值判断，若某层父节点 ID 恰好为数字 `0`，该链会在 `0` 处停止向上拼接（树本身构建使用 `_.isNil` 不受影响）。
  - 扩展字段 `currentNode`：`getNode(id)` 返回的 `TreeNode`（`{ id, index, depth, parentId?, children?, leaf?, data }`，**原始字段放在 `.data` 下**，不是平铺在顶层）。
  - 扩展字段 `checkedNodes` 当前实现缺陷提醒：源码写的是 `getNodes(...payload.checkedIds.keys())`，而 `payload.checkedIds` 是 ID **数组**，数组 `.keys()` 返回的是下标迭代器 `0, 1, ...` 而非勾选 ID！因此 `checkedNodes` 里取出的是「ID 等于 `0,1,...` 下标」的节点（或空数组），**不是勾选节点的正确列表**。需要勾选数据时请用同一载荷里正确的 `checked`（原始数据数组）或 `checkedIds`（ID 数组）。当前版本为保持回调载荷既有行为不偷改该字段。
- **`open`**（`TreeEmitter` 声明）：底层列表双击某项（`TiList` 对行 `@dblclick.left` 发出 `open`）时，`onRowOpen` 按 `payload.value`（列表项 ID）查 `getNode` 后向外 `emit('open', node)`。载荷为该节点的 **`TreeNode` 包装对象**（行数据字段在 `node.data` 里；若因自定义 `getId` 与 `getNodeId` 不一致查不到节点，非空断言在运行期会传出 `undefined`）。
- **`toggle:status`**（未在 `TreeEmitter` 声明，属运行期 fallthrough）：`TreeEmitter` 只声明 `'select'|'open'`。点击 `TiList` 行首展开图标发 `toggle:status`：既触发 `TiTree` 内部 `onToggleRowStatus` 切换 `_node_status`，又因你的监听器未被声明为 emit 而作为 fallthrough 合到单根 `TiList` 上**同步触发一次**。载荷 `{ id, currentStatus }` 中 `currentStatus` 是切换前状态；类型声明不含此事件，推导与运行透传不一致。

> `CommonProps` 与列表通用参数概念见 [共享 Props](../../10.concepts/02-common-props.md) 与 [TiList](ti-list.md)。

## 更多例子

下面覆盖该组件 5 种典型配置模式。扁平 `data` 不机械截前 2 行，而按演示最小完整性保留 `pid` 引用闭合的代表层级子集，`getRowIcon` 等被演示字段原样保留；每组 JSON 与 XML 字段和值严格等价，完整数据与源配置见各小节末尾源码指针。

### 简单树（`simple`）

**JSON 配置**

```json
{
  "className": "fit-parent",
  "size": "t",
  "borderStyle": "dotted",
  "isNodeOpen": 5,
  "autoOpen": 1,
  "data": [{"id":0,"text":"I am Root"},{"id":1,"text":"I am Child 1","pid":0},{"id":3,"text":"I am Child 3","pid":1}]
}
```

**Vue 标签**

```xml
<TiTree
  class-name="fit-parent"
  size="t"
  border-style="dotted"
  :is-node-open="5"
  :auto-open="1"
  :data='[{"id":0,"text":"I am Root"},{"id":1,"text":"I am Child 1","pid":0},{"id":3,"text":"I am Child 3","pid":1}]' />
```

保留源例 14 个节点中根 `id=0` → 子 `id=1`（`pid=0`）→ 孙 `id=3`（`pid=1`）三层共 3 个节点，演示多级展开且父引用完整。

> 文档为精简示意（data 保留源例中父子闭合的 3 层代表节点）；完整数据与源配置见源码 `src/lib/view/tree/example/ex-tree-simple.ts`（exampleProps key：`simple`）。

### 带图标树（`with_icon`）

**JSON 配置**

```json
{
  "className": "fit-parent",
  "size": "b",
  "borderStyle": "dotted",
  "isNodeOpen": 5,
  "getRowIcon": [["fas-folder-open",{"rowStatus":"open","rowIndent":0}],["fas-folder",{"rowStatus":"closed","rowIndent":0,"rowIcon":"[BLANK]"}]],
  "data": [{"id":1,"text":"Mammal","icon":"fas-cake"},{"id":11,"text":"DOG","icon":"fas-dog","pid":1},{"id":12,"text":"CAT","icon":"fas-cat","pid":1}]
}
```

**Vue 标签**

```xml
<TiTree
  class-name="fit-parent"
  size="b"
  border-style="dotted"
  :is-node-open="5"
  :get-row-icon='[["fas-folder-open",{"rowStatus":"open","rowIndent":0}],["fas-folder",{"rowStatus":"closed","rowIndent":0,"rowIcon":"[BLANK]"}]]'
  :data='[{"id":1,"text":"Mammal","icon":"fas-cake"},{"id":11,"text":"DOG","icon":"fas-dog","pid":1},{"id":12,"text":"CAT","icon":"fas-cat","pid":1}]' />
```

> 文档为精简示意（data 保留 1 个父节点与 2 个子节点（保留 icon 与 getRowIcon））；完整数据与源配置见源码 `src/lib/view/tree/example/ex-tree-with-icon.ts`（exampleProps key：`with_icon`）。

### 带备注树（`with_tip`）

**JSON 配置**

```json
{
  "className": "fit-parent",
  "size": "m",
  "borderStyle": "dotted",
  "isNodeOpen": 5,
  "data": [{"id":1,"text":"Mammal","tip":"Mammals love nature"},{"id":11,"text":"DOG","icon":"fas-dog","pid":1,"tip":"Dog is very loyal"}]
}
```

**Vue 标签**

```xml
<TiTree
  class-name="fit-parent"
  size="m"
  border-style="dotted"
  :is-node-open="5"
  :data='[{"id":1,"text":"Mammal","tip":"Mammals love nature"},{"id":11,"text":"DOG","icon":"fas-dog","pid":1,"tip":"Dog is very loyal"}]' />
```

源例 `tip` 由 `createLightChance()` 在模块加载时随机生成（`ex-tree-with-tip.ts:6,16-27`），文档保留父子闭合的 `id=1`（Mammal）与 `id=11`（DOG）两个代表节点，并参照同源 `ex-tree-multi-with-tip.ts` 中对应 `id=1`/`id=11` 的真实文案补入固定示意 `tip`（`Mammals love nature`、`Dog is very loyal`）以便稳定复现。

> 文档为精简示意（data 保留父子闭合的 2 个代表节点；源例 tip 由随机函数生成，文档保留固定示意 tip 文案以便稳定复现）；完整数据与源配置见源码 `src/lib/view/tree/example/ex-tree-with-tip.ts`（exampleProps key：`with_tip`）。
### 多选带图标（`multi_with_icon`）

**JSON 配置**

```json
{
  "className": "fit-parent",
  "size": "s",
  "multi": true,
  "showChecker": true,
  "canCheckItem": {"pid":"![BLANK]"},
  "checkedIds": {"12":true},
  "borderStyle": "dotted",
  "isNodeOpen": 5,
  "getRowIcon": [["fas-folder-open",{"rowStatus":"open","rowIndent":0}],["fas-folder",{"rowStatus":"closed","rowIndent":0,"rowIcon":"[BLANK]"}]],
  "data": [{"id":1,"text":"Mammal","icon":"fas-cake"},{"id":11,"text":"DOG","icon":"fas-dog","pid":1},{"id":12,"text":"CAT","icon":"fas-cat","pid":1}]
}
```

**Vue 标签**

```xml
<TiTree
  class-name="fit-parent"
  size="s"
  :multi="true"
  :show-checker="true"
  :can-check-item='{"pid":"![BLANK]"}'
  :checked-ids='{"12":true}'
  border-style="dotted"
  :is-node-open="5"
  :get-row-icon='[["fas-folder-open",{"rowStatus":"open","rowIndent":0}],["fas-folder",{"rowStatus":"closed","rowIndent":0,"rowIcon":"[BLANK]"}]]'
  :data='[{"id":1,"text":"Mammal","icon":"fas-cake"},{"id":11,"text":"DOG","icon":"fas-dog","pid":1},{"id":12,"text":"CAT","icon":"fas-cat","pid":1}]' />
```

保留父节点 `id=1` 与子节点 `id=11`、`id=12`，使 `checkedIds` 中的 `12`（源例第 18 行）仍在候选内且 `canCheckItem` 有命中与不命中的对照行。

> 文档为精简示意（data 保留父子闭合且含勾选初值 id=12 的 3 个节点）；完整数据与源配置见源码 `src/lib/view/tree/example/ex-tree-multi-with-icon.ts`（exampleProps key：`multi_with_icon`）。

### 多选带备注（`multi_with_tip`）

**JSON 配置**

```json
{
  "className": "fit-parent",
  "size": "s",
  "multi": true,
  "showChecker": true,
  "canCheckItem": {"pid":"![BLANK]"},
  "checkedIds": {"12":true},
  "borderStyle": "dotted",
  "isNodeOpen": 5,
  "getRowIcon": [["fas-folder-open",{"rowStatus":"open","rowIndent":0}],["fas-folder",{"rowStatus":"closed","rowIndent":0,"rowIcon":"[BLANK]"}]],
  "data": [{"id":1,"text":"Mammal","icon":"fas-cake","tip":"Mammals love nature"},{"id":11,"text":"DOG","icon":"fas-dog","pid":1,"tip":"Dog is very loyal"},{"id":12,"text":"CAT","icon":"fas-cat","pid":1,"tip":"Cat enjoys calm moments"}]
}
```

**Vue 标签**

```xml
<TiTree
  class-name="fit-parent"
  size="s"
  :multi="true"
  :show-checker="true"
  :can-check-item='{"pid":"![BLANK]"}'
  :checked-ids='{"12":true}'
  border-style="dotted"
  :is-node-open="5"
  :get-row-icon='[["fas-folder-open",{"rowStatus":"open","rowIndent":0}],["fas-folder",{"rowStatus":"closed","rowIndent":0,"rowIcon":"[BLANK]"}]]'
  :data='[{"id":1,"text":"Mammal","icon":"fas-cake","tip":"Mammals love nature"},{"id":11,"text":"DOG","icon":"fas-dog","pid":1,"tip":"Dog is very loyal"},{"id":12,"text":"CAT","icon":"fas-cat","pid":1,"tip":"Cat enjoys calm moments"}]' />
```

> 文档为精简示意（data 保留含勾选初值 id=12 的 3 个带 tip 节点）；完整数据与源配置见源码 `src/lib/view/tree/example/ex-tree-multi-with-tip.ts`（exampleProps key：`multi_with_tip`）。

## 总结

`TiTree` 适合层级折叠的列表选择：支持扁平数组（默认 `id ?? value` 与 `parentId ?? pid` 回退）或单个嵌套根对象（`childrenKey`），展开状态由内部 `_node_status` 驱动并真正生效在 `TiList` 缩进与 `toggle:status` 行首图标上。选择/打开事件载荷里的节点信息是 `TreeNode`（业务字段在 `.data`），`path` 默认含自身且不含虚根；`checkedNodes` 当前存在数组 `.keys()` 取下标的缺陷，取勾选行请用 `checked`。
## 延伸阅读

- **源码入口**
  - `src/lib/view/tree/ti-tree-index.ts` —— 注册表信息与 5 个示例引用。
  - `src/lib/view/tree/ti-tree-types.ts` —— `TreeProps`、`TreeEmitter`、`TreeSelectEmitInfo`。
  - `src/lib/view/tree/TiTree.vue` —— 建树、展开状态与向 `TiList` 投递扁平化数据。
  - `src/lib/view/tree/example/` —— 5 个注册示例源码目录。
- **相关文档**
  - 底层列表：[ti-list](ti-list.md)。
  - 树状多列表格：[ti-tree-table](ti-tree-table.md)。
  - 树数据特性（唯一机制定义）：[use-tree-data](../../40.features/interaction/use-tree-data.md)。
  - 行缩进与行图标机制：[use-row-indent](../../40.features/interaction/use-row-indent.md)。
