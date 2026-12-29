---
title: TiList 列表
keywords: [列表, list, TiList, 选项列表, 单选, 多选, 树形列表, 视图]
status: draft
---

# TiList 列表

## 介绍

`TiList` 是视图类（`VIEW`）的通用纵向列表：把一组数据项按行渲染，每行由"缩进占位 /
树展开指示 / 勾选标记 / 行号 / 图标 / 文字"组成。它既是下拉框、单选多选框的底层列表，
也能通过 `rowIndents` 叠加行缩进，充当简单的树形列表。

数据项默认按 `{ value, text, icon, tip }` 标准选项读取；可以用 `getText` / `getIcon` /
`getTip` / `getValue` 重新映射字段。选区（当前项、勾选项）由 `currentId` / `checkedIds`
双向驱动。

使用时需要注意：

- 默认 `textAsHtml: true`，显示文字按 HTML 渲染（文本会先做 HTML 转义）；`textFormat`
  默认是 `<em>${text}</em><abbr>${tip}</abbr>`，即主文字加粗、备注挂缩写。
- 空数据时渲染内置 `TiRoadblock`（默认文字 `i18n:empty-data`），可用 `emptyRoadblock`
  覆盖。
- 点击列表空白处会清空选区并触发一次 `select`；点击行首的展开指示图标会触发
  `toggle:status`，用于树模式展开收起。

源码目录：`src/lib/view/list/`。

## 例子

最小可用配置如下，JSON（`comConf`）与 Vue 标签两种写法 props 严格等价（均已通过挂载 smoke 与 `vue-tsc` 核验）：

### JSON 配置

```json
{
  "size": "b",
  "currentId": 2,
  "data": [
    {
      "value": 1,
      "text": "第一行"
    },
    {
      "value": 2,
      "text": "第二行"
    }
  ]
}
```

（schema / 动态渲染视角的 `comConf` 对象。）

### Vue 标签调用

```xml
<TiList
  size="b"
  :current-id='2'
  :data='[{"value":1,"text":"第一行"},{"value":2,"text":"第二行"}]' />
```

（等价的 `<TiList ... />` 模板写法。）

## 控件参数

### 数据

- **`data`（`Vars[]`，默认 `[]`）**：列表行数据。行 ID 默认 `getDataId` 为 `data?.id ?? data?.value` 再回退 `` `${dftIdPrefix ?? "row"}-${index}` ``；`ListItem.value` 是该行 ID（`useStdListItem` 的 `getValue` 被覆盖为 `getDataId`；若原始行本身是标准选项形状则保留原 `value`），原始行在 `ListItem.rawData`。
- **`currentId`（`TableRowID | null`，无默认值）**：当前（高亮）行的 ID。
- **`checkedIds`（`CheckedIds<TableRowID>`，无默认值）**：勾选项集合，可为数组、对象映射
  或 `Map`。
- **`getId`（`string | (it, index) => ID`，无默认值）**：从数据行取 ID 的方式；字符串走
  `_.get`，否则用函数。
- **`dftIdPrefix`（`string`，默认 `"row"`）**：取不到行 ID 时的兜底前缀。
- **字段映射 `getText` / `getIcon` / `getTip` / `getValue`**：`getText` 默认取 `item.text ?? item.title ?? item.nickname`，`getIcon` 取 `item.icon`、`getTip` 取 `item.tip`；`getId`（优先）或 `getValue` 参与行 ID 计算。映射与 `textFormat` 闭包在 `useList` 初始化时构建一次（挂载后单独改 `textFormat`/`getText`/`getValue` 不重建闭包；`data`、`autoI18n` 在 computed 内读取有响应性）。
- **`textFormat`（`string | (it, raw) => string`，默认 `"<em>${text}</em><abbr>${tip}</abbr>"`）**：上下文 `{ text, tip, value: 行ID, raw: 原始行 }`。字符串模板先经 `Util.escapeAnyForHtml` 转义上下文；**函数 `textFormat` 返回值直接作为 `displayText` 由 `v-html` 插入、不经 HTML 转义**（返回 `<u>A</u>` 直接渲染标签，须保证可信）。`textAsHtml: false` 时用 `{{ }}` 插值，模板标签按字面文本显示。
- **行缩进 `rowIndents` / `rowStauts` / `rowIndicators` / `getRowIcon`**：源码真实拼写即 **`rowStauts`**（不是 `rowStatus`），状态类型为 `RowIndentStatus`（`'open' | 'closed'`）。`rowIndents` 与 `rowStauts` 类型为 `Map`（代码 `.get(id)`，不能传普通对象）；仅 `props.rowStauts` 为真才计算缩进/`rowStatus`/`indicator`；`rowIndicators` 无代码默认。展开指示 `.as-indicator.for-node` 用 `v-html` 渲染并 `@click.stop` 发 `toggle:status`。

### 行为

- **`multi`（`boolean`，无默认值）**：是否多选。
- **`minChecked` / `maxChecked`（`number`，无默认值）**：勾选数量上下限。
- **`canSelect`（`boolean`，默认 `true`）**：行是否可点选。
- **`showChecker`（`boolean`，无默认值）**：与 `markerIcons`、`multi`、`it.canCheck` 共同决定，非单独开关——`markerIcons` 为非 `"auto"` 元组直接用；`"auto"` 时 multi 方框对、否则圆框对；未传 `markerIcons` 时 `showChecker ?? multi` 为真用方框对。渲染条件 `v-if="MarkerIcons && it.canCheck"`，而 `canCheckItem` 默认 `multi` 真时 true 否则 false，故实测 `multi:true` 默认也显示勾选框、`multi:false, showChecker:true` 默认不显示 `.as-check`；点 `.as-check`（`.stop`）调 `OnItemCheck` 并发 `select`。
- **`autoPickCurrent`（`boolean`，默认 `true`）**：勾选时是否自动确定一个当前项。
- **`canSelectItem` / `canCheckItem`（`Vars | Vars[] | CanItemMatch`，无默认值）**：按
  条件控制哪些行可点选 / 可勾选。
- **`markerIcons`（`[IconInput, IconInput] | "auto"`，无默认值）**：勾选标记的两态图标。
- **`canHover`（`boolean`，默认 `true`）**：是否启用行 hover 高亮。
- **`highlightChecked`（`boolean`，默认 `true`）**：勾选项是否突出背景。
- **`allowUserSelect`（`boolean`，默认 `false`）**：是否允许鼠标选中文字。
- **`textAsHtml`（`boolean`，默认 `true`）**：显示文字是否按 HTML 渲染。
- **`forceShowRowIconPart`（`"auto" | "no" | "yes"`，默认 `"auto"`）**：是否强制显示图标
  列，保证列表对齐。
- **`autoScrollIntoView`（`boolean`，无默认值）**：**当前未作为开关消费**（T09-F12）。watch（带 `_.isEqual` 守卫、immediate）未判断本 prop 真假，nextTick 后都会滚首个真值勾选 ID（非 `currentId`，无勾选不滚）到视口中心、`behavior: "instant"`。`defineExpose` 仅暴露 `scrollIntoViewByIndex`（不暴露 `scrollCheckedIntoView`）。
- **`scrollViewPort`（`() => HTMLElement`，无默认值）**：自动滚动时指定的滚动视口容器。
- **`autoI18n`（`boolean`，默认 `true`）**：是否对 `text` / `tip` 做 `i18n:` 解析。

### 外观

- **`size`（`AspectSize`，默认 `"m"`）**：列表字号分级 `t / s / m / b / h`。
- **`borderStyle`（`CssBorderStyle | null`，无默认值）**：行边线样式（如 `solid` /
  `dashed` / `dotted`）。
- **`showIndexFrom`（`number`，无默认值）**：指定后每行显示起始行号。
- **`tipWidth`（`string`，默认 `"1fr"`）**：备注栏宽度。
- **`getRowType`（`GetDataLogicTypeOptions`，无默认值）**：为行计算状态色，挂 `is-<type>` 类；行逻辑类型判定 hook 见 [use-data-logic-type](../../40.features/value/use-data-logic-type.md)。
- **`styleSheet`（`string | CssSheet[]`，无默认值）**：注入到列表作用域的自定义样式表。
- **`emptyRoadblock`（`RoadblockProps`，无默认值）**：空数据时的占位标牌配置。

### 回调

- **`getRowType`**：见外观，返回行状态色。
- **字段映射类回调**（`getText` / `getIcon` / `getTip` / `getValue`）与 `textFormat`
  格式化函数：均在构建每行显示内容时调用。

### 嵌套

- **`head`（`TextFragment`）**：列表顶部扩展区，默认渲染 `TiTextSnippet`，也可用同名
  `slot="head"` 完全替换。
- **`tail`（`TextFragment`）**：列表底部扩展区，同上，可用 `slot="tail"` 替换。
- **空态**：`NotItems` 时在 `.ti-list` 直接子级渲染 `<div class="empty-tip"><TiRoadblock .../></div>`，位置在 `head` 之后、`<main>` 与 `tail` 之前。`emptyRoadblock` 与默认 `{icon:"fas-list", text:"i18n:empty-data", autoI18n:true, mode:"auto", layout:"B", size:"small", opacity:"faint"}` 浅合并（默认 `size:"small"` 为源码字符串字面量）。`styleSheet` 会加随机 `data-ti-scope` 前缀作用域。

### 事件

- **`select`**：点选、勾选或点空白清空选择时触发（点击空白时若 `Dom.closest(target, ".list-item")` 命中行内元素则忽略），载荷为 `SelectEmitInfo`（`currentId` 空时归一为 `null`、`checkedIds` 真值键数组、`oldCheckedIds` 克隆 `Map` 等；源码 `getCurrentData` 内部用 `isDataChecked` 找第一条勾选数据，`current` 不一定等于 `currentId` 对应行，属共享 `use-selectable` legacy 行为，本任务不改）。multi 下 `updateSelection` 会把 `currentId` 也放进内部 `checkedIds` Map。
- **`open`**：绑定 `@dblclick.left` 双击行时触发，载荷为该行 `ListItem`（`value` 为行 ID，`rawData` 为原始行）。
- **`toggle:status`**：点击行首展开指示图标（`@click.stop`）触发，载荷 `{ id: 行ID, currentStatus }`（`currentStatus` 为 `'open' | 'closed'`）。

> 本组件继承 `CommonProps`（`className`、`style`）与选择 / 标准选项 / 行缩进特性，字段
> 含义见 [共享 Props](../../10.concepts/02-common-props.md)，本篇不再罗列。

## 更多例子

以下 5 个示例按顺序对应注册表 `exampleProps`（示例名与 `exampleProps` 的 `name` 一致；每组 JSON `comConf` 与 XML 标签 props 深等）。与源例有差异处在各示例下注明。

### 简单列表（`simple`）

**JSON 配置**

```json
{
  "className": "border-solid fit-parent",
  "size": "b",
  "currentId": 3,
  "checkedIds": [
    3
  ],
  "data": [
    {
      "value": 1,
      "text": "This is a DOG"
    },
    {
      "value": 2,
      "text": "This is a CAT"
    },
    {
      "value": 3,
      "text": "This is a HIPPO"
    },
    {
      "value": 4,
      "text": "This is a FROG"
    },
    {
      "value": 5,
      "text": "This is a LIZARD"
    },
    {
      "value": 6,
      "text": "This is a FISH"
    }
  ]
}
```

**Vue 标签**

```xml
<TiList
  class-name="border-solid fit-parent"
  size="b"
  :current-id='3'
  :checked-ids='[3]'
  :data='[{"value":1,"text":"This is a DOG"},{"value":2,"text":"This is a CAT"},{"value":3,"text":"This is a HIPPO"},{"value":4,"text":"This is a FROG"},{"value":5,"text":"This is a LIZARD"},{"value":6,"text":"This is a FISH"}]' />
```

### 带图标列表（`with_icon`）

**JSON 配置**

```json
{
  "className": "border-dashed fit-parent",
  "size": "b",
  "currentId": null,
  "checkedIds": {},
  "data": [
    {
      "value": 1,
      "text": "This is a DOG",
      "icon": "fas-dog"
    },
    {
      "value": 2,
      "text": "This is a CAT",
      "icon": "fas-cat"
    },
    {
      "value": 3,
      "text": "This is a HIPPO",
      "icon": "fas-hippo"
    },
    {
      "value": 4,
      "text": "This is a FROG",
      "icon": "fas-frog"
    },
    {
      "value": 5,
      "text": "This is a LIZARD"
    },
    {
      "value": 6,
      "text": "This is a FISH",
      "icon": "fas-fish"
    }
  ]
}
```

**Vue 标签**

```xml
<TiList
  class-name="border-dashed fit-parent"
  size="b"
  :current-id='null'
  :checked-ids='{}'
  :data='[{"value":1,"text":"This is a DOG","icon":"fas-dog"},{"value":2,"text":"This is a CAT","icon":"fas-cat"},{"value":3,"text":"This is a HIPPO","icon":"fas-hippo"},{"value":4,"text":"This is a FROG","icon":"fas-frog"},{"value":5,"text":"This is a LIZARD"},{"value":6,"text":"This is a FISH","icon":"fas-fish"}]' />
```

### 带备注列表（`with_tip`）

**JSON 配置**

```json
{
  "className": "tip-block fit-parent",
  "size": "m",
  "currentId": null,
  "checkedIds": {},
  "data": [
    {
      "value": 1,
      "text": "This is a DOG",
      "tip": "Dogs are natural chewers and bones provide them with a satisfying activity that can help clean their teeth and keep them mentally stimulated. "
    },
    {
      "value": 2,
      "text": "This is a CAT",
      "tip": "Cats are obligate carnivores, which means that they require a diet high in protein and fish is a good source of protein for them."
    },
    {
      "value": 3,
      "text": "This is a HIPPO",
      "tip": "Hippo like bath"
    },
    {
      "value": 4,
      "text": "This is a FROG"
    },
    {
      "value": 5,
      "text": "This is a LIZARD"
    },
    {
      "value": 6,
      "text": "This is a FISH"
    }
  ]
}
```

**Vue 标签**

```xml
<TiList
  class-name="tip-block fit-parent"
  size="m"
  :current-id='null'
  :checked-ids='{}'
  :data='[{"value":1,"text":"This is a DOG","tip":"Dogs are natural chewers and bones provide them with a satisfying activity that can help clean their teeth and keep them mentally stimulated. "},{"value":2,"text":"This is a CAT","tip":"Cats are obligate carnivores, which means that they require a diet high in protein and fish is a good source of protein for them."},{"value":3,"text":"This is a HIPPO","tip":"Hippo like bath"},{"value":4,"text":"This is a FROG"},{"value":5,"text":"This is a LIZARD"},{"value":6,"text":"This is a FISH"}]' />
```

### 多选带图标（`multi_with_icon`）

**JSON 配置**

```json
{
  "className": "border-dotted fit-parent",
  "size": "b",
  "currentId": null,
  "checkedIds": {},
  "multi": true,
  "canSelect": true,
  "data": [
    {
      "value": 1,
      "text": "This is a DOG",
      "icon": "fas-dog"
    },
    {
      "value": 2,
      "text": "This is a CAT",
      "icon": "fas-cat"
    },
    {
      "value": 3,
      "text": "This is a HIPPO",
      "icon": "fas-hippo"
    },
    {
      "value": 4,
      "text": "This is a FROG",
      "icon": "fas-frog"
    },
    {
      "value": 5,
      "text": "This is a LIZARD"
    },
    {
      "value": 6,
      "text": "This is a FISH",
      "icon": "fas-fish"
    }
  ]
}
```

**Vue 标签**

```xml
<TiList
  class-name="border-dotted fit-parent"
  size="b"
  :current-id='null'
  :checked-ids='{}'
  :multi='true'
  :can-select='true'
  :data='[{"value":1,"text":"This is a DOG","icon":"fas-dog"},{"value":2,"text":"This is a CAT","icon":"fas-cat"},{"value":3,"text":"This is a HIPPO","icon":"fas-hippo"},{"value":4,"text":"This is a FROG","icon":"fas-frog"},{"value":5,"text":"This is a LIZARD"},{"value":6,"text":"This is a FISH","icon":"fas-fish"}]' />
```

### 多选带备注（`multi_with_tip`）

**JSON 配置**

```json
{
  "className": "tip-block border-dotted fit-parent",
  "size": "m",
  "multi": true,
  "currentId": 4,
  "checkedIds": {
    "1": true,
    "4": true,
    "5": true
  },
  "data": [
    {
      "value": 1,
      "text": "This is a DOG",
      "icon": "fas-dog",
      "tip": "Dogs are natural chewers and bones provide them with a satisfying activity that can help clean their teeth and keep them mentally stimulated. "
    },
    {
      "value": 2,
      "text": "This is a CAT",
      "icon": "fas-cat",
      "tip": "Cats are obligate carnivores, which means that they require a diet high in protein and fish is a good source of protein for them."
    },
    {
      "value": 3,
      "text": "This is a HIPPO",
      "icon": "fas-hippo",
      "tip": "Hippo like bath"
    },
    {
      "value": 4,
      "text": "This is a FROG",
      "icon": "fas-frog"
    },
    {
      "value": 5,
      "text": "This is a LIZARD"
    },
    {
      "value": 6,
      "text": "This is a FISH",
      "icon": "fas-fish"
    }
  ]
}
```

**Vue 标签**

```xml
<TiList
  class-name="tip-block border-dotted fit-parent"
  size="m"
  :multi='true'
  :current-id='4'
  :checked-ids='{"1":true,"4":true,"5":true}'
  :data='[{"value":1,"text":"This is a DOG","icon":"fas-dog","tip":"Dogs are natural chewers and bones provide them with a satisfying activity that can help clean their teeth and keep them mentally stimulated. "},{"value":2,"text":"This is a CAT","icon":"fas-cat","tip":"Cats are obligate carnivores, which means that they require a diet high in protein and fish is a good source of protein for them."},{"value":3,"text":"This is a HIPPO","icon":"fas-hippo","tip":"Hippo like bath"},{"value":4,"text":"This is a FROG","icon":"fas-frog"},{"value":5,"text":"This is a LIZARD"},{"value":6,"text":"This is a FISH","icon":"fas-fish"}]' />
```

## 总结

`TiList` 是单/多选列表；行 ID 默认 `id ?? value`，`rowStauts` 拼写与 `Map` 类型已如实披露；`autoScrollIntoView` 未作开关消费，故保持 `draft`。

## 延伸阅读

- **源码入口**
  - `src/lib/view/list/ti-list-index.ts` —— 注册表信息与示例配置。
  - `src/lib/view/list/ti-list-types.ts` —— `ListProps`、`ListAspect`、`ListEmitter`。
  - `src/lib/view/list/TiList.vue` —— 行模板与选区、缩进接线。
  - `src/lib/view/list/use-list.ts` —— 标准选项、勾选图标、选区事件分发。
- **相关文档**
  - 行逻辑类型判定 hook：[use-data-logic-type](../../40.features/value/use-data-logic-type.md)。
  - 树形列表：[ti-tree](ti-tree.md)。
  - 固定网格墙贴：[ti-wall](ti-wall.md)。
  - 多列表格：[ti-table](ti-table.md)。
  - 选区特性：[use-selectable](../../40.features/interaction/use-selectable.md)；标准选项：[use-std-list-item](../../40.features/interaction/use-std-list-item.md)；行缩进：[use-row-indent](../../40.features/interaction/use-row-indent.md)。
