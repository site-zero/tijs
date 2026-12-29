---
title: TiCrumb 面包屑导航条
keywords: [面包屑, crumb, breadcrumb, TiCrumb, 导航, 路径导航, TILE]
status: draft
---

# TiCrumb 面包屑导航条

## 介绍

`TiCrumb` 是小片类（`TILE`）的面包屑导航条，用来在页面顶部或卡片头部展示「当前位置」的
层级路径，例如 `Plant / Tree / Pine Tree`。每一项可以带图标和文字，项与项之间用分隔符隔开，
点击任意一项会触发一次 `change`，由外层决定跳转到哪一级。

它不收集表单值、不弹出面板；层级数据来自 `data`，当前停在哪一级由 `value` 指定。除了中间的
路径项，还可以在头部 / 尾部插入一段说明文字（`head`、`tail`）或通过同名插槽完全替换。

使用时需要注意：

- 项的 ID：标准选项形状取 `value`；非标准形状默认按 `it.id || it.value`（`id` 优先，回退 `value`，`||` 而非 `??`）计算；用 `getValue` 可改取其他字段或自定义函数（完整判定顺序见下方 `getValue`）。
- 当前项由 `value` 与项 ID 相等判定，会被加上 `is-current` 样式类；不是最后一项才会渲染
  分隔符。
- 点击项时按 `emitValueType` 决定 `change` 载荷是 ID、标准项还是原始项；项 ID 为空时载荷
  固定为 `null`。

源码目录：`src/lib/tile/crumb/`。

## 例子

最小可用配置如下，JSON（`comConf`）与 Vue 标签两种写法 props 严格等价（均已通过挂载 smoke 与 `vue-tsc` 核验）：

### JSON 配置

```json
{
  "data": [
    {
      "value": "home",
      "text": "首页"
    },
    {
      "value": "docs",
      "text": "文档"
    },
    {
      "value": "api",
      "text": "API"
    }
  ],
  "value": "docs"
}
```

（schema / 动态渲染视角的 `comConf` 对象。）

### Vue 标签调用

```xml
<TiCrumb
  :data='[{"value":"home","text":"首页"},{"value":"docs","text":"文档"},{"value":"api","text":"API"}]'
  value="docs" />
```

（等价的 `<TiCrumb ... />` 模板写法。）

## 控件参数

### 数据

- **`data`（`Vars[]`，无默认值）**：面包屑层级数据数组，每项是一个原始数据对象；会经
  `getIcon / getText / getTip / getValue` 归一化成标准选项项后渲染。
- **`value`（`TableRowID | null | undefined`，无默认值）**：当前选中项 ID；当前项判定为宽松相等 `props.value == item.value`（如 `"1"` 可命中数值 `1`），命中挂 `is-current` 类（否则 `no-current`）。
- **`getValue`（`string | ((it: Vars, index?) => TableRowID)`，无默认值）**：默认 ID 顺序（T09-F09）分两支：源码 `toStdItem` **先判 `isStdOptionItem(it)`**（键全在 `icon/text/tip/className/value/style` 内且 `value` 为 `string`/`number`/`null`）——标准形状**原样返回该项、不调 `getValue`**，其 `value` 即项 ID；非标准形状才走 `getValue`（字符串 `_.get(it, k)`、函数直调，缺省 `it.id || it.value`——是 `||` 非 `??`，`id: ""`/`id: 0` 也回退 `value`），为 nil 再回退下标 `index`（`?? index`）。实测 `{id:"ID1",value:"V1",text:"Both"}`、`{value:"V2",text:"StdOnly"}`、`{id:"ID3",text:"IdOnly"}`、`{text:"Neither"}` 四项 ID 依次为 `["ID1", "V2", "ID3", 3]`。同时含 `id` 与 `value` 且想按 `value` 高亮时需显式传 `getValue` 并对齐 `value` prop。
- **`getIcon`（`string | Convertor<Vars, IconInput | undefined>`，无默认值）**：从原始对象取
  每项前缀图标，默认取 `icon` 字段。
- **`getText`（`string | Convertor<Vars, string | undefined>`，无默认值）**：从原始对象取每项
  文字，默认取 `text`（回退 `title`、`nickname`）字段。
- **`getTip`（`string | Convertor<Vars, string | undefined>`，无默认值）**：默认取 `tip` 字段（`getText` 默认回退链 `text ?? title ?? nickname`，`getIcon` 默认 `icon`）。
- **`emptyRoadblock`（`{ text?: string; icon?: IconInput }`，无默认值）**：没有数据项时的占位
  信息；类型已声明，当前版本视图未接线，保留备用。

### 行为

- **`emitValueType`（`"id" | "std-item" | "raw-item"`，默认 `"id"`）**：点击项时 `change` 载荷形态——`"id"` 发项 ID；`"raw-item"` 以 `_.find(RawItems, it => id == _get_id(it))` 取第一个匹配原始行深拷贝（重复 ID 取第一条）；`"std-item"` 在 `CrumbItems` 中找 `id == it.value` 的第一项深拷贝（含 `index`、`current` 等 `CrumbItem` 字段）；其他字符串 `console.warn` 且不发事件；项 ID 为 nil 发 `change(null)`。

### 外观

- **`type`（`LogicType`，无默认值）**：项的状态色，映射到 `--ti-color-*` 系列变量。
- **`separator`（`IconInput`，默认 `"zmdi-chevron-right"`）**：项之间的分隔符；最后一项后面
  不渲染。
- **`sepType`（`CrumbItemSepType`，无默认值）**：分隔符形态，`"icon"` 把 `separator` 当图标
  渲染，`"text"` 当文字渲染；缺省按 `"icon"`。
- **`itemFontSize`（`AspectSize`，无默认值）**：项字号分级 `t / s / m / b / h`，映射到
  `--ti-fontsz-*`。
- **`itemPadding`（`AspectSize`，无默认值）**：映射 `--item-boxpad: var(--ti-box-pad-*)`（本任务已修复错读 `itemFontSize` 的串线，T09-F10）。
- **`itemRadius`（`AspectSize`，无默认值）**：映射 `--item-radius: var(--ti-measure-r-*)`（本任务已修复串线）；`itemFontSize` 对应 `--item-fontsz`。全不传时不输出这三个 CSS 变量。
- **`currentItemStyle`（`Vars`，无默认值）**：当前项追加的内联样式，合并进当前项的 `style`。
- **`currentItemClass`（`string`，无默认值）**：类型已声明，视图未消费，保留备用。
- **`className` / `style` 落点**：根 `<div class="ti-crumb" :style="TopStyle">` **未绑定 `props.className`**（不落到根类）；`props.style` 最后合并进根 `TopStyle`。分隔符仅在非最后一项且 `separator` truthy 时渲染（`sepType` 非 `"icon"` 时按文本插值），元素上另有多余静态属性 `iv`。

### 回调

本组件无此组参数。

### 嵌套

- **`head`（`TextSnippetProps`）**：默认 `<TiTextSnippet v-bind="props.head" />` 渲染；**不会把内部适配事件向外转发到 `TiCrumb`**。注册表 `with-head` 源例的 `events: { "click-button": true }` 点击头部按钮后不会有任何事件从 `TiCrumb` 发出（`TiButton` 实际发 `click` 而非 `click-button`，且 `TiCrumb` 无转发监听）。处理头部点击请用 `#head` 插槽（已实测可用）。
- **`tail`（`TextSnippetProps`）**：路径条尾部一段说明文字，渲染方式同 `head`。
- **`head` 插槽**：声明后替换默认的 `head` 渲染内容。
- **`tail` 插槽**：声明后替换默认的 `tail` 渲染内容。

### 事件

- **`change`**：点击某个面包屑项时触发；载荷形态由 `emitValueType` 决定（ID / 标准项 / 原始
  项），项 ID 为空时载荷固定为 `null`。

> 本组件同时继承 `CommonProps`（`className`、`style`），字段含义见
> [共享 Props](../../10.concepts/02-common-props.md)，本篇不再罗列。

## 更多例子

以下 3 个示例按顺序对应注册表 `exampleProps`（示例名与 `exampleProps` 的 `name` 一致；每组 JSON `comConf` 与 XML 标签 props 深等）。与源例有差异处在各示例下注明。

### 简单面包屑（`simple`）

**JSON 配置**

```json
{
  "itemFontSize": "m",
  "itemPadding": "m",
  "itemRadius": "m",
  "type": "success",
  "data": [
    {
      "value": "plant",
      "text": "Plant"
    },
    {
      "value": "tree",
      "text": "Tree"
    },
    {
      "value": "pine",
      "text": "Pine Tree"
    }
  ],
  "value": null
}
```

**Vue 标签**

```xml
<TiCrumb
  item-font-size="m"
  item-padding="m"
  item-radius="m"
  type="success"
  :data='[{"value":"plant","text":"Plant"},{"value":"tree","text":"Tree"},{"value":"pine","text":"Pine Tree"}]'
  :value='null' />
```

### 带图标（`with-icon`）

**JSON 配置**

```json
{
  "itemFontSize": "m",
  "itemPadding": "m",
  "itemRadius": "m",
  "type": "success",
  "data": [
    {
      "value": "a",
      "text": "Animal",
      "icon": "fas-paw"
    },
    {
      "value": "dog",
      "text": "Dog",
      "icon": "fas-dog"
    },
    {
      "value": "W_C",
      "text": "Wang Cai",
      "icon": "fas-shield-dog"
    }
  ],
  "value": "W_C"
}
```

**Vue 标签**

```xml
<TiCrumb
  item-font-size="m"
  item-padding="m"
  item-radius="m"
  type="success"
  :data='[{"value":"a","text":"Animal","icon":"fas-paw"},{"value":"dog","text":"Dog","icon":"fas-dog"},{"value":"W_C","text":"Wang Cai","icon":"fas-shield-dog"}]'
  value="W_C" />
```

### 定制头部（`with-head`）

**JSON 配置**

```json
{
  "head": {
    "comType": "TiButton",
    "comConf": {
      "text": "Click Me ^_^"
    },
    "events": {
      "click-button": true
    }
  },
  "type": "danger",
  "data": [
    {
      "value": "a",
      "text": "Animal",
      "icon": "fas-paw"
    },
    {
      "value": "dog",
      "text": "Dog",
      "icon": "fas-dog"
    },
    {
      "value": "W_C",
      "text": "Wang Cai",
      "icon": "fas-shield-dog"
    }
  ],
  "value": "W_C"
}
```

**Vue 标签**

```xml
<TiCrumb
  :head='{"comType":"TiButton","comConf":{"text":"Click Me ^_^"},"events":{"click-button":true}}'
  type="danger"
  :data='[{"value":"a","text":"Animal","icon":"fas-paw"},{"value":"dog","text":"Dog","icon":"fas-dog"},{"value":"W_C","text":"Wang Cai","icon":"fas-shield-dog"}]'
  value="W_C" />
```

> 注意：本示例与注册表 `with-head` 的 `comConf` 完全一致；点击头部按钮不会向外发出 `click-button`（原因见上文「嵌套」），需处理头部交互请改用 `#head` 插槽。

## 总结

`TiCrumb` 展示路径层级；默认 ID 先判标准选项形状再走 `getValue`，`itemPadding`/`itemRadius` 变量串线已修复。`emptyRoadblock`/`currentItemClass`/根 `className` 未消费，故保持 `draft`。

## 延伸阅读

- **源码入口**
  - `src/lib/tile/crumb/ti-crumb-index.ts` —— 注册表信息与示例配置。
  - `src/lib/tile/crumb/ti-crumb-types.ts` —— `CrumbProps`、`CrumbEmitter`、`CrumbItem`。
  - `src/lib/tile/crumb/TiCrumb.vue` —— 视图与头 / 尾插槽。
  - `src/lib/tile/crumb/use-ti-crumb-api.ts` —— 项归一化、当前级判定与点击分发。
- **相关文档**
  - 项数据到图 / 文 / 提示的归一化规则：`src/lib/_features/use-std-list-item.ts`。
  - 状态色与尺度变量：[样式系统](../../10.concepts/05-style-system.md)。
  - 头尾说明文字：[TiTextSnippet 文字片段](./ti-text-snippet.md)。
