---
title: TiFalls 瀑布贴
keywords: [瀑布贴, falls, TiFalls, 瀑布流, waterfall, 最短列, columns, minColumnWidth, wallItem, 不等高卡片, 多选]
status: done
---

# TiFalls 瀑布贴

## 介绍

想把一组高度不一的卡片（图文摘要、灵感卡片、动态文本块）紧凑排成多列瀑布流，同时沿用墙贴的点击选择、双击打开与 `wallItem` 自定义卡片写法时，用 `TiFalls`。

`TiFalls` 是视图类（`race: TiComRace.VIEW`）瀑布流视图，源码目录 `src/lib/view/falls/`，所属加载分组 `group: "html-content"`。它与 [TiWall 墙贴](ti-wall.md) 是姊妹控件：**数据、渲染上下文、`wallItem` 契约、选择模型和 `select` / `open` 事件语义都对齐 `TiWall`**；区别集中在布局算法——`TiFalls` 把每张卡片依次放入当前累计高度最小的列（并列取最左列），用绝对定位算出每张卡片的 `{left, top, width}`，而不是 `TiWall` 的 CSS Grid 行列布局，也不使用会打乱左右阅读顺序的 CSS `column-count` 竖列优先填充。

- **卡片落位**：按 `data` 顺序依次落位，DOM 顺序也保持 `data` 顺序（键盘 Tab 顺序与可访问性友好），视觉位置只通过外壳 `.part-item` 的 `position/top/left/width` 内联样式表达。
- **外壳与内壳分工**：瀑布布局独占 `.part-item` 的绝对定位与宽高左顶值；`itemStyle` / `itemConStyle` / `getItemStyle` / `getItemConStyle` 只写到内容内壳 `.part-item-inner`，不会冲掉定位。
- **高度自适应**：内部用 `ResizeObserver` 同时观察布局容器 `.part-falls-body` 和每张卡片，图片加载、异步文本变高或容器变宽都会把重排合并到下一帧 `requestAnimationFrame` 执行；卡片 `:key` 用稳定行 ID，重排不销毁子组件。
- **本期边界**：不做无限滚动加载（业务可监听外层滚动到底后自行追加 `data`）、不做拖拽换位、不做虚拟滚动；使用瀑布布局后不能再用 `TiWall` 的 `layout` / `layoutHint` 网格参数（见下表）。

与 `TiWall` 的分工对照：

| 对照项 | TiWall | TiFalls |
| --- | --- | --- |
| 布局方式 | CSS Grid 或纵向列表 | 最短列绝对定位 |
| 卡片高度 | 网格行高对齐 | 各卡片独立高度 |
| 默认子控件 | `TiThumb` | `TiThumb`（相同） |
| `data`/`vars`/`wallItem` | 支持 | 语义完全一致 |
| 选择与 `select`/`open` | 单击/双击、保险丝 | 完全对齐 |
| 固定列数 | `layoutHint` 数字 | `columns` |
| 自动列宽 | `layoutHint` 阈值 | `minColumnWidth` |
| 间距控制 | `layout.gap` | `gap`（AspectSize） |
| `mode` / `layoutHint` | 支持 | 不支持（布局不同） |
| 空态标牌 | `emptyRoadblock` | 与 TiWall 一致 |
| 无限滚动加载 | 无内置 | 无内置 |

`columns` 给了有限正数就固定列数，否则按 `minColumnWidth` 自动算列数；`TiFalls` 不消费 `TiWall` 的 `layout`、`layoutHint`、`layoutGridTracks`、`customizedGridTracks` 或 `mode`。

## 例子

最小可用配置：2 条数据、默认项渲染（用 `comType: "TiTextSnippet"` 按模板 `=item.title` 渲染文字）。JSON 配置与 Vue 标签 props 一一对应，均已纳入 `src/test/view/ti-falls.test.ts` 挂载 smoke 测试与无头浏览器几何验证。

### JSON 配置

```json
{
  "minColumnWidth": "200px",
  "gap": "12px",
  "data": [
    {
      "id": "a",
      "title": "Alpha"
    },
    {
      "id": "b",
      "title": "Bravo"
    }
  ],
  "comType": "TiTextSnippet",
  "comConf": {
    "text": "=item.title"
  }
}
```

### Vue 标签调用

```xml
<TiFalls
  min-column-width="200px"
  gap="12px"
  :data='[{"id":"a","title":"Alpha"},{"id":"b","title":"Bravo"}]'
  com-type="TiTextSnippet"
  :com-conf='{"text":"=item.title"}' />
```

## 控件参数

### 数据

- **`data`（`Vars[]`，默认 `() => []`）**：卡片数据源，每项渲染成一张 `.part-item` 卡片。空数组（含未传）时渲染空态标牌。
- **`vars`（`Vars`，默认 `() => ({})`）**：渲染上下文附加变量。每项传给 `wallItem` 和 `Util.explainObj` 的上下文与 `TiWall` 完全相同：`{ ...vars, logicType, isCurrent, isChecked, index, item }`（`vars` 先展开，后五项固定覆盖同名字段）。
- **`currentId`（`TableRowID | null`）**：受控当前激活项 ID，配合 `canSelect: true` 高亮 `is-current`。选择 Props 来自 [use-selectable](../../40.features/interaction/use-selectable.md) 的 `SelectableProps`。
- **`checkedIds`（`CheckedIds<TableRowID>`，即 `ID[] | Map<ID, boolean> | Record<ID, boolean>`）**：受控勾选 ID 集合，勾选卡片挂 `is-checked` 类。
- **`getId`（`string | ((it: Vars, index: number) => TableRowID)`）**：取行 ID 的字段路径或函数；默认取 `item.id ?? item.value`，为空回退 `` `${dftIdPrefix}-${index}` ``。同时作为卡片稳定 `:key` 的来源。
- **`dftIdPrefix`（`string`，默认 `"item"`）**：无 ID 时的拼接前缀（与 `TiWall` 的 `withDefaults` 一致）。
- **`comType` / `comConf`（来自 `ComRef`：`comType?: string`，`comConf?: Vars | Convertor<Vars, Vars>`）**：未传 `wallItem` 时的默认项渲染配置。`comType` 是字符串控件名（默认 `"TiThumb"`），`comConf` 经 `Util.explainObj(itVars, props.comConf ?? {})` 求值，因此可写 `"=item.icon"` 等表达式；解析不到控件时回退 `TiRoadblock`。注意默认 `TiThumb` 不直接读取 `item.text`（主要显示图片预览）：纯文本/摘要数据请配 `comType: 'TiTextSnippet'` 与 `comConf: { text: '=item.text' }`，或直接传 `wallItem`。

### 行为

- **`canSelect`（`boolean`，无默认值）**：点击选择开关。与 `TiWall` 一致，为 `false`/未传时点击卡片不进入 `OnItemSelect` 选择流程（也不会因点击卡片触发 `select`；点根空白仍会清空选区并发 `select`）。
- **`multi`（`boolean`，无默认值）**：是否多选。开启后点击卡片调 `useSelectable.select`（默认单点切当前并选中、Ctrl/Cmd 点击切换勾选、Shift 点击范围选），未开启时单选。
- **`showChecker`（`boolean`，无默认值）**：只在根类加 `can-check` 并传给选择特性；与 `TiWall` 一样**模板不渲染内置勾选框 UI**，也不会由点击卡片调用 `OnItemCheck`。多选交互通过 `multi` + 点击/`Ctrl` 点击或受控 `checkedIds` 完成。
- **`minChecked` / `maxChecked` / `autoPickCurrent` / `canSelectItem` / `canCheckItem`**：透传给 `useSelectable` 的选择约束与可选规则（`SelectableProps` 字段），详见 [use-selectable](../../40.features/interaction/use-selectable.md)。
- **`fuse`（`string | boolean`，无默认值）**：选择保险丝。切换选区前用 `useFuse().fire(key)`（`boolean` 形式传默认键，`string` 传指定键）尝试引爆，熔断成功则阻止本次选择，不发出 `select`。
- **`emptyRoadblock`（`RoadblockProps`，无默认值）**：`data` 为空时传给 `TiRoadblock` 的配置，合并到内置默认 `{ mode: "fit", layout: "B", size: "s", className: "is-track", text: "i18n:nil-content", icon: "zmdi-view-module" }` 上。空数据时根元素带 `is-empty`，`.part-falls-body` 以 flex 居中显示标牌（最小高度 `120px`；固定 `height` 模式下撑满容器高度）。
- **`autoScrollIntoView`（`boolean`，默认 `false`）**：开启后，当受控选区/`data` 变化时在 `nextTick` 把首个勾选 ID 滚到视口中心（不smooth，立即滚动）。与 `TiWall` 未把本字段当开关消费不同，`TiFalls` 严格按布尔值消费，默认不自动滚动页面。也可通过组件实例调用 `defineExpose` 暴露的 `scrollIntoViewByIndex(index, options)` 与 `scrollCheckedIntoView(smooth)`。
- **`scrollViewPort`（`() => HTMLElement | undefined`）**：上述滚动定位使用的视口元素获取函数；未返回或返回空时回退到根滚动容器 `.ti-falls`（固定 `height` 时纵向滚动实际发生在该根元素上，不在不可滚动的内容容器 `.part-falls-body` 上）。

### 外观

- **`columns`（`number`，无默认值 = 自动列数）**：固定列数。有限正数向下取整并至少为 1（如 `2.7` → `2`、`0.5` → `1`）；未传、`0`、负数、`NaN`、`Infinity` 走自动列数。最终列数恒为 `>= 1` 的整数。
- **`minColumnWidth`（`string`，默认 `"240px"`）**：自动列数模式下每列期望的最小宽度，接受 CSS 长度（`"200px"`、`"12rem"`、`"20%"` 等，内部用临时 DOM 测量相对容器宽度换算为 px）。解析失败或换算结果不为正数时回退 `240px`。自动列数公式为 `max(1, floor((容器内宽 + gapPx) / (最小列宽px + gapPx)))`。
- **`gap`（`AspectSize | string`，默认 `"12px"`）**：列间距与行间距（水平与垂直一致）。支持 `"t" | "s" | "m" | "b" | "h"`，经 `toAspectGap` 转成 `var(--ti-gap-*)` 后测量实际像素；非法值回退 `12px`。布局算法内部使用数值像素。
- **最短列定位算法**：容器内宽记为 `W`，列数 `N >= 1`，列宽 `colWidth = max(0, (W - (N - 1) * gapPx) / N)`，第 `i` 列 `left = i * (colWidth + gapPx)`。按顺序把每张卡片放入当前累计高度 `columnHeights` 最小的列（严格 `<` 比较，高度并列取最左列），`top = columnHeights[col]`，随后 `columnHeights[col] += itemHeight + gapPx`。容器 `.part-falls-body` 的显式高度设为 `max(columnHeights) - gapPx`（空数组或所有卡片高度为 0 时为 `0`），恰为所有卡片底边的最大值（非全 0 高度时），末尾不多留一整段 gap。固定列数在极窄容器下收缩列宽但不产生负宽（列宽最小为 0），不会横向撑破负宽计算。
- **`width`（`string`，默认 `"100%"`）**：根元素 `.ti-falls` 宽度。
- **`height`（`string`，无默认值）**：指定时根元素内联固定该高度并挂 `.has-fixed-height`（`overflow-y: auto`、`overflow-x: hidden`）内部纵向滚动；未指定时不写内联 `height`，根高度由瀑布总高度自然撑开（`overflow-y` 保持 CSS 默认 `visible`）。
- **`style`（`Vars`）**：合并到根元素的内联样式（在 `width`/`height` 基础值之后合并，`CssUtils.toStyle` 会把数值转成 px）。机械共享字段见 [共享 Props](../../10.concepts/02-common-props.md)。
- **`conStyle`（`Vars`）**：布局容器 `.part-falls-body` 的附加样式；其 `position` 与 `height` 由瀑布布局接管（在合并最后覆盖为 `relative` 与计算高度）。
- **`itemStyle` / `itemConStyle`（`Vars`）**：卡片统一样式。**都作用于内容内壳 `.part-item-inner`**（先合并 `itemStyle` 再合并 `itemConStyle`），绝不写到布局外壳 `.part-item` 上，因此即使写 `position`/`top`/`left`/`width` 也覆盖不了瀑布外壳定位。
- **`getItemStyle` / `getItemConStyle`（`(item, index) => Vars`）**：按项返回附加样式，与上述内壳样式合并后同样只作用于 `.part-item-inner`。
- **`getItemClass` / `getItemConClass`（`(item, index) => Vars`）**：`getItemClass` 与 `is-current`、`is-checked`、`is-<logicType>` 合并到外壳 `.part-item`；`getItemConClass` 与 `is-<logicType>` 合并到内壳 `.part-item-inner`。选中态默认样式与 `TiWall` 一致（`is-current` 内壳边框 `var(--ti-color-primary)`，`is-checked` 内壳背景 `var(--ti-color-primary-r)`、文字 `var(--ti-color-primary)`）。
- **`getItemLogicType`（`(item, index) => LogicType | undefined`）**：按项返回逻辑色类型，生成 `is-<type>` 类挂在外壳与内壳类名中。

### 回调

- **`wallItem`（`(itemContext: Vars) => Required<ComRef>`，无默认值）**：为每项指定渲染控件。入参 `itemContext` 为 `{ ...vars, logicType, isCurrent, isChecked, index, item }`（与 `TiWall` 一致）；返回 `{ comType, comConf }`，其中 `comType` 通常传已注册控件名字符串（经 `tiGetComponent` 解析，也兼容直接传组件对象），`comConf` 为传给子控件的 props 对象（若传函数也会以 `itemContext` 为参数调用一次）。注意 `wallItem` 返回的 `comConf` 与 `TiWall` 一样**不再**走 `Util.explainObj` 模板求值，闭包里直接用 `itemContext` 取值拼好最终配置。
- **`itemEventHandlers`（`Record<string, (ctx: { wall, item, payload }) => Promise<void> | void>`，无默认值）**：为卡片内 `<component>` 绑定自定义事件监听；每个 handler 收到 `{ wall: 内部瀑布 api, item: FallsItem, payload: 子组件事件载荷 }`。

### 嵌套

- **`head` / `tail`（`TextFragment`，来自 Props 也可走同名插槽）**：首尾部扩展区，默认渲染 `TiTextSnippet`（与 `TiWall` 写法一致），可用 `<template #head>` / `<template #tail>` 插槽整体替换。
- **未提供默认插槽**：卡片内容由 `data` + `wallItem` 或 `comType`/`comConf` 决定，放在 `<TiFalls>...</TiFalls>` 里的默认 slot 内容不会渲染为卡片。

### 事件

- **`select`**：单击可选卡片（`canSelect: true` 且非重复点击当前项、保险丝未熔断）或点击根元素空白清空选区时发出。载荷为 `FallsSelectEmitInfo`（同构于 `TiWall` 的 `WallSelectEmitInfo` / `SelectEmitInfo<TableRowID>`）：`{ currentId, checkedIds, current, checked, index, oldCurrentId, oldCheckedIds }`。注意 `checkedIds` 在载荷里是真值键数组 `TableRowID[]`，`current` 取首个勾选项数据，`oldCheckedIds` 为 `Map` 快照。
- **`open`**：双击卡片内壳 `.part-item-inner`（`dblclick`）时发出。载荷为 `FallsItem`（与 `TiWall` 的 `WallItem` 同结构）：`{ index, id, rawData, type, style, className, conStyle, conClass, comType, comConf }`——其中 `rawData` 是原始行数据，`comType` 是解析后的组件 SFC 对象（不是字符串名），`comConf` 是解析后的子控件配置。
- **事件冒泡与 `select` 重复抑制**：卡片点击带 `.stop`，不会冒泡到根触发清空选区；`selection.currentId == item.id`（宽松相等）时重复点当前项直接返回不发 `select`（与 `TiWall` 一致）。`TiFalls` 只声明并发出 `select`、`open` 两个标准事件，不额外发明其他事件名。

## 更多例子

以下 4 个示例对应注册表 `exampleProps`（顺序一致，`defaultProps` 为 `'simple'`），均已通过挂载 smoke 与无头 Chrome 渲染验证。除注明精简数据项数外，字段与源例一致。

### 不等高瀑布（`simple`）

`comType: "TiTextSnippet"` + `comConf.text: "=item.text"` 走默认项解析，`item.text` 含 `\n` 并配 `whiteSpace: "pre-line"`，不同长度摘要自然形成不同高度的卡片；`canSelect: true` 开启点选。

**JSON 配置**

```json
{
  "minColumnWidth": "220px",
  "gap": "12px",
  "canSelect": true,
  "itemConStyle": {
    "padding": "12px"
  },
  "comType": "TiTextSnippet",
  "comConf": {
    "text": "=item.text",
    "prefixIcon": "=item.icon",
    "textStyle": {
      "lineHeight": "1.6",
      "whiteSpace": "pre-line"
    }
  },
  "data": [
    {
      "id": "falls-1",
      "text": "山林晨雾\n清晨的山谷被薄雾笼罩，空气里带着松木的味道。",
      "icon": "fas-leaf"
    },
    {
      "id": "falls-2",
      "text": "设计系统笔记\n好的设计系统不只是组件的堆叠，更重要的是一致的交互语义与边界行为。",
      "icon": "fas-cube"
    },
    {
      "id": "falls-3",
      "text": "组件库最短列瀑布流\n卡片高度各不相同。",
      "icon": "zmdi-view-dashboard"
    }
  ]
}
```

**Vue 标签**

```xml
<TiFalls
  min-column-width="220px"
  gap="12px"
  :can-select="true"
  :item-con-style='{"padding":"12px"}'
  com-type="TiTextSnippet"
  :com-conf='{"text":"=item.text","prefixIcon":"=item.icon","textStyle":{"lineHeight":"1.6","whiteSpace":"pre-line"}}'
  :data='[{"id":"falls-1","text":"山林晨雾\n清晨的山谷被薄雾笼罩，空气里带着松木的味道。","icon":"fas-leaf"},{"id":"falls-2","text":"设计系统笔记\n好的设计系统不只是组件的堆叠，更重要的是一致的交互语义与边界行为。","icon":"fas-cube"},{"id":"falls-3","text":"组件库最短列瀑布流\n卡片高度各不相同。","icon":"zmdi-view-dashboard"}]' />
```

> 与源例差异说明：源例 `data` 由 `mockFallsData(14)` 生成 14 项，此处精简为前 3 项并保留 `id`/`text`/`icon` 渲染字段，其余配置一致。
> `src/lib/view/falls/example/ex-falls-simple.ts`（exampleProps key：`simple`）

### 自定义 `wallItem`（`wall-item`）

`wallItem` 是函数，JSON 无法表达函数值，因此 JSON 配置给出其余静态字段，`wallItem` 函数体用紧邻的 `ts` 代码块给出；Vue 标签里通过 `:wall-item` 绑定同一个 `renderCard` 函数。

**JSON 配置**

```json
{
  "minColumnWidth": "240px",
  "gap": "m",
  "canSelect": true,
  "vars": {
    "badge": "推荐"
  },
  "data": [
    {
      "id": "falls-1",
      "title": "山林晨雾",
      "summary": "清晨的山谷被薄雾笼罩，空气里带着松木的味道。",
      "icon": "fas-leaf"
    },
    {
      "id": "falls-2",
      "title": "设计系统笔记",
      "summary": "好的设计系统不只是组件的堆叠，更重要的是一致的交互语义。",
      "icon": "fas-cube"
    }
  ]
}
```

**Vue 标签**

```xml
<TiFalls
  min-column-width="240px"
  gap="m"
  :can-select="true"
  :vars='{"badge":"推荐"}'
  :wall-item="renderCard"
  :data='[{"id":"falls-1","title":"山林晨雾","summary":"清晨的山谷被薄雾笼罩，空气里带着松木的味道。","icon":"fas-leaf"},{"id":"falls-2","title":"设计系统笔记","summary":"好的设计系统不只是组件的堆叠，更重要的是一致的交互语义。","icon":"fas-cube"}]' />
```

`renderCard` 定义（`setup` 中定义后模板可直接引用；注意 `wallItem` 内直接读 `ctx.vars` 展开后的 `ctx.badge`）：

```ts
const renderCard = (ctx: Record<string, any>) => ({
  comType: "TiBlock",
  comConf: {
    title: ctx.item.title,
    icon: ctx.item.icon,
    comType: "TiTextSnippet",
    comConf: {
      text: `${ctx.badge} · ${ctx.item.summary}`,
      textStyle: { lineHeight: "1.6", padding: "8px" },
    },
  },
});
```

> 与源例差异说明：源例 `comConf` 为工厂函数返回完整配置（含同一 `wallItem` 闭包），`data` 为 `mockFallsData(12)`；此处静态字段一致，`data` 精简为 2 项示意并拆出 `wallItem` 便于阅读。
> `src/lib/view/falls/example/ex-falls-wall-item.ts`（exampleProps key：`wall-item`）

### 固定 3 列与多选（`fixed-columns`）

固定 `columns: 3`，`gap: "m"` 演示 `AspectSize` 间距（`--ti-gap-m`），`height: "480px"` 让根容器固定高度内部滚动；`exampleModel` 已把 `select` 的 `currentId`/`checkedIds` 映射回配置，在 Playground 中点选后 `is-checked` 高亮自动回写保持。多选下 `Ctrl`/`Cmd` 点击切换勾选多张卡片。

**JSON 配置**

```json
{
  "columns": 3,
  "gap": "m",
  "height": "480px",
  "multi": true,
  "canSelect": true,
  "showChecker": true,
  "itemConStyle": {
    "padding": "12px"
  },
  "comType": "TiTextSnippet",
  "comConf": {
    "text": "=item.text",
    "textStyle": {
      "lineHeight": "1.6",
      "whiteSpace": "pre-line"
    }
  },
  "data": [
    {
      "id": "falls-1",
      "text": "山林晨雾\n清晨的山谷被薄雾笼罩，空气里带着松木的味道。",
      "icon": "fas-leaf"
    },
    {
      "id": "falls-2",
      "text": "设计系统笔记\n好的设计系统不只是组件的堆叠，更重要的是一致的交互语义与边界行为。",
      "icon": "fas-cube"
    },
    {
      "id": "falls-3",
      "text": "组件库最短列瀑布流\n卡片高度各不相同。",
      "icon": "zmdi-view-dashboard"
    }
  ]
}
```

**Vue 标签**

```xml
<TiFalls
  :columns="3"
  gap="m"
  height="480px"
  :multi="true"
  :can-select="true"
  :show-checker="true"
  :item-con-style='{"padding":"12px"}'
  com-type="TiTextSnippet"
  :com-conf='{"text":"=item.text","textStyle":{"lineHeight":"1.6","whiteSpace":"pre-line"}}'
  :data='[{"id":"falls-1","text":"山林晨雾\n清晨的山谷被薄雾笼罩，空气里带着松木的味道。","icon":"fas-leaf"},{"id":"falls-2","text":"设计系统笔记\n好的设计系统不只是组件的堆叠，更重要的是一致的交互语义与边界行为。","icon":"fas-cube"},{"id":"falls-3","text":"组件库最短列瀑布流\n卡片高度各不相同。","icon":"zmdi-view-dashboard"}]' />
```

> 与源例差异说明：源例 `data` 为 `mockFallsData(15)` 共 15 项，此处精简为 3 项并保留 `id`/`text`/`icon` 字段，其余配置与源例一致。
> `src/lib/view/falls/example/ex-falls-fixed-columns.ts`（exampleProps key：`fixed-columns`）

### 空态展示（`empty`）

`data: []` 时渲染 `TiRoadblock`，通过 `emptyRoadblock` 自定义图标与文案。

**JSON 配置**

```json
{
  "data": [],
  "minColumnWidth": "240px",
  "emptyRoadblock": {
    "mode": "fit",
    "layout": "B",
    "size": "s",
    "icon": "zmdi-view-dashboard",
    "text": "暂无瀑布卡片"
  }
}
```

**Vue 标签**

```xml
<TiFalls
  :data="[]"
  min-column-width="240px"
  :empty-roadblock='{"mode":"fit","layout":"B","size":"s","icon":"zmdi-view-dashboard","text":"暂无瀑布卡片"}' />
```

> 与源例配置一致（无精简）。
> `src/lib/view/falls/example/ex-falls-empty.ts`（exampleProps key：`empty`）

## 总结

`TiFalls` 是不等高卡片的最短列瀑布流视图：嵌入契约（`data`/`vars`/`wallItem`/默认 `comType`+`comConf` 解析/选择模型/`select`/`open`/`fuse`/`emptyRoadblock`）与 `TiWall` 对齐，业务从墙贴迁移到瀑布流基本只换组件名并改用 `columns`、`minColumnWidth`、`gap` 三个布局参数。卡片按绝对定位落在最短列、DOM 顺序保持数据顺序、末尾不留多余 gap；用户样式只进内壳不污染外壳定位，容器与卡片高度变化经 `ResizeObserver` + RAF 自动重排且不重挂子组件。需要规则等高网格或纵向列表用 `TiWall`；需要无限滚动、拖拽排序或海量卡片虚拟滚动时请在外层组合业务方案。

## 延伸阅读

- **源码入口**
  - `src/lib/view/falls/ti-falls-index.ts` —— `TiFallsInfo` 注册组装与类型导出。
  - `src/lib/view/falls/ti-falls-meta.ts` —— `TiFallsMeta` 纯元数据、示例、`exampleModel` 与 i18n。
  - `src/lib/view/falls/ti-falls-types.ts` —— `FallsProps`（别名 `TiFallsProps`）、`FallsItem`、`FallsEmitter` 等类型。
  - `src/lib/view/falls/TiFalls.vue` —— 根/内壳模板、watch 接线与暴露滚动方法。
  - `src/lib/view/falls/use-falls.ts` —— 卡片构建、选择状态、`fuse` 与事件分发。
  - `src/lib/view/falls/support/falls-layout.ts` —— 最短列纯布局函数与列数计算。
  - `src/lib/view/falls/support/use-falls-measure.ts` —— `ResizeObserver`、RAF 调度与批量测量。
  - `src/lib/view/falls/support/resolve-length.ts` —— CSS 长度与 `AspectSize` 间距像素解析。
- **相关文档**
  - [TiWall 墙贴](ti-wall.md) —— 规则网格/纵向列表墙贴，本控件的数据与选择契约来源。
  - [TiList 列表](ti-list.md) —— 单列纵向列表与行选择视图。
  - [use-selectable 列表选区](../../40.features/interaction/use-selectable.md) —— `SelectableProps` 与选择状态机细节。
  - [共享 Props](../../10.concepts/02-common-props.md) —— `className`、`style` 等公共参数说明。
