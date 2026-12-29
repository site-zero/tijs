---
title: TiHtmlSnippet HTML片段
keywords: [html, snippet, HTML片段, v-html, TiHtmlSnippet, 富文本, 事件委托, TILE]
status: done
---

# TiHtmlSnippet HTML片段

## 介绍

`TiHtmlSnippet` 是小片类（`TILE`）的 HTML 片段展示控件：把一段 HTML 字符串直接插入当前
文档（`v-html`）里渲染，而不是像 `TiHtmlFrame` 那样另开 iframe。它适合展示自带结构、需要与
外层样式融合的一小段富文本，比如渲染好的公告片段、带链接的说明文字。

它还能通过 `listenners` 给片段内部的元素委托事件：声明选择器和事件名后，组件会在冒泡阶段
找到匹配元素，调用你的 `handler`，或把事件改写成一个具名事件向外抛出。

使用时需要注意：

- 内容直接以 `v-html` 插入当前文档，不做沙箱隔离；不可信的 HTML 有 XSS 风险。
- `content` 缺省时渲染占位文字 `<strong>HTML <em>snippet</em></strong>`。
- 事件委托只响应冒泡到根节点、且目标不是根节点自身的事件；`listenners` 按 `eventName`
  分组绑定。

源码目录：`src/lib/tile/html-snippet/`。

## 例子

最小可用配置如下，JSON（`comConf`）与 Vue 标签两种写法 props 严格等价（均已通过挂载 smoke 与 `vue-tsc` 核验）：

### JSON 配置

```json
{
  "content": "<strong>Hello</strong> <em style='color:#c00'>HTML</em>"
}
```

（schema / 动态渲染视角的 `comConf` 对象。）

### Vue 标签调用

```xml
<TiHtmlSnippet
  content="&lt;strong&gt;Hello&lt;/strong&gt; &lt;em style='color:#c00'&gt;HTML&lt;/em&gt;" />
```

（等价的 `<TiHtmlSnippet ... />` 模板写法。）

## 控件参数

### 数据

- **`content`（`string | (() => string)`，无默认值）**：HTML 片段（`v-html` 直写，不转义不消毒，仅接收可信 HTML）。非函数 `content` 为 truthy 时采用，否则回退占位 `<strong>HTML <em>snippet</em></strong>`（`content: ""` 走占位）；函数 `content` 采用其返回值（即使返回 `""` 也输出空串、不走占位）。

### 行为

- **`listenners`（`HtmlSnippetListenner[]`，无默认值）**：事件委托规则（源码字段名即 `listenners`），绑在片段根 `v-on`；事件 `target` 为空或等于片段根时跳过。每项：
  - **`selector`（`string | string[]`，必填）**：数组用逗号拼接选择器；从 target（含自身）沿 `parentElement` 向上找首个匹配（`Dom.seek` 不在片段根强制截断，外层匹配祖先也可能命中）。
  - **`eventName`（`string`，必填）**：原生事件名。
  - **`emitName`（`string`，无默认值）**：命中后发出的事件名；**与 `handler` 都执行**——先 `handler` 后 `emit(emitName, { event: evt, data: emitPayload })`（实测顺序 `["handler", "emit"]`）。
  - **`emitPayload`（`any`，无默认值）**：放在载荷 `data` 字段。
  - **`handler`（`(emit, evt: Event) => void`，无默认值）**：命中后直接调用的自定义函数。
  - **`setup`（`(el: HTMLElement) => void`，无默认值）**：在 `[snippetInnerHtml, listenners, $top]` watch（immediate）且根存在时按每条规则每个选择器 `Dom.findAll` 逐个调用，**无去重、不清理旧副作用**。
  同一 `eventName` 的多条规则依次全部处理、不 `break`。

### 外观

- **`styleSheet`（`CssSheet[] | string`，无默认值）**：包在内容前的 `<style>`；字符串直用，`CssSheet[]` 经 `renderCssStyleSheet` 渲染。**CSS 选择器未加 scope**：`<style>` 虽在片段 DOM 内，规则却全局作用整个文档（与加 `data-ti-scope` 作用域的 `TiList.styleSheet` 不同），调用方须自写限定选择器。

### 回调

本组件无此组参数（`listenners` 的 `handler`、`setup` 属行为配置，见「行为」）。

### 嵌套

本组件未提供插槽，内容完全由 `content` 决定，不支持通过 slot 替换片段内部结构。

### 事件

- **`<emitName>`（自定义名）**：当 `listenners` 中某条规则命中 `selector` 且声明了
  `emitName` 时触发；载荷为 `{ event: 原生 Event, data: emitPayload }`。事件名由 `listenners`
  配置决定，组件本身不固定事件名。

> 本组件同时继承 `CommonProps`（`className`、`style`），`className` 与 `style` 都落到根
> 节点；字段含义见 [共享 Props](../../10.concepts/02-common-props.md)，本篇不再罗列。

## 更多例子

以下 1 个示例按顺序对应注册表 `exampleProps`（示例名与 `exampleProps` 的 `name` 一致；每组 JSON `comConf` 与 XML 标签 props 深等）。与源例有差异处在各示例下注明。

### 简单片段（`simple`）

**JSON 配置**

```json
{
  "content": "<b>Hello <a href=\"#\">World</a></b>"
}
```

**Vue 标签**

```xml
<TiHtmlSnippet
  content="&lt;b&gt;Hello &lt;a href=&quot;#&quot;&gt;World&lt;/a&gt;&lt;/b&gt;" />
```

## 总结

`TiHtmlSnippet` 适合在当前文档里渲染一小段可信 HTML 并与外层样式融合；需要对片段内元素
做交互时，用 `listenners` 委托事件，而不是自己包一层点击监听。如果 HTML 自带独立样式、需要独立文档与样式隔离，可改用 `TiHtmlFrame`（仅接收可信 HTML，它也不提供安全隔离）；如果内容是纯文本、只需要超长折叠省略，改用 `TiTextSnippet`。
本组件不对 HTML 做转义，渲染不可信内容前需自行消毒。

`done` 核验范围：`content` 回退分支、`listenners` 委托与双执行、`styleSheet` 非 scope 事实已核对，最小例与 `simple` 示例及外部 `ti-demo` 配置挂载 smoke 通过；`done` 不代表安全沙箱。

## 延伸阅读

- **源码入口**
  - `src/lib/tile/html-snippet/html-snippet-index.ts` —— 注册表信息与示例配置。
  - `src/lib/tile/html-snippet/html-snippet-types.ts` —— `HtmlSnippetProps`、`HtmlSnippetEmitter`、`HtmlSnippetListenner`。
  - `src/lib/tile/html-snippet/TiHtmlSnippet.vue` —— `v-html` 渲染与样式注入。
  - `src/lib/tile/html-snippet/use-html-snippet-events.ts` —— 事件委托与元素初始化。
- **相关文档**
  - 样式隔离的整块 HTML：[ti-html-frame](ti-html-frame.md)。
  - 纯文本折叠展示：[TiTextSnippet 文字片段](./ti-text-snippet.md)。
