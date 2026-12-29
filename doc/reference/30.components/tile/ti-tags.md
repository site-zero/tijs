---
title: TiTags 标签组
keywords: [标签组, tags, TiTags, tag, 标签, 可编辑, 可排序, 过滤条件, TILE]
status: done
---

# TiTags 标签组

## 介绍

`TiTags` 是小片类（`TILE`）的标签组展示与轻交互控件，把一组 `TagItem` 渲染成一排并列小
标签。它支持三种数据形态：已经是 `TagItem[]` 的标准项数组、需要逐项翻译的数组、以及一个
`Vars` 对象（按键展开成 `键: 值` 标签，常用于展示过滤条件）。

在只读模式下它就是一排标签；开启 `editable` 后每个标签带上关闭按钮，可移除、可拖拽排序；
还能在尾部挂一个 `TiActionBar` 动作条。

使用时需要注意：

- `value` 为数组时按 `TagItem[]` 渲染；为 `Vars` 对象时逐键展开，标题取自 `nameTranslator`。
- `valueIsMatcher` 缺省时自动判断：数组值当作普通值，对象值当作匹配条件（影响值翻译方式），
  可显式 `true / false` 覆盖。
- `editable` 才会出现关闭按钮并启用拖拽排序；移除数组型值发 `remove`，移除对象型值发
  `change`（去掉对应键后的新对象）。

源码目录：`src/lib/tile/tags/`。

## 例子

最小可用配置如下，JSON（`comConf`）与 Vue 标签两种写法 props 严格等价（均已通过挂载 smoke 与 `vue-tsc` 核验）：

### JSON 配置

```json
{
  "value": [
    {
      "value": "red",
      "text": "红色"
    },
    {
      "value": "green",
      "text": "绿色"
    }
  ]
}
```

（schema / 动态渲染视角的 `comConf` 对象。）

### Vue 标签调用

```xml
<TiTags
  :value='[{"value":"red","text":"红色"},{"value":"green","text":"绿色"}]' />
```

（等价的 `<TiTags ... />` 模板写法。）

## 控件参数

### 数据

- **`value`（`TagItem[] | Vars`，无默认值）**：标签数据；数组时每项是一个标签项（`icon` /
  `text` / `tip` / `type` / `value` / `name`），对象时逐键展开成 `标题: 值` 标签。
- **`placeholder`（`string`，默认 `"i18n:nil-content"`）**：没有标签时显示的占位文本，经
  `autoI18n` 解析。
- **`autoI18n`（`boolean`，默认 `true`）**：是否对占位文本做 `i18n:` 前缀解析。
- **`valueTranslators`（`ValueTranslatorProps.valueTranslators`，无默认值）**：把标签值
  （尤其匹配条件值）翻译成展示文字的转换器集；机制见 [use-value-translator](../../40.features/value/use-value-translator.md)。
- **`valueIsMatcher`（`boolean`，默认 `undefined`）**：值是否视为匹配条件；`undefined` 时
  按数据形态自动判断（数组否、对象是）。
- **`nameTranslator`（`Record<string, string | TagNameInfo | TagNameTranslator>`，无默认值）**：
  对象型值逐键展开时，把字段名翻译成标题；键 `"*"` 表示对所有字段生效。

### 行为

- **`editable`（`boolean`，无默认值）**：开启后显示关闭按钮并启用拖拽排序（`remove`/`change` 不自动改写 `props.value`，需外层回写）。legacy 边界：`useTagsSortable` 的 `enabled` 是初始化快照，初始 `editable: false` 后改 `true` 不新建 Sortable 实例（需初始 `true`；从 `true` 切 `false` 销毁实例）。
- **`tagClickable`（`boolean`，无默认值）**：开启后点标签文字区发 `click-tag`（不发组 `click`）；falsy 时点标签发组 `click`（详见「事件」）。
- **`nowrap`（`boolean`，无默认值）**：强制标签不换行。
- **`actions`（`ActionBarProps`，无默认值）**：尾部动作条配置，默认 `undefined` 不渲染；注意 `{ items: [] }` 实测仍渲染一个空的 `.ti-actionbar` 外壳（不是“显式关闭”开关）。
- **`vars`（`Vars`，无默认值）**：动作条的上下文变量，除非 `actions` 自带 `vars` 否则用作其
  上下文。

### 外观

- **`defaultTagType`（`LogicType`，无默认值）**：未指定 `type` 的标签默认状态色。
- **`defaultTagClass`（`any`，无默认值）**：所有标签默认追加的样式类。
- **`defaultTagStyle`（`Vars`，无默认值）**：所有标签默认追加的内联样式。
- **`defaultTagAspect`（`LabelAspectProps`，无默认值）**：透传给内部每个 `TiLabel` 的外观
  属性（颜色模式、字号、内边距等）。
- **`title`（`string`，无默认值）**：前缀标题，视图直接 `I18n.text(props.title)`，不受 `autoI18n` 影响（`autoI18n` 只管 `placeholder` 占位文本）。
- **`showBoreder`（`CssBorderStyle`，无默认值）**：整体外框边框样式（源码字段名即
  `showBoreder`）；设置后渲染 `show-border` 类与 `--box-border` 变量。
- **`boxFontSize`（`AspectSize`，默认 `"t"`）**：字号分级。
- **`boxPadding`（`AspectSize`，默认 `"s"`）**：内边距分级。
- **`boxRadius`（`AspectSize | "none"`，默认 `"s"`）**：圆角分级。

### 回调

本组件无此组参数（标签内容由数据决定，动作条由 `actions` 配置）。

### 嵌套

本组件未提供插槽；标签由 `value` 渲染，动作条由 `actions` 配置，不支持通过 slot 替换。

### 事件

- **`click`**：`tagClickable` 为 falsy 时点击某个标签即触发一次（内部 `TiLabel` `capture-click` 在 `.ti-label` 根 `stopPropagation`，不会重复冒泡；点前缀图标冒泡到 `.ti-label` 根也只发 1 次）；点组根空白区同样发 `click`，无业务载荷。
- **`click-tag`**：`tagClickable` truthy 时点标签文字区触发，载荷为内部加载后的该 `TagItem`（`value` 可能已被 `valueTranslators` 翻译替换），此时组 `click` 不再发。
- **`remove`**：`editable` 且 `value` 为数组时点击关闭图标（`.at-suffix`，`@click.left.stop`）触发，载荷为被移除 `TagItem`，原数组不被修改。
- **`change`**：`editable` 且 `value` 为 `Vars` 对象时移除标签触发，载荷为 `_.omit` 去掉对应键后的新对象（与旧值相等则不发）。
- **`sorted`**：`TagsEmitter` 已声明 `(event: "sorted", payload: TagItem[]): void`；拖拽结束时发出深拷贝 `TagItem[]`，但源码 `onEnd` 是**交换两个位置（swap）而非 splice 移动**（`[a,b,c]` 下标 0→2 得 `[c,b,a]`），`oldIndex === newIndex` 或越界不发，约 1 秒后复位拖拽标记。
- **`fire`**：原样转发尾部动作条的 `ActionBarEvent`（`{ name, payload }`），与上传控件的 `fire` 载荷形态不同。

> 本组件同时继承 `CommonProps`（`className`、`style`），字段含义见
> [共享 Props](../../10.concepts/02-common-props.md)，本篇不再罗列。

## 更多例子

以下 5 个示例按顺序对应注册表 `exampleProps`（示例名与 `exampleProps` 的 `name` 一致；每组 JSON `comConf` 与 XML 标签 props 深等）。与源例有差异处在各示例下注明。

### 简单标签（`simple`）

**JSON 配置**

```json
{
  "value": [
    {
      "value": "red"
    },
    {
      "value": "orange"
    },
    {
      "value": "yellow"
    },
    {
      "value": "green"
    },
    {
      "value": "cyan"
    },
    {
      "value": "blue"
    },
    {
      "value": "purple"
    }
  ]
}
```

**Vue 标签**

```xml
<TiTags
  :value='[{"value":"red"},{"value":"orange"},{"value":"yellow"},{"value":"green"},{"value":"cyan"},{"value":"blue"},{"value":"purple"}]' />
```

### 带图标（`with_icon`）

**JSON 配置**

```json
{
  "defaultTagType": "disable",
  "value": [
    {
      "value": "red",
      "icon": "zmdi-coffee"
    },
    {
      "value": "orange",
      "icon": "zmdi-cocktail"
    },
    {
      "value": "yellow",
      "icon": "zmdi-cutlery"
    },
    {
      "value": "green",
      "icon": "zmdi-favorite"
    }
  ]
}
```

**Vue 标签**

```xml
<TiTags
  default-tag-type="disable"
  :value='[{"value":"red","icon":"zmdi-coffee"},{"value":"orange","icon":"zmdi-cocktail"},{"value":"yellow","icon":"zmdi-cutlery"},{"value":"green","icon":"zmdi-favorite"}]' />
```

### 可编辑标签（`editable`）

**JSON 配置**

```json
{
  "nowrap": true,
  "editable": true,
  "defaultTagType": "text",
  "value": [
    {
      "value": "red",
      "icon": "zmdi-coffee"
    },
    {
      "value": "orange",
      "icon": "zmdi-cocktail"
    },
    {
      "value": "yellow",
      "icon": "zmdi-cutlery"
    },
    {
      "value": "green",
      "icon": "zmdi-favorite"
    }
  ]
}
```

**Vue 标签**

```xml
<TiTags
  :nowrap='true'
  :editable='true'
  default-tag-type="text"
  :value='[{"value":"red","icon":"zmdi-coffee"},{"value":"orange","icon":"zmdi-cocktail"},{"value":"yellow","icon":"zmdi-cutlery"},{"value":"green","icon":"zmdi-favorite"}]' />
```

### 普通对象（`data_raw`）

**JSON 配置**

```json
{
  "nowrap": true,
  "editable": true,
  "valueIsMatcher": false,
  "defaultTagType": "warn",
  "value": {
    "name": "Blue Tiger",
    "speed": 200
  },
  "nameTranslator": {
    "name": "Name",
    "speed": "Speed"
  }
}
```

**Vue 标签**

```xml
<TiTags
  :nowrap='true'
  :editable='true'
  :value-is-matcher='false'
  default-tag-type="warn"
  :value='{"name":"Blue Tiger","speed":200}'
  :name-translator='{"name":"Name","speed":"Speed"}' />
```

### 过滤条件（`data_matcher`）

**JSON 配置**

```json
{
  "nowrap": true,
  "editable": true,
  "defaultTagType": "warn",
  "value": {
    "name": "Pdvvddh*",
    "age": "[18,45]"
  },
  "nameTranslator": {
    "name": "Name",
    "age": "Age"
  }
}
```

**Vue 标签**

```xml
<TiTags
  :nowrap='true'
  :editable='true'
  default-tag-type="warn"
  :value='{"name":"Pdvvddh*","age":"[18,45]"}'
  :name-translator='{"name":"Name","age":"Age"}' />
```

## 总结

`TiTags` 适合标签展示、移除与轻量排序；`click`/`click-tag` 范围、`sorted` 交换位置语义与 `editable` 快照均已按源码写准并核对。

`done` 核验范围：全部公开 Props/Events 已核对，`valueTranslators` 机制已链接 `use-value-translator`，最小例与 5 组 `exampleProps` 示例通过 JSON/XML 深等与挂载核验；swap 与快照为已披露 legacy 边界。

## 延伸阅读

- **源码入口**
  - `src/lib/tile/tags/ti-tags-index.ts` —— 注册表信息与示例配置。
  - `src/lib/tile/tags/ti-tags-types.ts` —— `TagsProps`、`TagsEmitter`、`TagItem`。
  - `src/lib/tile/tags/TiTags.vue` —— 标签渲染、移除与动作条。
  - `src/lib/tile/tags/use-tags.ts` —— 数组 / 对象值到标签项的装载。
  - `src/lib/tile/tags/use-tags-sortable.ts` —— 拖拽排序。
  - `src/lib/tile/tags/use-tag-title-translator.ts` —— 字段名到标题的翻译。
- **相关文档**
  - 未翻译多值字符串的包裹件：[ti-label-tags](ti-label-tags.md)。
  - 单个标签：[ti-label](ti-label.md)。
  - 动作条：[TiActionBar 动作条](../action/ti-action-bar.md)。
