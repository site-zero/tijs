---
title: use-tree-data 树型数据组织
keywords: [hook, useTreeData, use-tree-data, 树, 树形数据, buildTree, flatten, walkDFS, 祖先, 虚拟根节点, childrenKey]
status: draft
---

# `use-tree-data` 树型数据组织

## 解决什么问题

`useTreeData` 把扁平数组（`Vars[]`，按父 ID 归纳）或单个嵌套根对象（非数组 `Vars`）组织成可展开折叠、可深度优先遍历、可扁平化渲染的内存树模型（`src/lib/_features/use-tree-data.ts:63-1007`）。它内部维护 `nodes` 数据表、父子层级索引 `hie`（存子节点 ID 数组）与共享的 `nodeStatus` Map（节点 `'open' | 'closed'` 状态），并提供虚拟根节点机制处理多棵顶层树或单根挂载。

> **关键修复与契约（先读 `H35` / `T04-F04`）**：本任务已修复 `buildTreeFromRoot` 内部 `_build_node` 的 `sub_ids` 未初始化缺陷（`src/lib/_features/use-tree-data.ts:910,915`，由 `undefined` 改为 `[]` 并去掉非空断言写入）。**修复前**，非数组嵌套根输入只要某个节点带非空 `children`，就会在 `_tree.value = re` 提交前抛 `TypeError: Cannot read properties of undefined (reading 'push')`；**修复后**，非数组嵌套根（每个节点有 `id` 或 `value`，`children` 为同构子数组或缺省）可正常建树并提交到内部状态。扁平数组输入走 `buildTreeFromList`，源码 0 改动，legacy 行为完全不变。

## 适用组件

- **`TiTree`**：`src/lib/view/tree/TiTree.vue:59` 直接调用 `useTreeData`；`TreeProps` 公开继承 `TreeDataProps`（`ti-tree-types.ts:17`）。在 `TiTree` 上可传 `childrenKey` 等 `TreeDataProps` 公开字段（以 `TreeProps` 声明为准）。
- **`TiTreeTable`**：`src/lib/view/tree-table/TiTreeTable.vue:57` 在 `computed` 中直接调用 `useTreeData`；`TreeTableProps` 继承 `TreeDataProps`（`ti-tree-table-types.ts:9`）。
  - 组件层说明：`TiTreeTable` 向用户展示「扁平数组按 `parentId`/`pid` 组织」与「嵌套 `children`」的取舍，公开契约由 `TreeDataProps` 与 `useTreeData` 决定；组件用法见 [ti-tree](../../30.components/view/ti-tree.md) 与 [ti-tree-table](../../30.components/view/ti-tree-table.md)，机制事实以本页为准。
  - `TiTreeTable` **不消费 `useRowIndent`**（行缩进 hook 只在 `TiList.vue:56` 调用，`TableProps` 不含 `RowIndentProps`），树形展开状态由 `nodeStatus` 驱动，不要与 `rowStauts` 混淆——尽管 `useTreeData` 支持把外部同一个 `Map` 传进来共享状态（见下）。
- 也可在任何非组件代码（Store、数据预处理函数、纯 Node 脚本）里直接调用 `useTreeData`；示例 B21/B22 就在纯函数里用 `reactive(new Map())` 驱动。

## 输入 Props

`useTreeData(props: TreeDataProps, nodeStatus: Map<TableRowID, 'open' | 'closed'>)`（`TreeDataProps` 见 `src/lib/_features/use-tree-data.ts:63-135`）：

- `childrenKey?: string`：嵌套数据子数组字段名，默认 `'children'`（内部访问写作 `hie.children` 逻辑，实际字段名由该键决定；`nodes` 中存的数据会 omit 掉 `childrenKey` 键，避免数据表里循环嵌套）。
- `getNodeId?: ...`：节点 ID 提取规则；**默认取 `id ?? value`**（`getNodeId` 定义 `:234-242`）。节点数据必须能解析出合法 `TableRowID`（`string`/`number` 等合法行 ID），否则 `_gen_hierarchy` 会抛 `Error('Can not get ID from data')`（`:953-971`）。
- `getParntNodeId?: ...`：父节点 ID 提取规则（注意公开类型与属性名源码拼写是 **`getParntNodeId`**，少一个 `e`，不能写成 `getParentNodeId`）；**默认取 `parentId ?? pid`**（`:245-253`）。扁平数组建树时使用。
- `isNodeOpen?: ...`（如数字 `1`/`2` 或 Match 规则）：编译在 `:269-280`。数字阈值表示深度打开层级（示例实测：`isNodeOpen: 1` 在 `depth < 1` 时打开，即根 `depth 0` 打开、子 `depth 1` 关闭；`isNodeOpen: 2` 则 `depth 0` 与 `depth 1` 都打开）。若传 Match 规则，匹配的是编译后的 **`TreeNode`**（含节点元信息的对象），而不是裸业务原始数据行。
- `isLeafNode?: ...`（`:256-266`）：缺省按 `hie.children`（即有无子节点数组/子项）判定叶子；若自定义 Match 规则，测试对象同样是树节点语义而非原始扁平记录（`:256-266`）。
- 第 2 个参数 `nodeStatus`（源码形参名 `_node_status`，类型 `Map<TableRowID, 'open' | 'closed'>`）：**必传参数**，由调用方传入（Vue 中通常 `reactive(new Map())`），hook 不自建该 Map（省略时 TypeScript 报参数不足，运行时内部读写该参数也会抛 TypeError）；树节点开关状态直接读写该 Map。这就是树组件行展开状态可与外部共享的入口。

## 返回值 API

`useTreeData` 返回对象共 19 个键（`src/lib/_features/use-tree-data.ts:976-1007`）。注意 hook **不直接暴露 `rootId` 属性**，但有以下公开方法/属性（按 `:976-1007` 与实现核对）：

- 建树入口：
  - `buildTree(input: Vars | Vars[])`：单一签名（`src/lib/_features/use-tree-data.ts:721`，非重载）；`_.isArray` 为真（数组）一律走 `buildTreeFromList` 扁平分支（`:814-883`，按父 ID 归纳，不读取嵌套 `children`，嵌套 `children` 会被 omit），仅非数组根对象走 `buildTreeFromRoot`（`:896-943`）。不支持把「嵌套根对象数组」当作森林/多根嵌套输入直接传给 `buildTree`（多根场景应传扁平数组，或自行取单根非数组对象）。
  - 内部/底层也涉及 `buildTreeFromList`、`buildTreeFromRoot` 流程（公开返回方法以 `:976-1007` 列出的 19 键为准，示例与测试只依赖已导出公开方法）。`buildTree` 内部 `buildTree` 步骤（`:721-757`）会 DFS 回写每个节点的 `leaf` 标志，并把叶子的 `children` 置为 `undefined`（`:743-749`）——所以传进来的空 `children: []` 叶子节点构建后 `children` 变成 `undefined`（与修复前一致）。
- 节点开关与状态（状态 Map 即第 2 参的 `nodeStatus`）：
  - `toggleNodeStatus(id)`（`:320-330`）：翻转开/关，但**仅当该 id 在状态 Map 中已有状态项时才翻转；若状态为 nil 则直接 return**（因此示例先 `resetNodeStatus` 初始化再 `toggleNodeStatus`）。虚拟根状态在 `tidyNodeStatus` 中会被清理（见下）。
  - `setNodeStatus(id, status, depth?)`（`:332-350`）：设置节点状态，可选深度参数 `depth` 是**相对层数**——`max_depth = current.depth + depth`（相对当前节点往下 `depth` 层生效，不是绝对树深度）。
  - `resetNodeStatus(options)`（`:764-788`）：**`options` 参数必填**（内部直接解构 `options`，省略会抛 TypeError）；只写**非叶节点**的状态。传 `{ force: true }` 时会 `clear()` 清空整个外部状态 Map 再按 `isNodeOpen` 重新写入。现状细节：函数内 `options` 中的 `tree` 子选项在 `:767` **未传给 `walkDFS`**（存在该接线缺口，传 `tree` 过滤范围不会按预期裁剪遍历）。
  - `tidyNodeStatus()`（`:703-711`）：按 `nodes` 表中 `hasNode` 检查清理状态 Map 里的无效键——**不在 `nodes` 表里的键（包括虚拟根的 ID 键）会被删掉**。
  - `clear()`（`:355-361`）：清空树节点表/层级数据，但**不清除外部 `_node_status`（第 2 参 Map）里的开关记录**。`removeNode(id)`（`:363-381`）删除指定节点，但**不级联删除其后代节点**。
- 查询与遍历：
  - `getFlattenData(filter?)`（`:584-603`）：按 DFS 先序展开可见节点为数组。逻辑是**先把当前节点 push 进结果，再判断它是否 `open` 决定是否下钻子节点**——所以关闭的父节点自身仍然出现在结果里（示例 B21 根关闭子层时 `topRows` 为 `[1,2,3]`，节点 2 打开后变为 `[1,2,4,3]`），只有其后代不展开。使用自定义 filter 参数时需按函数签名使用第 3 个参数提供的收集/push 机制写入行（详见 `:584-603`）。
  - `getTreeIndents()`（`:613-629`）：返回 `Map`，键为节点 ID、值为树缩进层级；若存在虚拟根，虚拟根以**虚拟根 ID**（默认 `'%VIRTUAL-ROOT%'`，见 `:296` 与 `:626` `indents.set(hie.id, hie.depth - startDepth)`）作为**键**写入，其**缩进值才是 `-1`**（业务顶层节点缩进值为 `0`，如 B22 的 `indents` 为 `[0,1,2]`）。
  - `getTreeData(...)`（`:642-696`）：导出树结构数据。深拷贝节点数据；带 `'self'` 模式时不含 `children` 键（扁平记录形态）；若使用虚拟根导出，虚拟根节点的 `data` 为 `{ id: <内部树根 ID> }` 形态（内部根 ID 存于闭包 `tree.rootId`，hook 返回对象不直接暴露 `rootId` 属性，见 `:642-696` 实现细节）。
  - 祖先/子代/轴向查询与 DFS 遍历：`getAxis`（`:431-455`）、`getAncestorNodes`（`:457-470`）、`getAncestors`（`:472-483`）、`getChildren`（`:485-499`）、`walkDFS`（`:504-568`）。`walkDFS` 细节：只有方向为 `'down'` 时才下钻子节点（`:543`）；遍历中的 `'stop'` 分支通过在内部抛出特殊字符串再自行捕获来中止（`:538-540`），而参数/结构错误在 `:525,531,547` 抛真正的 `Error` 对象。补丁后缺省子节点的层级记录先记为 `hie.children = []`（`_gen_hierarchy` `:969`，叶子最终由 `buildTree` `:743-749` 归一为 `undefined`）；即使外部自定义 `isLeafNode` 把空子节点判成非叶，`walkDFS` 在 `:543-545` 检查 `!hie.leaf` 与 `if (!children)` 时因 `[]` 为 truthy 而不进 `:547-549` 的 `throw new Error('Non-leaf node must has children...')` 分支，随后 `for` 循环遍历空数组 0 次正常结束（探针实测 `NO_THROW`），与 §3.2 补丁后语义一致。

### 内部数据与术语约定（跨文档统一口径）

- **`nodes` 表**：按节点 ID 索引的数据映射，值是 omit 掉 `childrenKey` 后的节点数据（浅拷贝语义见源码），不含嵌套子数组。
- **层级 `hie` 结构**：节点 ID 到层级记录的映射，其 `children` 存的是**子节点 ID 数组**（不是子对象数组）；叶子节点 `hie.children` 或节点 `children` 在 `buildTree` 后归一为 `undefined`。
- **`virtual` 虚拟根**：当顶层有多个根节点或输入满足虚拟根条件时，树会挂一个内部虚拟根（`buildTreeFromList` 虚拟根条件见 `:869-882`，该过程不回写顶层节点的 `parentId`）。扁平建树遇到找不到父记录的孤儿行时会建占位父节点（`:856-863`），保证层级不断链。`buildTreeFromRoot` 走虚拟根分支时虚拟根的 `children` 为 `[]`（`:932-935`）。
- **`nodeStatus` / `_node_status`**：由调用方**必传传入**的 `Map<TableRowID, 'open' | 'closed'>`（hook 内部不自建该 Map）。与 `useRowIndent` 的 `rowStauts` 是**不同类型来源但同为 `Map<TableRowID, 'open'|'closed'>`** 的结构，若外部传同一个 Map 给两处需注意各自对虚拟根键（`tidyNodeStatus` 会删非 `nodes` 键）的清理规则不同。

## 配合使用

先展示**非数组嵌套根**输入（修复后的核心场景）：`isNodeOpen: 1` 下 `resetNodeStatus({ force: true })` 只开根节点，根的下级 `id:2` 处于关闭态故孙节点 `4` 暂不可见；随后 `toggleNodeStatus(2)` 展开节点 2，结果从 `[1,2,3]` 变为 `[1,2,4,3]`（先序 DFS，节点 4 紧跟其父节点 2）：

```ts
import { reactive } from 'vue';
import { useTreeData } from '@site0/tijs';

// 非数组嵌套根对象：修复后可直接输入（每个节点需有 id 或 value，children 为同构节点数组或缺省）
export function demoTreeFromRoot() {
  const nodeStatus = reactive(new Map<string | number, 'open' | 'closed'>());
  const tree = useTreeData({ childrenKey: 'children', isNodeOpen: 1 }, nodeStatus);

  tree.buildTree({
    id: 1,
    text: '根',
    children: [
      { id: 2, text: '子A', children: [{ id: 4, text: '孙A1' }] },
      { id: 3, text: '子B' },
    ],
  });
  tree.resetNodeStatus({ force: true }); // 默认 isNodeOpen=1：depth<1 的根打开，子节点关闭

  const topRows = tree.getFlattenData().map((d) => d.id); // 关闭节点自身可见，其子孙不展开
  tree.toggleNodeStatus(2); // 展开节点 2（节点状态已初始化才能翻转）
  return { topRows, allVisibleAfterToggle: tree.getFlattenData().map((d) => d.id) };
}
```

再展示**扁平数组**输入（通过自定义 `getParntNodeId: 'pid'` 指定父键，`isNodeOpen: 2` 打开两层，顶层缩进 0、子 1、孙 2）：

```ts
import { reactive } from 'vue';
import { useTreeData } from '@site0/tijs';

// 扁平数组：默认父键 parentId ?? pid，节点 ID 默认 id ?? value
export function demoTreeFromList() {
  const nodeStatus = reactive(new Map<string | number, 'open' | 'closed'>());
  const tree = useTreeData({ getParntNodeId: 'pid', isNodeOpen: 2 }, nodeStatus);

  tree.buildTree([
    { id: 1, text: '根' },
    { id: 2, text: '子', pid: 1 },
    { id: 3, text: '孙', pid: 2 },
  ]);
  tree.resetNodeStatus({ force: true }); // isNodeOpen=2：depth 0 与 depth 1 都打开

  return {
    visibleIds: tree.getFlattenData().map((d) => d.id),
    indents: [tree.getTreeIndents().get(1), tree.getTreeIndents().get(2), tree.getTreeIndents().get(3)],
  };
}
```

两个示例都在纯 TS 中运行，不依赖 `.vue` 组件挂载；组件内用法与 `TiTree.vue:59` 一致（传入 `TreeDataProps` 子集与外部 `reactive` Map）。

## 注意事项

- **`toggleNodeStatus` 前必须初始化状态**：新建 Map 是空的，直接 `toggleNodeStatus(2)` 会因状态 nil 早退（`:320-330`）而看似「点击没反应」。先调 `resetNodeStatus({ force: true })`（或 `setNodeStatus`）写入初始状态后再翻转。
- **`resetNodeStatus` 必须传对象参数**：写 `tree.resetNodeStatus({ force: true })` 或 `{}`，不要写 `tree.resetNodeStatus()`（内部解构 `undefined` 会抛错）。`force: true` 会清空外部传入的整个 Map——若该 Map 还存有树以外的键会一并被清掉，共享 Map 时慎用 `force`。
- **`getParntNodeId` 拼写固定**：公开 API 类型与配置键名就是 `getParntNodeId`（少 `e`）。为兼容既有用户代码与类型，本任务不改这个公开拼写。
- **ID 键优先级**：节点 ID 默认 `id ?? value`，父 ID 默认 `parentId ?? pid`——同时存在 `parentId` 和 `pid` 时优先 `parentId`（`??` 仅在 null/undefined 时回退，`0` 不会被跳过）。嵌套根模式下每个节点同样要求 `id` 或 `value` 能解析出合法 ID（`_gen_hierarchy` `:953-971`）。
- **自定义 `isNodeOpen` 的测试对象**：Match 规则作用于内部编译后的节点对象（`:269-280`），写条件键时按节点字段而非随意猜测裸数据嵌套路径。
- **兼容性保证**：本次唯一源码改动仅将 `sub_ids` 初始化为 `[]` 并去掉 `sub_ids!.push` 的非空断言（`:910,915`），公开 19 个返回键、函数签名、`TreeDataProps` 类型与 `buildTreeFromList` 扁平数组路径全部零变更。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-tree-data.ts`
  - `src/lib/view/tree/TiTree.vue`
  - `src/lib/view/tree-table/TiTreeTable.vue`
- **相关文档**
  - [use-row-indent 行缩进与展开图标](use-row-indent.md)
  - [use-selectable 列表选区](use-selectable.md)
  - [TiTree 树](../../30.components/view/ti-tree.md)
  - [TiTreeTable 树状表格](../../30.components/view/ti-tree-table.md)
