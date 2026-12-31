---
title: TiWall 墙贴
keywords: [墙贴, wall, TiWall, 网格, 卡片墙, 缩略图墙, 视图]
status: draft
---

# TiWall 墙贴

## 介绍

`TiWall` 是视图类（`VIEW`）的网格墙贴：把一组数据按自适应多列网格排布成卡片墙（也可切
成纵向列表）。每个墙贴项默认用 `TiThumb` 渲染（预览图 + 文字），可通过 `comType` /
`comConf` 换成任意组件，也可以用 `wallItem` 回调为每一项定制控件。它支持单选 / 多选、
勾选、双击打开、空态占位，并能把选区双向绑定到 `currentId` / `checkedIds`。

使用时需要注意：

- 每个数据项渲染时，上下文是 `{ ...vars, logicType, isCurrent, isChecked, index, item }`，
  `comConf` 里的模板（如 `=item.icon`）从这里取值。
- 空数据时渲染内置 `TiRoadblock`（默认 `i18n:nil-content`），可用 `emptyRoadblock` 覆盖。
- 点击墙贴空白处会清空选区；双击卡片触发 `open`。

源码目录：`src/lib/view/wall/`。

与瀑布流的分工：`TiWall` 做规则行列网格（或 `mode="list"` 纵向列表）；卡片高度不一、希望按当前最短列紧凑落位时用姊妹控件 [TiFalls 瀑布贴](ti-falls.md)——`TiFalls` 复用本篇的 `data` / `vars` / `wallItem` / 选择与 `select`/`open` 契约，布局参数改用 `columns` / `minColumnWidth` / `gap`。

## 例子

最小可用配置如下，JSON（`comConf`）与 Vue 标签两种写法 props 严格等价（均已通过挂载 smoke 与 `vue-tsc` 核验）：

### JSON 配置

```json
{
  "layoutHint": "<120>",
  "data": [
    {
      "id": "a",
      "name": "Alpha",
      "icon": "fas-cat"
    },
    {
      "id": "b",
      "name": "Bravo",
      "icon": "fas-dog"
    }
  ],
  "comConf": {
    "preview": {
      "src": {
        "type": "font",
        "value": "=item.icon",
        "style": {
          "fontSize": "48px"
        }
      },
      "height": "64px"
    },
    "text": {
      "text": "=item.name"
    }
  }
}
```

（schema / 动态渲染视角的 `comConf` 对象。）

### Vue 标签调用

```xml
<TiWall
  layout-hint="&lt;120&gt;"
  :data='[{"id":"a","name":"Alpha","icon":"fas-cat"},{"id":"b","name":"Bravo","icon":"fas-dog"}]'
  :com-conf='{"preview":{"src":{"type":"font","value":"=item.icon","style":{"fontSize":"48px"}},"height":"64px"},"text":{"text":"=item.name"}}' />
```

（等价的 `<TiWall ... />` 模板写法。）

## 控件参数

### 数据

- **`data`（`Vars[]`，默认 `[]`）**：墙贴数据数组，每项渲染成一个卡片。
- **`vars`（`Vars`，默认 `{}`）**：渲染每个卡片时合并进上下文的额外变量。
- **`currentId`（`TableRowID | null`，无默认值）**：当前选中卡片 ID。
- **`checkedIds`（`CheckedIds<TableRowID>`，无默认值）**：勾选卡片集合。
- **`comType` / `comConf`（来自 `ComRef`）**：`comType` 类型为字符串组件名（不是 `TiRawCom` SFC 对象），缺省 `"TiThumb"`，解析为 `tiGetComponent(com.comType)?.com ?? TiRoadblock`。`comConf` 字符串支持 `=item.icon` 等 `=` 表达式，经 `Util.explainObj` 在 `itVars = { ...vars, logicType, isCurrent, isChecked, index, item }` 中求值（因此 `preview.src` 应写 `{type:"font", value:"=item.icon"}` IconObj 而非裸字符串）；`wallItem` 函数返回的 `com` 不再走 `explainObj`。
- **`getId` / `dftIdPrefix`**：默认 `getDataId` 为 `it.id ?? it.value`（`??` 空值合并），为 nil 回退 `` `${dftIdPrefix}-${index}` ``（`dftIdPrefix` 默认 `"item"`）。

### 行为

- **`multi`（`boolean`，无默认值）**：是否多选。
- **`canSelect`（`boolean`，无默认值）**：`falsy` 时 `OnItemSelect` 首行 return。`selection.currentId == item.id`（宽松相等）重复点当前卡片直接返回不发 `select`。
- **`showChecker`（`boolean`，无默认值）**：只在根类加 `can-check` 并传给选择特性；**模板无内置勾选框元素、无位置调用 `OnItemCheck`**，开启后 DOM 不出现勾选图标（不是“显示勾选标记”的 UI 开关）。
- **`fuse`（`string | boolean`，无默认值）**：切换选区前的"保险丝"，触发成功则阻止本次
  选择（用于未保存确认）。
- **`autoScrollIntoView`（`boolean`，无默认值）**：**当前未作为开关消费**（T09-F12）。对 `[currentId, checkedIds, data]` 的 immediate watch 未判断本 prop 真假，nextTick 后都会调 `scrollCheckedIntoView(false)`；滚的是 `mapTruthyKeys(checkedIds)[0]`（首个真值勾选 ID，**不是 `currentId`**，无勾选不滚）到视口中心、`behavior: "instant"`。可用 `defineExpose` 暴露的 `scrollIntoViewByIndex` / `scrollCheckedIntoView` 自行受控滚动。
- **`scrollViewPort`（`() => HTMLElement`，无默认值）**：自动滚动时指定的视口容器。
- **`mode`（`"list" | "wall"`，默认 `"wall"`）**：无 `withDefaults`，根 `data-mode` 取 `props.mode || "wall"`；`wall` 下 `.wall-con` 为 CSS grid，`list` 下为纵向 flex。
- **`emptyRoadblock`（`RoadblockProps`，无默认值）**：空数据时的占位标牌配置；缺省渲染
  内置 `TiRoadblock`（`i18n:nil-content`）。

### 外观

- **`layout` / `layoutHint`（`GridLayoutProps`）**：`layoutHint` 字符串匹配闭合正则 `/^<([0-9]+)>$/`（如 `"<120>"` 表示列宽基准 120px，列数为 `Math.floor(容器宽 / 120)`），其余字符串走 `JSON.parse`——未闭合 `"<120"` 抛 `SyntaxError`（原文已修正为闭合形式）。容器宽小于阈值时列数为 `0`、`grid-template-columns` 为空串；显式真值 `layout.gridTemplateColumns` 不被覆盖。默认 `layoutHint` 为 `[[5,1500],[4,1200],[3,900],[2,500],1]`。
- **`style` / `conStyle`（`Vars`）**：墙贴顶层、容器区的内联样式。
- **`itemStyle` / `itemConStyle`（`Vars`）**：每个卡片外壳、内容区的统一内联样式。
- **`getItemStyle` / `getItemConStyle` / `getItemClass` / `getItemConClass`**：按项
  （`item, index`）动态返回样式 / 类。
- **`getItemLogicType`（`(item, index) => LogicType`）**：按项返回状态色，挂 `is-<type>`
  类。

### 回调

- **`wallItem`（`(itemContext) => Required<ComRef>`，无默认值）**：完全自定义每个卡片
  的渲染控件，上下文为 `{ ...vars, logicType, isCurrent, isChecked, index, item }`。
- **`itemEventHandlers`（`Record<string, (ctx) => Promise<void>>`，无默认值）**：为卡片内
  控件统一挂事件处理，回调上下文为 `{ wall, item, payload }`。

### 嵌套

- **`head`（`TextFragment`）**：墙顶部扩展区，默认渲染 `TiTextSnippet`，可用
  `slot="head"` 替换。
- **`tail`（`TextFragment`）**：墙底部扩展区，同上，可用 `slot="tail"` 替换。
- **空态**：数据为空时由 `TiRoadblock` 占位，位于网格容器内。

### 事件

- **`select`**：选择或点根空白清空选区时触发，载荷 `WallSelectEmitInfo`（`currentId`、`checkedIds` 真值键数组、`current`、`checked`、`index`、旧值等）。卡片 `.wall-item-con` 有点击 `.stop` 不冒泡清选区；点根/头尾/网格外空白冒泡到根会 `resetSelection` 并发 `select`（空选区也发）；`doAndEmit` 总会发 `select`。
- **`open`**：双击卡片触发，载荷为 `WallItem`（含 `index`、`id`、`rawData` 原始行、解析后的 `comType` SFC 组件对象、`comConf` 等——注意 `open` 载荷的 `comType` 是组件 SFC，与 prop 的字符串名不同）。

> 本组件继承 `CommonProps`（`className`、`style`）、`ComRef`、选择与网格布局特性，字段
> 含义见 [共享 Props](../../10.concepts/02-common-props.md)，本篇不再罗列。

## 更多例子

以下 2 个示例按顺序对应注册表 `exampleProps`（示例名与 `exampleProps` 的 `name` 一致；每组 JSON `comConf` 与 XML 标签 props 深等）。与源例有差异处在各示例下注明。

### 简单墙贴（`simple`）

**JSON 配置**

```json
{
  "style": {
    "padding": "var(--ti-gap-b)"
  },
  "itemConStyle": {
    "padding": "var(--ti-gap-b)"
  },
  "layoutHint": "<120>",
  "layout": {
    "gap": "var(--ti-gap-h)"
  },
  "comConf": {
    "preview": {
      "src": {
        "type": "font",
        "value": "=item.icon",
        "style": {
          "fontSize": "48px"
        }
      },
      "height": "64px"
    },
    "text": {
      "text": "=item.name"
    }
  },
  "data": [
    {
      "id": "w1",
      "name": "Alpha",
      "icon": "fas-cat"
    },
    {
      "id": "w2",
      "name": "Bravo",
      "icon": "fas-dog"
    },
    {
      "id": "w3",
      "name": "Charlie",
      "icon": "fas-leaf"
    },
    {
      "id": "w4",
      "name": "Delta",
      "icon": "fas-star"
    }
  ]
}
```

**Vue 标签**

```xml
<TiWall
  :style='{"padding":"var(--ti-gap-b)"}'
  :item-con-style='{"padding":"var(--ti-gap-b)"}'
  layout-hint="&lt;120&gt;"
  :layout='{"gap":"var(--ti-gap-h)"}'
  :com-conf='{"preview":{"src":{"type":"font","value":"=item.icon","style":{"fontSize":"48px"}},"height":"64px"},"text":{"text":"=item.name"}}'
  :data='[{"id":"w1","name":"Alpha","icon":"fas-cat"},{"id":"w2","name":"Bravo","icon":"fas-dog"},{"id":"w3","name":"Charlie","icon":"fas-leaf"},{"id":"w4","name":"Delta","icon":"fas-star"}]' />
```

> 与源例差异说明：源例 data 由 mockWallData 随机生成（simple 17 行、selectable 8 行），此处替换为固定 4 行数据以便稳定复现；其余字段与注册表 exampleProps 一致。

### 可选择（`selectable`）

**JSON 配置**

```json
{
  "canSelect": true,
  "showChecker": true,
  "multi": true,
  "layoutHint": "<120>",
  "comConf": {
    "preview": {
      "src": {
        "type": "font",
        "value": "=item.icon",
        "style": {
          "fontSize": "48px"
        }
      },
      "height": "64px"
    },
    "text": {
      "text": "=item.name"
    }
  },
  "data": [
    {
      "id": "s1",
      "name": "Selectable A",
      "icon": "fab-first-order-alt"
    },
    {
      "id": "s2",
      "name": "Selectable B",
      "icon": "zmdi-android"
    },
    {
      "id": "s3",
      "name": "Selectable C",
      "icon": "fas-file"
    },
    {
      "id": "s4",
      "name": "Selectable D",
      "icon": "fas-file-csv"
    }
  ]
}
```

**Vue 标签**

```xml
<TiWall
  :can-select='true'
  :show-checker='true'
  :multi='true'
  layout-hint="&lt;120&gt;"
  :com-conf='{"preview":{"src":{"type":"font","value":"=item.icon","style":{"fontSize":"48px"}},"height":"64px"},"text":{"text":"=item.name"}}'
  :data='[{"id":"s1","name":"Selectable A","icon":"fab-first-order-alt"},{"id":"s2","name":"Selectable B","icon":"zmdi-android"},{"id":"s3","name":"Selectable C","icon":"fas-file"},{"id":"s4","name":"Selectable D","icon":"fas-file-csv"}]' />
```

> 与源例差异说明：源例 data 由 mockWallData 随机生成（simple 17 行、selectable 8 行），此处替换为固定 4 行数据以便稳定复现；其余字段与注册表 exampleProps 一致。

> 注意：`showChecker: true` 不会渲染内置勾选框 UI（见「行为」），选区变化通过点击卡片与 `select` 事件观察。

## 总结

`TiWall` 是卡片网格/墙贴视图，列宽提示写闭合 `"<120>"`；`showChecker` 无内置勾选 UI、`autoScrollIntoView` 未作开关消费，故保持 `draft`。

## 延伸阅读

- **源码入口**
  - `src/lib/view/wall/ti-wall-index.ts` —— 注册表信息与示例配置。
  - `src/lib/view/wall/ti-wall-types.ts` —— `WallProps`、`WallItem`、`WallEmitter`。
  - `src/lib/view/wall/TiWall.vue` —— 网格、选区与卡片插槽模板。
  - `src/lib/view/wall/use-wall.ts` —— 卡片构建、选区与事件分发。
- **相关文档**
  - 不等高瀑布流：[TiFalls 瀑布贴](ti-falls.md)。
  - 纵向列表：[ti-list](ti-list.md)。
  - 网格布局特性：[use-grid-layout](../../40.features/interaction/use-grid-layout.md)。
  - 选择特性：[use-selectable](../../40.features/interaction/use-selectable.md)。
