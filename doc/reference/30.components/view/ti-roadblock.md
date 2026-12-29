---
title: TiRoadblock 路障牌
keywords: [路障, roadblock, TiRoadblock, 占位, 空态, 提示牌, 遮盖, 加载, 视图]
status: done
---

# TiRoadblock 路障牌

## 介绍

`TiRoadblock` 是视图类（`VIEW`）的通用"路障牌"：一个图标加一段文字（还可以挂一组链接），
用来表达空数据、加载中、警告、成功、错误、施工提示等各种"这里有情况"的占位状态。列表、
表格、墙贴等数据型视图在没有数据时，默认渲染的就是一个 `TiRoadblock`。

它由 `useIconText` 特性驱动，因此图标与文字都支持悬浮切换、点击触发、单独配色。

使用时需要注意：

- 图标为空时不渲染图标区（`showIcon`）；文字区 `<section class="part-text">` 与根 `<main>` 始终渲染——`text` 为空时显示 `I18n.text("i18n:nil")` 兜底文字（不发 `click-text`）。
- 点击事件只在 `iconClickable` / `textClickable` 为真时才会触发，否则只是普通展示。
- `opacity` 传字符串（`faint` / `shadowy`）走预定义透明度类，传数字则写成内联 `opacity`。

源码目录：`src/lib/view/roadblock/`。

## 例子

最小可用配置如下，JSON（`comConf`）与 Vue 标签两种写法 props 严格等价（均已通过挂载 smoke 与 `vue-tsc` 核验）：

### JSON 配置

```json
{
  "text": "Attention please",
  "icon": "fas-exclamation-triangle"
}
```

（schema / 动态渲染视角的 `comConf` 对象。）

### Vue 标签调用

```xml
<TiRoadblock
  text="Attention please"
  icon="fas-exclamation-triangle" />
```

（等价的 `<TiRoadblock ... />` 模板写法。）

## 控件参数

### 数据

- **`text`（`string`，无默认值）**：`<section class="part-text">` **始终渲染**；显示文本 `DisplayText = Roadblock.text || I18n.text("i18n:nil")`——`text` 为空时 `<span>` 显示 `I18n.text("i18n:nil")`（如 en-us `"Nil"`），且因 `showText` 为 false 点击该兜底文字**不发 `click-text`**（T09-F13）。
- **`icon`（`IconInput`，默认 `"fas-exclamation-triangle"`）**：提示图标；为空时不渲染
  图标区。
- **`hoverIcon`（`IconInput`，无默认值）**：图标悬浮态切换内容；**仅 `iconClickable` 为真时悬浮才切换**（`canHoverIcon` 由 `iconClickable` 决定）。
- **`hoverText`（`string`，无默认值）**：文字悬浮态切换内容；**仅 `textClickable` 为真时悬浮才切换**。
- **`links`（`RoadblockLink[]`，无默认值）**：底部链接列表，每项形如
  `{ icon?, text, href?, target? }`，非空时渲染成一组 `<a>`。

### 行为

- **`autoI18n`（`boolean`，默认 `true`）**：只控制正文 `text`/`hoverText` 是否经 `I18n.text`；**底部链接 `<span class="link-text">` 始终执行 `I18n.text(li.text)`**，`autoI18n: false` 时链接仍翻译（T09-F25）。
- **`iconClickable`（`boolean`，无默认值）**：为真时图标可点击、支持 hover 切换 `hoverIcon`，并发 `click-icon`。
- **`textClickable`（`boolean`，无默认值）**：为真时业务文字可点击、支持 hover 切换 `hoverText`，并发 `click-text`。

### 外观

- **`mode`（`"cover" | "fit" | "auto"`，默认 `"fit"`）**：填充模式，决定路障牌如何占满
  或适应父容器。
- **`layout`（`"A" | "B" | "C"`，默认 `"A"`）**：图标与文字的排版方向；`size` 未指定时，
  `B` 布局图标默认 `m`，其余默认 `b`。
- **`size`（`AspectSize`，无代码默认值）**：标准尺度 `t/s/m/b/h`；未传时 `layout` 为 `"B"` 取 `m`、其余取 `b`，根 `fontSize` 取 `toAspectFontSize(Size)`。图标类映射 `t→s16, s→s32, m→s64, b→s128, h→s256`（`iconClass` 已含 `/^s\d+$/` 类则不加自动尺寸类）。legacy 兼容：传非标准字符串（如外部项目用到的 `"large"`、`"normal"`）时 `font-size` 原样写该串，图标尺寸类键可能产出字面 `undefined` 类（配 `iconClass` 含 `s\d+` 可避免）；公开类型保持 `AspectSize` 不收窄。
- **`opacity`（`"faint" | "shadowy" | number`，无默认值）**：遮罩透明度。
- **`style`（`Vars`，无默认值）**：合并顺序在内置 `fontSize` 与数字 `opacity` 之后（可覆盖 `fontSize`/`opacity`）。`mode` 默认类 `mode-fit`，`layout` 默认类 `layout-A`；链接 `li` 与 `<a>` 即使 `li.text` 空也渲染（`target` 仅 `"_blank"`）。
- **`iconClass`（`any`，无默认值）**：图标区附加类名。
- **`iconStyle`（`Vars`，无默认值）**：图标区内联样式。
- **`textClass`（`any`，无默认值）**：文字区附加类名。
- **`textStyle`（`Vars`，无默认值）**：文字区内联样式。

### 回调

本组件无独立回调参数；可点击行为通过 `iconClickable` / `textClickable` + 事件实现。

### 嵌套

本组件未提供插槽，图标、文字、链接全部由上述属性决定。

### 事件

- **`click-icon`**：`iconClickable` 为真且图标非空时，点击图标触发，无业务载荷。
- **`click-text`**：`textClickable` 为真且业务 `text` 非空（`showText` 为真，空值兜底文字不算）时点击文字触发，**零业务载荷参数**（`emit("click-text")` 实参个数为 0）。

> 本组件继承 `CommonProps`（`className`、`style`）与 `IconTextProps` 的图标/文字样式
> 体系，字段含义见 [共享 Props](../../10.concepts/02-common-props.md)，本篇不再罗列。

## 更多例子

以下 8 个示例按顺序对应注册表 `exampleProps`（示例名与 `exampleProps` 的 `name` 一致；每组 JSON `comConf` 与 XML 标签 props 深等）。与源例有差异处在各示例下注明。

### 简单（`simple`）

**JSON 配置**

```json
{
  "text": "Attention please"
}
```

**Vue 标签**

```xml
<TiRoadblock
  text="Attention please" />
```

### 警告（`warn`）

**JSON 配置**

```json
{
  "className": "is-warn-r",
  "icon": "fas-person-digging",
  "text": "Construction ahead please detour"
}
```

**Vue 标签**

```xml
<TiRoadblock
  class-name="is-warn-r"
  icon="fas-person-digging"
  text="Construction ahead please detour" />
```

### 彩色（`color`）

**JSON 配置**

```json
{
  "icon": "fas-person-digging",
  "text": "Construction ahead please detour",
  "style": {
    "color": "rgba(255,255,255,0.4)",
    "background": "linear-gradient(45deg, blue, red)"
  }
}
```

**Vue 标签**

```xml
<TiRoadblock
  icon="fas-person-digging"
  text="Construction ahead please detour"
  :style='{"color":"rgba(255,255,255,0.4)","background":"linear-gradient(45deg, blue, red)"}' />
```

### 大型（`large`）

**JSON 配置**

```json
{
  "size": "b",
  "icon": "fas-person-digging",
  "text": "Construction ahead please detour"
}
```

**Vue 标签**

```xml
<TiRoadblock
  size="b"
  icon="fas-person-digging"
  text="Construction ahead please detour" />
```

> 与源例差异说明：源例 size 为 "large"（非 AspectSize 字面量 "t"|"s"|"m"|"b"|"h"），文档改为 "b" 使 JSON/XML 与 Props 类型一致并通过 vue-tsc。

### 遮盖（`cover`）

**JSON 配置**

```json
{
  "className": "is-warn-r",
  "mode": "cover",
  "size": "b",
  "icon": "fas-people-carry-box",
  "text": "Handle it gently",
  "opacity": "shadowy"
}
```

**Vue 标签**

```xml
<TiRoadblock
  class-name="is-warn-r"
  mode="cover"
  size="b"
  icon="fas-people-carry-box"
  text="Handle it gently"
  opacity="shadowy" />
```

> 与源例差异说明：源例 size 为 "big"（非 AspectSize 字面量），文档改为 "b" 使 JSON/XML 与 Props 类型一致并通过 vue-tsc。

### 阴影（`shadow`）

**JSON 配置**

```json
{
  "className": "is-success-r",
  "icon": "fas-people-carry-box",
  "text": "Handle it gently",
  "style": {
    "text-shadow": "6px 6px 6px #000"
  }
}
```

**Vue 标签**

```xml
<TiRoadblock
  class-name="is-success-r"
  icon="fas-people-carry-box"
  text="Handle it gently"
  :style='{"text-shadow":"6px 6px 6px #000"}' />
```

### 链接（`links`）

**JSON 配置**

```json
{
  "className": "is-success-r",
  "icon": "fas-circle-check",
  "text": "Executed successfully",
  "links": [
    {
      "icon": "fas-download",
      "text": "Download",
      "target": "_blank",
      "href": "http://vuejs.org"
    },
    {
      "icon": "fas-calendar-check",
      "text": "Show Date",
      "target": "_blank",
      "href": "http://vuejs.org"
    },
    {
      "icon": "fas-book",
      "text": "Book",
      "target": "_blank",
      "href": "http://vuejs.org"
    }
  ]
}
```

**Vue 标签**

```xml
<TiRoadblock
  class-name="is-success-r"
  icon="fas-circle-check"
  text="Executed successfully"
  :links='[{"icon":"fas-download","text":"Download","target":"_blank","href":"http://vuejs.org"},{"icon":"fas-calendar-check","text":"Show Date","target":"_blank","href":"http://vuejs.org"},{"icon":"fas-book","text":"Book","target":"_blank","href":"http://vuejs.org"}]' />
```

### 定制（`customized`）

**JSON 配置**

```json
{
  "className": "is-info-r",
  "icon": "fas-carrot",
  "text": "Health Importent",
  "hoverIcon": "fas-truck",
  "hoverText": "Sleep More",
  "iconClass": "is-error",
  "iconStyle": {
    "border": "5px solid #000",
    "padding": "60px",
    "borderRadius": "50%",
    "background": "#FFF"
  },
  "iconClickable": true,
  "textClickable": true,
  "style": {
    "color": "#FFF",
    "background": "linear-gradient(90deg, black 0%, white 50%, black 100%)"
  },
  "textStyle": {
    "color": "transparent",
    "textTransform": "uppercase",
    "fontWeight": "bolder",
    "background-image": "linear-gradient(45deg, #0c02ba, #00ff95)",
    "-webkit-background-clip": "text"
  }
}
```

**Vue 标签**

```xml
<TiRoadblock
  class-name="is-info-r"
  icon="fas-carrot"
  text="Health Importent"
  hover-icon="fas-truck"
  hover-text="Sleep More"
  icon-class="is-error"
  :icon-style='{"border":"5px solid #000","padding":"60px","borderRadius":"50%","background":"#FFF"}'
  :icon-clickable='true'
  :text-clickable='true'
  :style='{"color":"#FFF","background":"linear-gradient(90deg, black 0%, white 50%, black 100%)"}'
  :text-style='{"color":"transparent","textTransform":"uppercase","fontWeight":"bolder","background-image":"linear-gradient(45deg, #0c02ba, #00ff95)","-webkit-background-clip":"text"}' />
```

## 总结

`TiRoadblock` 是空态/提示/遮盖路障牌：空 `text` 文字区仍渲染并显示兜底文字，链接文字始终翻译。

`done` 核验范围：F13/F25、点击与悬浮条件、尺寸 legacy 字符串兼容均已核对，最小例与 8 组示例挂载 smoke 通过，`wn-hub` 4 组外部真实配置挂载无回归。

## 延伸阅读

- **源码入口**
  - `src/lib/view/roadblock/ti-roadblock-index.ts` —— 注册表信息与示例配置。
  - `src/lib/view/roadblock/ti-roadblock-types.ts` —— `RoadblockProps`、`RoadblockMode` 等。
  - `src/lib/view/roadblock/TiRoadblock.vue` —— 图标 / 文字 / 链接三段式模板。
  - `src/lib/view/roadblock/use-roadblock.ts` —— 尺寸、类名、悬浮与点击分发。
- **相关文档**
  - 图标文字特性（`IconTextProps` / `useIconText`）：[use-icon-text](../../40.features/shared/use-icon-text.md)。
  - 加载占位：[ti-loading](ti-loading.md)。
  - 状态色与尺度变量：[样式系统](../../10.concepts/05-style-system.md)。
