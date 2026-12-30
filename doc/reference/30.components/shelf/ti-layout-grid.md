---
title: TiLayoutGrid 栅格布局
keywords: [栅格布局, layout grid, TiLayoutGrid, 区块布局, 可拖拽, schema, SHELF]
status: done
---

# TiLayoutGrid 栅格布局

## 介绍

`TiLayoutGrid` 用 CSS Grid 把一个界面切成若干区块：一份 `schema` 定义每个区块里放什么控件，
一个 `blocks` 数组声明这些区块怎么摆进格子、谁套谁。它是后台工作台、仪表盘这类「上面
一块搜索区、中间列表、右边详情」界面的拼装骨架。

每个布局项未显式声明 `type` 时的自动判定顺序（`layout-support.ts:18-32` 实测一致）：
**先看 `layout` → `grid`**（再嵌一层 `TiLayoutGrid`）；**再看 `blocks` → `tabs`**（嵌一层
`TiLayoutTabs`）；**其余一律 `block`**（一个 `TiBlock`）。`body` / `comType` 不参与类型判定，
只负责 block 内容控件引用。通过 `bar` 还能给格子加可拖拽的行列调整条，尺寸与可见性可持久化。

使用时需要注意：

- `schema` 是「控件字典」，`blocks` 里用 `name` 引用它，避免在每个块里重复写 `comType/comConf`。
- 它是递归容器，`subLayout` 由内部嵌套时自动传 `true`，用户一般不需要设置。
- 拖拽调整条需要块声明 `bar` 才会出现；双击调整条可复位尺寸。

源码目录：`src/lib/shelf/layout/grid/`（race：`SHELF`）。

## 例子

### JSON 配置

```json
{
  "layout": {
    "gridTemplateColumns": "1fr 2fr",
    "gridTemplateRows": "1fr 1.8fr",
    "gap": "10px"
  },
  "blocks": [
    {
      "name": "search"
    },
    {
      "name": "info"
    }
  ],
  "schema": {
    "search": {
      "comType": "TiRoadblock",
      "comConf": {
        "text": "搜索区"
      }
    },
    "info": {
      "comType": "TiLabel",
      "comConf": {
        "value": "信息区"
      }
    }
  }
}
```

上面 JSON 是动态渲染 / schema 场景使用的 `comConf`（纯 Props 对象）。

### Vue 标签调用

```xml
<TiLayoutGrid
  :layout="{
  gridTemplateColumns: '1fr 2fr',
  gridTemplateRows: '1fr 1.8fr',
  gap: '10px',
}"
  :blocks="[
  {
    name: 'search',
  },
  {
    name: 'info',
  },
]"
  :schema="{
  search: {
    comType: 'TiRoadblock',
    comConf: {
      text: '搜索区',
    },
  },
  info: {
    comType: 'TiLabel',
    comConf: {
      value: '信息区',
    },
  },
}"
  @fire="onFire"
  @resize="onResize"
/>
```

两组写法中的 Props 名称与取值一一对应；Vue 标签上的 `@` 事件监听是外层宿主绑定，不属于 `comConf` Props（事件回写规则见[事件绑定](../../10.concepts/03-event-binding.md)）。
JSON 与 Vue 的 `layout`（含 `gridTemplateRows`）、`blocks`、`schema` 完整内联，Props 逐项相等。Vue 也可换绑 `@block` / `@resize` 等本组件已声明事件。

## 控件参数

### 数据

- **`schema`（`LayoutSchema`）**：区块控件字典，键为块名，值为 `{comType, comConf,
  events?}`；`blocks` 里按 `name` 引用。
- **`blocks`（`LayoutBlock[]`）**：布局项数组，每项描述一个区块的摆放：
  - `name`：对应 `schema` 键（或直接给 `comType`/`comConf`）；
  - `type`：`block` / `grid` / `tabs`，不写则按 `layout` → `blocks` → 默认 `block` 顺序自动判定；
  - `layout`：类型为 `grid` 时的子栅格定义；`blocks`：类型为 `tabs`/`grid` 时的子项；
  - `grid`：本块在父栅格里的定位（`gridRow` / `gridColumn` 等）；
  - `bar`：行列拖拽调整条；`keep`：该块的状态持久化键。
- **`shown`（`Vars`，`withDefaults` 默认 `{}`）**：初始各区块可见性 `{uniqKey: boolean}`（内部
  `state.shown` 初始克隆自它；外部改 `props.shown` 且非 `_.isEqual` 时经 watch 克隆同步回 `state.shown`）。
  面板是否显示取决于 `state.shown[pan.uniqKey]`（面板 `uniqKey` 缺省取 `pan.name ?? B${index}`），
  单块上的 `hide` 字段不会直接改写 `state.shown`。
- **`sizes`（`GridResizingState`，无默认值）**：行列尺寸 `{columns: string[], rows: string[]}`；
  在 `loadAllState` 里作为 `keepSizes` 本地存储缺失时的回退值，于挂载及 `keepShown` / `keepSizes`
  props 变化触发 `loadAllState` 时读取。

### 行为

- **`layout`（`CssGridLayout`）**：栅格轨道定义，如 `gridTemplateColumns`、`gap`；指定后
  无视 `layoutHint`。
- **`layoutHint`（`GridLayoutHint`，默认 `1`）**：未显式给 `layout` 时按视口宽度自动算列数。
- **`layoutGridTracks`（`string | string[]`）**：按列下标定制轨道宽度。
- **`customizedGridTracks`（`(idx, count, dft) => string`）**：完全自定义每列宽度的回调。
- **`resetLocalGridTracks`（`boolean`，无默认值）**：视口变化导致列数改变时，是否清掉本地
  保存的行列尺寸。
- **`keepShown` / `keepSizes`（`KeepInfo`）**：把区块可见性、行列尺寸持久化。
- **`subLayout`（`boolean`，无默认值）**：是否为嵌套子布局；内部递归时自动置 `true`，
  用户通常不设。

### 外观

- **`gridStyle`（`Vars`，无默认值）**：**栅格根唯一可用的自定义内联样式入口**——`getTopStyle`
  只合并 `gridStyle`、栅格轨道与拖拽尺寸状态。
- **`itemStyle` / `itemClass`**：统一给所有布局项设置的外层样式与类。
- **`panelStyle`（`Vars`，无默认值）**：弹出面板区域样式。
- **`blockOverflowMode`（`BlockOverflowMode`，无默认值）**：各块内容溢出的默认处理模式。
- **`LayoutItem` 上的 `blockFit` 与拼写陷阱**：布局项 `it.blockFit` 在 `layout-support.ts` 中被消费为
  内容包裹的 `cover-parent` / `fit-parent` 类（实测 `blockFit: "cover"` 时 `.grid-item-con` 含
  `cover-parent`）——这与 `TiBlock` 未接线的 `blockFit` prop 不同，请放在布局项数据里。另注意 `tabs`
  类型且无标题的分支源码写的是 `classNme: it.tabsClass`（`layout-support.ts:181` 拼写错误），该分支下
  `tabsClass` 不会按 `className` 生效（本任务不改源码，规避写法是给 `type: "tabs"` 配标题或外层包类）。

### 回调

- **`customizedGridTracks`** 见「行为」；无其他用户注入渲染器。

### 嵌套

- **`blocks` 数组**：子区块全部由数据声明进入；项为 `block` 渲染 `TiBlock`，为 `grid` 渲染
  子 `TiLayoutGrid`，为 `tabs` 渲染 `TiLayoutTabs`。
- **默认插槽（`#default`，作用域 `{item}`）**：覆盖单个布局项的渲染。
- **`#panel` 插槽（作用域 `{panel}`）**：覆盖弹出面板内容。
- `panels`（`LayoutPanel[]`）可定义弹出面板型区块（带 `position`、遮罩等）。

### 事件

- **`fire`**：载荷 `ActionBarEvent`；**普通块**（含嵌套子栅格内普通块）的 `TiBlock` 标题栏动作 `fire`
  原样向外转发（`TiLayoutGrid.vue:292,301,363`）。**弹出面板（`panels`）内块的 `fire` 走 `onBlockActionFire`
  （`:132-144`）：非 `__close_panel` 动作被吞掉不发 `fire`**，只有 `event.name === "__close_panel"` 且
  `event.payload.uniqKey` 存在时发 `hide`。
- **`block` / `_sub_block`**：载荷 `BlockEvent`；子块 `happen` 冒泡进来后按 `subLayout` 分流——顶层
  （`subLayout` falsy）发 `block`，嵌套子布局（`subLayout` 为真）发 `_sub_block`。
- **`hide` / `show`**：
  - 代码里**只有 `emit("hide", pan.uniqKey)` 两处**（`onClickPanelMask` 在 `pan.clickMaskToClose` 为真时、
    `onBlockActionFire` 处理 `__close_panel` 时），载荷是**面板 `uniqKey` 字符串**；
  - **`show` 虽在 `LayoutGridEmitter` 类型中声明，但全文件没有任何 `emit("show")` 调用点，永不发出**；
  - 发出 `hide` 后组件**不会自己把面板隐藏**（`state.shown` 不改），需要父级监听 `hide` 后回写 `shown`
    （如把对应 `uniqKey` 设为 `false`）。显隐同步靠的是 `props.shown` watch，不是事件回写。
- **`resize`**：**已接线（默认发出）**。组件把 `emit` 传给 `useViewport`（`TiLayoutGrid.vue:73-79`），
  `use-viewport.ts:23-42` 的 `ResizeObserver` 回调经 **100ms 防抖**执行 `updateViewPortSize`，只要根元素
  存在就 `emit('resize', rect)`（`rect` 为 `Rects.createBy` 的矩形，键含 `width, height, left, right, top,
  bottom, x, y`；实测推进 150ms 后收到 1 次 `resize`）。监听方据此做性能敏感布局时注意它随窗口/容器变化触发。
- **`tab-change`**：载荷 `GridItemTabChangeEvent`（含 `items` 链与 `path`）；嵌套 `TiLayoutTabs` 切页时
  逐级包装 `items` / `path` 上抛（`TiLayoutGrid.vue:157-173`）。


> `CommonProps` 落根情况：`className` 合入根类生效；**`props.style` 被忽略**（`TiLayoutGrid.vue:43-45`
> `inheritAttrs: false`，`use-grid-util.ts` 的 `getTopStyle` 不读 `props.style`），根内联样式请一律用
> `gridStyle`。共享 Props 概念见 [共享 Props](../../10.concepts/02-common-props.md)。组件通过 `defineExpose`
> 暴露 `getBlock(name)` 与 `getBlockCom(name)`。

## 更多例子

注册表 `exampleProps` 仅含此例。`blocks`/`schema` 非 `options` 候选：子栅格 `gridTemplateRows: "auto 1fr auto"` 需 `filter`/`list`/`pager` 三块填满，顶层另两块演示跨行与拖拽条，故保留源例完整最小结构（未减量）。Vue 标签的 `blocks`/`schema` 已内联为与 JSON 等价的字面量，其余 Props 与 JSON 对应（含把原误写的 `:style` 修正为 `:grid-style`）。

### 简单栅格布局（`simple`）

**JSON 配置**

```json
{
  "className": "fit-parent as-card r-b",
  "keepShown": {"keepAt": "Ti-Demo-TiLayoutGrid-simple-Shown"},
  "keepSizes": {"keepAt": "Ti-Demo-TiLayoutGrid-simple-Sizes"},
  "itemStyle": {"backgroundColor": "#FFEE66"},
  "layout": {"gridTemplateColumns": "1fr 2fr", "gridTemplateRows": "1fr 1.8fr", "gap": "10px"},
  "blocks": [
    {
      "name": "search",
      "type": "grid",
      "layout": {"gridTemplateRows": "auto 1fr auto", "gap": "0px"},
      "grid": {"gridRow": "span 2"},
      "bar": {"mode": "column", "adjustIndex": 0, "position": "next"},
      "blocks": [{"name": "filter"}, {"name": "list"}, {"name": "pager"}]
    },
    {"name": "info"},
    {"name": "detail", "bar": {"mode": "row", "adjustIndex": 1, "position": "prev"}}
  ],
  "schema": {
    "filter": {"comType": "TiLabel", "comConf": {"value": "过滤条"}},
    "list": {"comType": "TiRoadblock", "comConf": {"className": "is-info-r", "text": "列表区", "icon": "zmdi-format-list-bulleted"}},
    "pager": {"comType": "TiLabel", "comConf": {"value": "翻页条"}},
    "info": {"comType": "TiRoadblock", "comConf": {"className": "is-text", "text": "信息区", "icon": "zmdi-info"}},
    "detail": {"comType": "TiRoadblock", "comConf": {"className": "is-warn-r", "text": "详情区", "icon": "zmdi-navigation"}}
  },
  "gridStyle": {"padding": "10px"}
}
```

**Vue 标签**

```xml
<TiLayoutGrid
  class-name="fit-parent as-card r-b"
  :keep-shown="{keepAt: 'Ti-Demo-TiLayoutGrid-simple-Shown'}"
  :keep-sizes="{keepAt: 'Ti-Demo-TiLayoutGrid-simple-Sizes'}"
  :item-style="{backgroundColor: '#FFEE66'}"
  :layout="{gridTemplateColumns: '1fr 2fr', gridTemplateRows: '1fr 1.8fr', gap: '10px'}"
  :blocks="[{name: 'search', type: 'grid', layout: {gridTemplateRows: 'auto 1fr auto', gap: '0px'}, grid: {gridRow: 'span 2'}, bar: {mode: 'column', adjustIndex: 0, position: 'next'}, blocks: [{name: 'filter'}, {name: 'list'}, {name: 'pager'}]}, {name: 'info'}, {name: 'detail', bar: {mode: 'row', adjustIndex: 1, position: 'prev'}}]"
  :schema="{filter: {comType: 'TiLabel', comConf: {value: '过滤条'}}, list: {comType: 'TiRoadblock', comConf: {className: 'is-info-r', text: '列表区', icon: 'zmdi-format-list-bulleted'}}, pager: {comType: 'TiLabel', comConf: {value: '翻页条'}}, info: {comType: 'TiRoadblock', comConf: {className: 'is-text', text: '信息区', icon: 'zmdi-info'}}, detail: {comType: 'TiRoadblock', comConf: {className: 'is-warn-r', text: '详情区', icon: 'zmdi-navigation'}}}"
  :grid-style="{padding: '10px'}"
/>
```

> 文档为精简示意（blocks/schema 未减量保留源例完整嵌套结构，仅 XML 以 grid-style 对齐 JSON 并内联为字面量）；完整配置与源配置见源码 `src/lib/shelf/layout/grid/example/ex-simple.ts`（exampleProps key：`simple`）。

## 总结

`TiLayoutGrid` 适合需要「按行列分区、区块可拖拽调宽、可显隐可嵌套」的整页骨架。如果区块是
互斥切换、一次只看一个，改用 `TiLayoutTabs`；如果只是想把若干表单字段摆整齐，用 `TiForm` /
`TiGridFields` 而不是布局栅格。拖拽调尺寸依赖 `bar` 配置，未声明时布局是纯静态的。

## 延伸阅读

- **源码入口**
  - `src/lib/shelf/layout/grid/ti-layout-grid-index.ts` —— 注册表信息与示例。
  - `src/lib/shelf/layout/grid/ti-layout-grid-types.ts` —— `LayoutGridProps`、`LayoutGridItem`。
  - `src/lib/shelf/layout/grid/TiLayoutGrid.vue` —— 区块渲染、面板与拖拽条接线。
  - `src/lib/shelf/layout/grid/use-grid-items.ts` —— 由 `blocks/schema` 解析布局项。
  - `src/lib/shelf/layout/grid/use-grid-resizing.ts` —— 行列拖拽调整。
  - `src/lib/shelf/layout/grid/use-grid-keep.ts` —— 可见性与尺寸持久化。
- **相关文档**
  - 单个区块：[TiBlock 布局块](./ti-block.md)。
  - 互斥标签页布局：[TiLayoutTabs 标签布局](./ti-layout-tabs.md)。
  - 布局共享类型：`src/lib/shelf/layout/layout-types.ts`。
