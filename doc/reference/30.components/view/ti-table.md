---
title: TiTable 表格
keywords: [表格, table, TiTable, 数据表, 列定义, 可编辑表格, 虚拟滚动, 视图]
status: draft
---

# TiTable 表格

## 介绍

`TiTable` 是视图类（`VIEW`）的多列数据表格，源码目录 `src/lib/view/table/`。它通过 `columns` 声明列、`data` 传入行数据，组合了选区（当前行 / 勾选行）、单元格激活编辑、列宽拖拽、行号与勾选标记列、空态占位，以及基于行渲染标记的大列表裁剪机制。

列定义每列最少给 `name`（对应行数据字段名）；展示态默认用 `defaultCellComType`（源码兜底 `"TiLabel"`），激活编辑态用 `defaultCellActivatedComType` 或列上的 `activatedComType`（常配 `"TiInput"`）。

使用时需要注意：

- 大数据（示例含 1000 / 10000 行）靠虚拟滚动支撑；`rowMinHeight`（默认 32px）是滚动渲染区计算的关键，不指定则无法正确虚拟滚动；可视窗口裁剪口径、`lineMarkers` 标记与行高回退规则详见 [use-large-scrolling](../../40.features/interaction/use-large-scrolling.md)。
- **它不是固定窗口 DOM 数量组件**：模板对 `TableData` 全量做 `v-for`，未进入渲染标记的行也会生成一个占位 `<div class="virtual-row">`；已经标成渲染的 `TableRow` 在当前数据周期内会**累计保留**，滚离视口不会销毁（详见「虚拟滚动与边界」）。
- 空数据（`TableData.length === 0`）渲染内置 `TiRoadblock`（默认文案 `i18n:empty-data`），可用 `emptyRoadblock` 覆盖。

### 虚拟滚动与窗口边界

内部状态 `scrolling` 初始为 `viewport.height = 0`、`cacheZoneHeight = 600`（固定缓存区高度，单位 px）、`lineHeights = []`、`lineMarkers = []`。`useLargeScrolling` 的计算规则如下：

1. `viewport.height` 为 `0`（尚未测量出主体高度）时直接返回恒 `false` 的判断函数，**不修改 `lineMarkers`**，此时所有行渲染为 `.virtual-row` 占位。
2. 逻辑渲染区范围为 `[lrzStart, lrzEnd]`：`lrzStart = Math.max(scrollTop - cacheZoneHeight, 0)`，`lrzEnd = scrollTop + viewport.height + cacheZoneHeight`。
3. 按行累加高度：`rowHeight = lineHeights[i] ?? defaultLineHeight`（注意是 `??`：若某行 `lineHeights[i]` 被写成 `0`，会按 `0` 参与累加而不是回退默认行高；正常挂载后 `lineHeights[i]` 写入的是实测单元格高度 + `rowGap`）。`sumHeight` 是包含当前行在内的**累计底边坐标**。
4. 仅当 `lineMarkers[i]` 为 falsy（`0` 或 `undefined`）时才写标记：满足 `sumHeight >= lrzStart && sumHeight <= lrzEnd` 写 `1`，否则写 `0`（两端都是 `<=` / `>=` 闭区间比较的是底边坐标，底边刚好等于边界的行被标记；底边超出 `lrzEnd` 的行本轮不标 `1`）。返回的判断函数是 `lineMarkers[i] > 0`。
5. **标记黏性**：一旦某行 `lineMarkers[i]` 被写成 `1`，后续滚动离开逻辑渲染区也**不会清回 `0`**——访问过的行在当前数据周期内持续渲染完整 `TableRow` 子树，内存与 DOM 成本随累计访问行数增长。只有在 `props.data` 的深度 watch（`{ deep: true }`，因此行内字段原地修改也会触发）触发时，`lineMarkers` 与 `lineHeights` 才被整体重置并重新测量。因此大数据编辑场景仍需自行关注重渲染与 DOM 规模，不能把机制理解成恒定窗口回收。

## 例子

### JSON 配置

```json
{
  "className": "fit-parent as-zebra",
  "data": [{"id":"r1","name":"张三","age":32},{"id":"r2","name":"李四","age":45}],
  "columns": [{"name":"id","width":120},{"name":"name"},{"name":"age"}]
}
```

### Vue 标签调用

```xml
<TiTable class="fit-parent as-zebra" :data="rows" :columns="columns" @select="onSelect" @cell-open="onCellOpen" @row-change="onRowChange" />
```

示例中 `rows` 对应 JSON 里的 `data` 行数组，`columns` 对应 `columns` 数组；`onSelect` 等监听器函数由宿主定义。

## 控件参数

### 数据

- **`columns`（`ColumnRefer[]`，必填）**：每项为字符串列名、`[name, 覆盖]` 元组或列对象（常用 `name/title/titleAlign/width/candidate/type/comType/comConf/activatedComType/activatedComConf/readonly/disabled/transformer/serializer`）。`uniqKey` 默认取 `name`（自定义优先），链接映射按它索引。字符串/元组引用查全局 `useObjColumns()` 注册表（宿主须先 `addColumn`/`addColumnIfNoExists` 注册），未注册抛 `Fail to found column [...]`；纯对象直接合并。
- **`data`（`Vars[]`，默认 `[]`）**：行数据数组。注意内部默认 `getId` 为 `"id"`，行没有 `id` 字段时行 ID 回退为 `` `row-${index}` ``（可通过 `getId` 改）。
- **`vars`（`Vars`，无默认值）**：单元格 `transformer` / `comConf` 动态上下文里注入的 `$vars` 及转换上下文变量。
- **`currentId` / `checkedIds`**：受控选区输入（`currentId` 为行 ID；`checkedIds` 支持 `Record` / `Map` / 数组形式由选择特性解析）。选区内部维护在组件 `selection` 中，变化通过 `select` 事件通知，不会自动把结果写回父组件对象，需要双向同步时由宿主在 `select` 中回写。
- **`keepColumns`（`KeepInfo`，无默认值）**：列宽与显示列持久化配置（含 `keepAt` 存储键）；挂载及 `keepColumns` 变化时读取本地记录。
- **`getRowType`（`GetDataLogicTypeOptions`，无默认值）**：按行数据计算逻辑状态色。底层经 `use-table.ts` 直接调用 `useDataLogicType` 计算每行 `type`，行单元格挂上 `is-<type>` 类；字段语法与规则见 [use-data-logic-type](../../40.features/value/use-data-logic-type.md)。

### 行为

- **`editable`（`boolean`，默认 `true`）**：表格整体是否允许激活单元格编辑控件；`rowEditable` 显式传入时优先于它逐行判断。
- **`rowEditable`（`TableRowEditable`，无默认值）**：按行判定可编辑性（`(data, index) => boolean` 函数或 `TiMatch` 条件）。
- **`showRowIndex`（`boolean`，默认 `true`）**：是否在行首标记格显示行号。
- **`showChecker`（`boolean`，默认 `true`）**：是否在行首标记格显示勾选框。
- **`canSelect`（`boolean`，默认 `true`）**：是否允许点选（来自 `SelectableProps` 并透传内部选择逻辑）。
- **`multi`（`boolean`，默认 `true`）**：是否多选（`withDefaults` 默认 `true`，不是单选）。
- **`canHover`（`boolean`，默认 `true`）**：是否启用行/格 hover 类。
- **`columnResizable`（`boolean`，默认 `true`）**：是否启用列宽拖拽（`TiTable.vue` 的 `withDefaults` 为 `true`；`ti-table-types.ts` 注释里写的 `@default false` 已过时）。隐藏表头后表头控制柄不可见。
- **`columnResizeInTime`（`boolean | number`，默认 `25`）**：拖拽列宽过程中是否实时重排。布尔值直接决定；数字表示当 `data.length <= n` 时实时更新（`use-table.ts` 比较符为 `<=`；若绕过 `withDefaults` 直接调 `useTable`，代码回退值为 `50`）。
- **`showHeader`（`boolean`，默认 `true`）**：是否渲染表头行。
- **`changeMode`（`"diff" | "all"`，默认 `diff`）**：决定 `row-change.changed` 的内容形态，**只支持这两个值**（`use-field-change.ts` 注释里提到的 `pair` 明值对数组模式并未实现）：
  - `diff`：`mergeFieldChanges(changes, {})`，`changed` 只含本次触发字段与成功应用的 `linkFields` 联动字段（`{ [fieldName]: value }` 普通对象）。
  - `all`：`mergeFieldChanges(changes, oldRowData)`，深拷贝原行数据后合入上述改动，得到**合并后的整行对象**。
  - 运行时 `changed` 都是普通对象；TS 类型 `TableRowChanagePayload.changed` 仍写成 `Vars | FieldChange[]` 是类型声明偏宽，当前实现不会发出数组形态。`changeMode` 在初始化 `useFieldChange` 时一次性读入，挂载后替换该 Prop 不会重建内部实例。
- **`linkFields`（`Record<string, LinkFieldLoader<TableStrictColumn>>`，无默认值）**：字段联动表。键为触发列的 `uniqKey`（字符串列名场景即列 `name`），值为异步函数 `(value, data, field) => Promise<LinkFieldChange[] | undefined>`：
  - `value` 是新值，`field` 是触发列的字段定义；**`data` 是改动前的原行数据引用**（不是已合入新值的草稿行）。
  - 返回的每项包含 `name`、`value`（以及可选 `oldVal` / `uniqKey`）；`uniqKey` 缺省按 `getFieldUniqKey(name)` 计算。
  - 联动字段必须能在**初始可见非 `candidate` 列快照**的字段映射里找到（`TableColumns` 过滤了 `candidate: true` 列；`TiTable` 调 `useFieldChange` 时未传 `allowUndefinedFields` 与 `makeVirtualField`，找不到的联动项会被静默跳过）。因此写联动示例时应保证目标列已在 `columns` 中且非 `candidate`。
  - 与 `changeMode` 一样，`linkFields` 对象引用在初始化时捕获：修改同一对象的键可被读取，但挂载后把 `props.linkFields` 整个替换成新对象不会生效。
- **`canChangeSelection`（`(next, old) => boolean`，无默认值）**：选区变化前拦截；返回 `false` 阻止本次切换。在 `fuse` 之前执行。
- **`fuse`（`string | boolean`，无默认值）**：切换选区前触发的保险丝（`useFuse`）。传 `true` 使用默认键，异步结果 `fired === false` 时才继续选区与 `select` 事件。
- **`getId`（`string | ((data, index) => TableRowID)`，默认 `"id"`）**：取行 ID 方式；字符串走 `_.get`，取不到值时回退 `` `${dftIdPrefix ?? 'row'}-${index}` ``。
- **选择能力继承参数（`SelectableProps`，由 `use-table.ts` 直接调用 `useSelectable` 生效，机制见 [use-selectable](../../40.features/interaction/use-selectable.md)）**：
- `autoPickCurrent`（`boolean`，`TiTable` `withDefaults` 默认 `true`）：勾选后若勾选集非空而 `currentId` 不在其中，自动把 `currentId` 回填为本次勾选行（否则首个勾选键）；传 `false` 关闭。
- `minChecked` / `maxChecked`（`number`，无默认值）：在点选/勾选触发的 `clampSelect` 中限制勾选数下限/上限（要求已有操作锚点，挂载时不会无条件补满；多选不足先恢复锚点再从头补齐、超限优先裁非本次操作项；单选仅在 `minChecked>0` 且勾选为空时保底回选）。
- `canSelectItem` / `canCheckItem`（`Vars | Vars[] | CanItemMatch`，无默认值）：按行判定可否点选/勾选；传函数时入参为行项，非函数经 `Match.parse` 匹配行数据；`canSelectItem` 未配置时回退 `canSelect`。
- `dftIdPrefix`（`string`，缺省 `'row'`）：`getId` 取不到行 `id` 时的回退 ID 前缀 `` `${dftIdPrefix ?? 'row'}-${index}` ``。

`FieldChangeProps` 里的 `allowUndefinedFields`、`blockInvalid`、`makeVirtualField` 虽在 `TableProps` 交叉类型中继承，但 `TiTable.vue` 构造 `useFieldChange` 时只传了 `changeMode` 和 `linkFields` 两个字段，这三个开关在表格行编辑链上**不会被透传生效**（故不在此列为表格可用配置）。

### 外观

- **`mainFontSize`（`AspectSize`，无默认值）**：表格主体字号，经 `toAspectFontSize` 转成 `font-size`；缺省继承父元素。
- **`mainScrollMode`（`"cover" | "stretch"`，默认 `"cover"`）**：主体布局与滚动策略，渲染为 `<main>` 的 `scroll-mode` 属性；`cover` 需容器有明确宽高才滚动显示。
- **`rowGap`（`number`，默认 `1`）**：行间距（px），同时计入行高累计与 `grid-auto-rows` 的 `minmax(rowMinHeight - rowGap, auto)` 计算。
- **`colGap`（`number`，默认 `1`）**：列间距（px），同时写入主体 CSS `column-gap`。
- **`rowMinHeight`（`number`，默认 `32`）**：行最小高度（px），是虚拟滚动初始默认行高与 `grid-auto-rows` 下限的来源。
- **`colDefaultWidth`（`number`，默认 `0`）**：列默认宽度；未给列宽时 `0` 或非正数在 `MainStyle` 里落为 `1fr`，字符串宽度按原样拼入。
- **`indentSize`（`string | number`，无默认值）**：`TableRow` 首列缩进块宽度计算参数（数字按 `indentSize * indent` px，字符串按 `calc(size * indent)`）。普通 `TiTable` 行 `indent` 恒为 `0`，所以单独使用时看不到缩进块。
- **`rightPadding`（`number | string`，无默认值）**：主体右侧留白；当 `columnResizable` 为真或 `rightPadding` 非空时写入 `paddingRight`（未给值默认 `"100px"`）。
- **`mainStyle`（`Vars`，无默认值）**：主体 `<main>` 的内联样式，与内部计算的 `grid-template-columns`、`grid-auto-rows`、间距合并（同名自定义键可被后面的网格/间距固定字段覆盖）。注意 `MainStyle` 直接 `_.assign` 且不经 `CssUtils.toStyle`，自定义尺寸值**须自带单位字符串**（如 `paddingLeft: '3px'`；传裸数字 `3` 会变成无单位 `'3'` 被 CSSOM 丢弃）。
- **`style`（`Vars`，无默认值）**：根 `<div class="ti-table">` 的内联样式，经 `TopStyle = computed(() => CssUtils.toStyle(props.style))` 绑定到顶层根节点（数值样式值如 `marginTop: 12` 会转为 `'12px'`，`opacity` 等无量纲键保留数值）。它与 `mainStyle` 作用层级不同。
- **`emptyRoadblock`（`RoadblockProps`，默认内置空态对象）**：空数据时内部 `TiRoadblock` 的配置，默认 `{ text: 'i18n:empty-data', mode: 'auto', layout: 'A', size: 's', opacity: 'shadowy', icon: 'zmdi-apps' }`。

### 回调

- **`defaultCellComType` / `defaultCellComConf`（`string` / `Vars`，默认 `"TiLabel"` / `{ className: 'is-nowrap' }`）**：列未指定 `comType` / `comConf` 时的展示态控件与配置。
- **`defaultCellActivatedComType` / `defaultCellActivatedComConf`（`string` / `Vars`，无默认值）**：列未指定 `activatedComType` / `activatedComConf` 时的激活态控件与配置。列上 `activatedComType: null` 可通过 `Util.fallback` 语义取消该列激活控件（见 `editable` 示例的 `id` 列）。
- **`cellReadonly` / `cellDisabled`（`TiMatch` 兼容类型，无默认值）**：列未写自己的 `readonly` / `disabled` 时的兜底条件，会编译为 `Match` 判断并在只读/禁用态阻止激活或值变更。

### 嵌套

- **`head` / `tail`（`TextFragment`）**：表格顶部 / 底部扩展区，默认渲染 `TiTextSnippet`，可用同名插槽 `<slot name="head">` / `<slot name="tail">` 整体替换；对应 `slot` 可用。
- **表头行首**：勾选 / 行号标记列（`ShowRowMarker = showChecker || showRowIndex` 为真时）内嵌一个 `TiActionBar`（`HeadMenu`）作为列显示与表头工具入口。
- **列单元格**：展示态 / 激活态控件由列配置经 `useFieldCom` 计算，布局由 `TableRow` 网格排布。

### 事件

`TableEmitter` 声明的标准 `emit` 事件共 5 个：

- **`select`**：选区变化时触发，载荷 `TableSelectEmitInfo`：`currentId`、`checkedIds`（数组）、`current`、`checked`（原始行数据数组）、`index`，以及可选 `colIndex`（行选为 `-1`，单元格选中为列下标）、`column`。未发生实际选区变化（`_.isEqual(oldSelection, newSelection)` 为真）或被 `canChangeSelection` / `fuse` 拦截时不发出。
- **`open`**：双击行首标记格、或点击当前激活行的行首打开指示图标时触发，载荷为该行的 `TableRowData`（`{ index, id, rawData, indent, type? }`）。双击数据单元格本身触发的是下面的 `cell-open`，不是 `open`。
- **`cell-open`**：**双击数据单元格**（`@dblclick.stop`）时触发（不是单击），载荷 `TableEventPayload`：`{ colUniqKey, rowIndex, event, row }`（`colUniqKey` 为该格 `uniqKey`，`row` 为 `TableRowData`）。
- **`row-change`**：单元格字段变更通过 `tidyValueChange` 完成校验、`linkFields` 与 `changeMode` 合并，且非空差异检查通过（`checkEquals: true`）后触发，载荷 `TableRowChanagePayload`（`colIndex`、`rowIndex`、`rowId`、`uniqKey`、`name`、`changed`、`oldRowData`）。注意 `oldRowData` 是原行对象引用，组件不会替你回写 `props.data`；若新旧差异为空则不发 `row-change`。
- **`cell-change`**：单元格内部控件值变化时**最先同步发出**，载荷 `TableCellChanged`（`uniqKey`、`name`、`value`、`oldVal`、`colIndex`、`rowIndex`）。它先于异步 `row-change` 发出；即使后续 `row-change` 因无差异被抑制，`cell-change` 也已经发出。列 `changeEventName` 可改监听控件的事件名，传空值可关闭该监听。

**关于 `cell-select`**：单击数据单元格时，`TableCell` 向上发出内部的 `cell-select`（TableCell→TableRow→TiTable），TiTable 用它更新行/列选区并向外发 `select` 事件（载荷带 `colIndex`、`column`）。**`cell-select` 不在 `TableEmitter` 声明里，`TiTable` 不会向外部转发 `cell-select` 事件**——外部想感知单击单元格请监听 `select`（并用 `colIndex`/`column` 区分是否带列选区），双击打开请监听 `cell-open`。

> 选择特性（`SelectableProps`）与 `CommonProps` 的通用说明见 [共享 Props](../../10.concepts/02-common-props.md)；上文已把表格实际接线的字段与未接线字段分别写清。

### `changeMode` 与 `linkFields` 配置示例（TS）

下面这段可独立编译的配置展示了「修改 `age` 后异步联动 `city`」的完整写法（目标列 `city` 已在 `columns` 中且非 `candidate`）：

```ts
import type { TableProps } from '@site0/tijs';

export const tableLinkageConfig: TableProps = {
  data: [{ id: 'r1', name: '张三', age: 30, city: '北京' }],
  columns: [{ name: 'id' }, { name: 'age' }, { name: 'city' }],
  defaultCellActivatedComType: 'TiInput',
  changeMode: 'diff',
  linkFields: {
    age: async (value, oldRowData, field) => {
      void oldRowData;
      void field;
      return [{ name: 'city', value: `联动城市-${value}` }];
    },
  },
};
```

在 `changeMode: 'diff'` 下，把 `age` 改为 `41` 后 `row-change.changed` 为 `{ age: 41, city: '联动城市-41' }`（不含未改动的 `name`、`id`）；若改为 `'all'`，`changed` 是包含 `id`、`name`、`age`、`city` 的整行合并对象。

## 更多例子

以下保留聚焦关键配置的最小节选，完整列数组、`getRowType` 全部规则与随机数据生成函数见 `src/lib/view/table/example/`（节选不是注册表 `exampleProps` 的完整逐字副本，配置示例中的 `data: []` 也不等于注册示例运行时生成的 `mockData(n)` 数据）。

### 简单表格（`simple`）

**JSON 配置**

```json
{
  "className": "fit-parent as-zebra",
  "keepColumns": {"keepAt":"Ti-Demo-table-simple-columns"},
  "getRowType": [{"test":{"age":"(60,)"},"type":"danger"},{"test":{"age":"(50,)"},"type":"success"},{"test":{"age":"(40,)"},"type":"warn"}],
  "columns": [{"name":"id","width":320},{"name":"name"},{"name":"age"},{"name":"birthday"},{"name":"city"}],
  "data": []
}
```

**Vue 标签**

```xml
<TiTable class="fit-parent as-zebra" :get-row-type="rowTypeRules" :columns="columns" :data="rows" />
```

> 注册示例实际有 6 条 `getRowType` 规则（这里列前 3 条）和 8 列（另有 `address`、`street`、`local_ip`），`data` 运行时由 `mockData(10)` 生成 10 行；`keepColumns` 会读写浏览器本地存储。

### 300 行（`300`）

**JSON 配置**

```json
{
  "className": "fit-parent",
  "keepColumns": {"keepAt":"Ti-Demo-table-300k-columns"},
  "columns": [{"name":"id"},{"name":"name"},{"name":"age"}]
}
```

**Vue 标签**

```xml
<TiTable class="fit-parent" :keep-columns="{ keepAt: 'Ti-Demo-table-300k-columns' }" :columns="columns" :data="rows" />
```

### 1k 行（`1k`）

**JSON 配置**

```json
{
  "className": "fit-parent",
  "columns": [{"name":"id"},{"name":"name"},{"name":"age"}]
}
```

**Vue 标签**

```xml
<TiTable class="fit-parent" :columns="columns" :data="rows" />
```

### 10k 行（`10k`）

**JSON 配置**

```json
{
  "className": "fit-parent",
  "columns": [{"name":"id"},{"name":"name"},{"name":"age"}]
}
```

**Vue 标签**

```xml
<TiTable class="fit-parent" :columns="columns" :data="rows" />
```

> `300` 的 `keepAt` 原文就是 `'Ti-Demo-table-300k-columns'`（带 `k` 后缀，源码原样保留）；三个大数据注册示例均为 8 列，上面只展示前 3 列，运行时数据分别由 `mockData(300)` / `mockData(1000)` / `mockData(10000)` 生成，受上文所述黏性标记累计机制影响。

### 可编辑表格（`editable`）

**JSON 配置**

```json
{
  "className": "fit-parent",
  "keepColumns": {"keepAt":"Ti-Demo-table-editable-columns"},
  "defaultCellActivatedComType": "TiInput",
  "defaultCellActivatedComConf": {"hideBorder":true,"autoSelect":true,"autoFocus":true},
  "columns": [{"name":"id","activatedComType":null,"comConf":{"className":"is-nowrap is-disable"}},{"name":"name","activatedComType":"TiInput","activatedComConf":{"hideBorder":true,"autoSelect":true,"autoFocus":true}},{"name":"age","type":"Integer"},{"name":"city"}]
}
```

**Vue 标签**

```xml
<TiTable class="fit-parent" default-cell-activated-com-type="TiInput" :default-cell-activated-com-conf="{ hideBorder: true, autoSelect: true, autoFocus: true }" :columns="columns" :data="rows" @cell-change="onCellChange" @row-change="onRowChange" />
```

> 注册 `editable` 示例同样是 8 列（另含 `birthday`（`activatedComType: null`）、`address`、`street`、`local_ip`）和 `mockData(10)` 数据。

## 总结

`TiTable` 适合多列台账、选区与单元格内联编辑：列由 `columns` 控制，行改动通过 `cell-change`（先发、原始字段变化）与 `row-change`（后发、`changeMode` 决定 `diff`/`all`、含 `linkFields` 合并结果）向外通知。单元格单击走内部 `cell-select` 并对外发 `select`，双击单元格发 `cell-open`。
## 延伸阅读

- **源码入口**
  - `src/lib/view/table/ti-table-index.ts` —— 注册表信息与示例引用。
  - `src/lib/view/table/ti-table-types.ts` —— `TableProps`、`TableStrictColumn`、`TableEmitter`。
  - `src/lib/view/table/TiTable.vue` —— 模板、`withDefaults`、`useFieldChange` 与虚拟滚动接线。
  - `src/lib/view/table/TableRow.vue`、`src/lib/view/table/TableCell.vue` —— 行/格手势、行号/勾选标记与单元格渲染。
  - `src/lib/view/table/build-table-column.ts`、`src/lib/view/table/use-table.ts` —— 列构建与表格逻辑。
- **相关文档**
  - 树状多列表格：[ti-tree-table](ti-tree-table.md)。
  - 虚拟滚动标记计算机制：[use-large-scrolling](../../40.features/interaction/use-large-scrolling.md)。
  - 字段变更机制：[use-field-change](../../40.features/field/use-field-change.md)。
  - 列定义字段体系（`AbstractField` / `FieldComProps`）：`src/lib/_features/field/`。
  - 状态色与尺度变量：[样式系统](../../10.concepts/05-style-system.md)。
  - 行逻辑类型判定 hook：[use-data-logic-type](../../40.features/value/use-data-logic-type.md)。
