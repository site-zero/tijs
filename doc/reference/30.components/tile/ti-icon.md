---
title: TiIcon 图标
keywords: [图标, icon, TiIcon, 逻辑图标, font-icon, svg, emoji, 图片图标, logical-icon, value]
status: done
---

# TiIcon 图标

## 介绍

`TiIcon`（race `TILE`）是 TiJS 的统一图标渲染控件，把一个 `IconInput` 渲染为四种形态之一：字体图标（`<i>`）、Emoji（`<span>`）、图片（`<img>`）或内联 SVG（`.as-svg` 容器）。图标可独立设置宽高、字号、颜色、状态色与透明度，支持点击并抛出 `click` 事件。

使用时需要注意：

- `value` 支持五种输入方式（见下方「数据」的 `value` 说明），内部统一经 `Icons.toIconObj` 归一化；逻辑图标、文件图标注册机制详见 [Icons 图标系统](../../20.core-utils/15-icons.md)。
- 需要换整套图标风格时，优先在应用 `main.ts` 里用 `Icons.registerIcons` 覆盖对应逻辑键，而不是逐个控件改字体 class。
- 内联 SVG（`type:"svg"` 且 `link` 不为 `true`）按原样渲染 HTML，只能传可信 SVG 源码；不可信外部 SVG 请用 `<img>`（`link:true` 或 `.svg` 字符串 URL）。

源码目录：`src/lib/tile/icon/`。

## 例子

最小可用配置如下，JSON（`comConf`）与 Vue 标签两种写法 props 严格等价：

### JSON 配置

```json
{
  "value": "@user",
  "className": "s64",
  "color": "#1976d2"
}
```

（schema / 动态渲染视角的 `comConf` 对象。）

### Vue 标签调用

```xml
<TiIcon
  value="@user"
  class-name="s64"
  color="#1976d2" />
```

（等价的 `<TiIcon ... />` 模板写法。）

## 控件参数

### 数据

- **`value`（`IconInput`，无默认值）**：图标输入，支持五种用法：
  1. 逻辑图标：`"@user"`（去 `@` 查逻辑注册表键 `"user"`；未注册回退 `defaultValue` 并开发环境告警一次，绝不当作图片 URL）；
  2. 文件图标：`"file:pdf"`、`"mime:text/plain"`、`{ type: "file", value: "zip" }`、`{ type: "file", value: { tp, mime, race } }`；
  3. 字体图标：`"zmdi-close"`、`"fas-user"`、`"fa-user"`（解析为 `fa fa-user`）、`"fa-solid fa-flag"`（已含空格的 class 串原样保留）或 `{ type: "font", value }`；
  4. Emoji：`"😀"`、`"✅"`（Unicode 属性识别纯 emoji）或 `{ type: "emoji", value }`；
  5. image / svg：图片 URL、`.svg` URL、`<svg ...>` 内联源码、`data:image/...` 或对应 `IconObj`。
- **`defaultValue`（`IconInput`，无默认值）**：当 `value` 为空（`undefined` / `null` / `""`）或逻辑键未注册时的回退图标；两者都解析不出时回退内置逻辑键 `@default`（默认 `zmdi-cake`，可被 `registerIcons` 覆盖）。
- **`tip`（`string`，无默认值）**：悬浮提示文本，写到根元素 `data-tip`；未传时若解析后的图标对象带 `icon.tip` 则使用 `icon.tip`。
- **`vars`（`Vars`，无默认值）**：点击时携带的自定义载荷；缺省或传空值时点击载荷为归一化后的 `IconObj`。

### 行为

- **`canHover`（`boolean`，默认 `undefined`）**：为 `true` 时根节点叠加 `can-hover` class（指针手型样式）。

### 外观

- **`width` / `height`（`number | string`，无默认值）**：根元素宽高（数字转 `px`）；根默认尺寸由 `.ti-icon` 的 16px 或尺寸 class（`s16` / `s24` / `s32` / `s48` / `s64` / `s80` / `s96` / `s128` / `s256`）控制。
- **`opacity`（`number`，无默认值）**：根元素整体不透明度。
- **`fontSize`（`number | string`，无默认值）**：字体与 Emoji 的字号；对内联 SVG 生效时，内联 SVG 部分以 `1em` 见方显示（未传 `fontSize` 时内联 SVG 默认撑满容器）。
- **`color`（`string | TiColor`，无默认值）**：写到根节点 `style.color`（子元素继承）。颜色优先级：`icon.style.color`（内部图标部分）> `props.color` > `logicType` 对应的 `var(--ti-color-*)`。
- **`logicType`（`LogicType`，无默认值）**：逻辑状态色，映射到 `var(--ti-color-<logicType>)`；`icon.logicType`（含 `defaultValue` 解析结果的 `logicType`）优先于外层 `props.logicType`。
- **`objectFit`（`"contain" | "cover" | "fill" | "scale-down"`，无默认值）**：仅 `<img>`（图片与 `link:true` 的 SVG）生效。
- **`style`（`Vars`，无默认值）**：根元素追加的内联样式。
- **`imgStyle`（`Vars`，无默认值）**：`<img>` 部分追加的内联样式。
- **`fontStyle`（`Vars`，无默认值）**：字体 / Emoji / 内联 SVG 部分追加的内联样式。

图标对象自身的 `style` 最后合并到内部图标部分（`.part-main` / `<img>`），可覆盖同名的 `fontSize` / `color` / `objectFit` 等内层样式；`topClass` 合并到根节点 class。

### 回调

本组件无此组参数。

### 嵌套

本组件未提供插槽，图标完全由 `value`（或 `defaultValue`）决定。

### 事件

- **`click`**：点击根元素时触发；载荷为 `props.vars || 解析后的 IconObj`（例如字体图标为 `{ type: "font", value: "zmdi-home" }`）。

> 本组件继承 `CommonProps`（`className`、`style` 等；`style` 已在上方外观组列出），字段含义见 [共享 Props](../../10.concepts/02-common-props.md)。

## 更多例子

以下 7 个示例按顺序对应源码 `ti-icon-meta.ts` 中注册表 `exampleProps` 的全部 7 项（每组 JSON `comConf` 与 XML 标签 props 深等）：

### 简单图标（`simple-icon`）

**JSON 配置**

```json
{
  "value": "zmdi-slideshare"
}
```

**Vue 标签**

```xml
<TiIcon
  value="zmdi-slideshare" />
```

### 颜色图标（`color-icon`）

**JSON 配置**

```json
{
  "className": "s128",
  "value": "fas-snowflake",
  "color": "#F00",
  "opacity": 0.8
}
```

**Vue 标签**

```xml
<TiIcon
  class-name="s128"
  value="fas-snowflake"
  color="#F00"
  :opacity='0.8' />
```

### 通过值设置颜色（`color-icon-val`）

**JSON 配置**

```json
{
  "className": "s128",
  "value": {
    "type": "font",
    "logicType": "info",
    "value": "fas-snowflake"
  },
  "opacity": 0.8
}
```

**Vue 标签**

```xml
<TiIcon
  class-name="s128"
  :value='{"type": "font", "logicType": "info", "value": "fas-snowflake"}'
  :opacity='0.8' />
```

### 图片图标（`image-icon`）

**JSON 配置**

```json
{
  "className": "s128",
  "value": "/ti-logo.png"
}
```

**Vue 标签**

```xml
<TiIcon
  class-name="s128"
  value="/ti-logo.png" />
```

### SVG 文件链接图标（`svg-icon`）

**JSON 配置**

```json
{
  "className": "s256",
  "value": "/dna.svg"
}
```

**Vue 标签**

```xml
<TiIcon
  class-name="s256"
  value="/dna.svg" />
```

### 逻辑图标（`logical-icon`）

**JSON 配置**

```json
{
  "className": "s64",
  "value": "@user",
  "color": "#1976d2"
}
```

**Vue 标签**

```xml
<TiIcon
  class-name="s64"
  value="@user"
  color="#1976d2" />
```

### 内联 SVG 图标（`inline-svg`）

**JSON 配置**

```json
{
  "className": "s128",
  "value": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\"><path d=\"M12 2l2.9 6.6 7.1.7-5.4 4.8 1.6 7L12 17.5 5.8 21l1.6-7L2 9.3l7.1-.7z\" fill=\"currentColor\"/></svg>",
  "color": "#2e7d32"
}
```

**Vue 标签**

```xml
<TiIcon
  class-name="s128"
  :value='"&lt;svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\"&gt;&lt;path d=\"M12 2l2.9 6.6 7.1.7-5.4 4.8 1.6 7L12 17.5 5.8 21l1.6-7L2 9.3l7.1-.7z\" fill=\"currentColor\"/&gt;&lt;/svg&gt;"'
  color="#2e7d32" />
```

其中 `svg-icon` 传入 `"/dna.svg"` 字符串，按规则解析为 `image`（`<img>` 加载 SVG 链接）；需要内联 `<svg>` 随 `color` 变色时使用 `inline-svg`（直接传 `<svg>` 字符串，或传 `{ type: "svg", value: "<svg...>", link: false }`）。

## 总结

`TiIcon` 统一支持逻辑图标、文件图标、字体、Emoji、image/svg 五种输入与四种渲染形态。换图标风格优先覆盖逻辑注册表中的键（如 `@close`、`@user` 或 `@com-*`）；旧版无连字符字符串当图片地址、`value:""` 绕过 `defaultValue` 直接落蛋糕、`className` 被误塞进 `topClass` 的行为已修正，`base` / `dict` 两个从未消费的占位字段已删除。

## 延伸阅读

- **源码入口**
  - `src/lib/tile/icon/TiIcon.vue`、`src/lib/tile/icon/ti-icon-index.ts`、`src/lib/tile/icon/ti-icon-types.ts`、`src/lib/tile/icon/ti-icon-meta.ts`、`src/lib/tile/icon/use-icon.ts`
- **相关文档**
  - [Icons 图标系统](../../20.core-utils/15-icons.md) —— 逻辑图标 / 文件类型 / MIME 三套注册表、`toIconObj` 与 `iconHtml` 完整契约。
  - [样式体系](../../10.concepts/05-style-system.md) —— `--ti-color-*` 状态色变量与尺度变量。
  - [TiImage 图像](ti-image.md) —— 图像展示与加载占位。
  - [TiLabel](ti-label.md) —— 前缀/后缀图标与文本组合。
