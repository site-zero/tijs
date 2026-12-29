---
title: TiHtmlPage HTML页面
keywords: [html, htmlpage, TiHtmlPage, 页面, 模板渲染, 动态组件, 视图]
status: draft
---

# TiHtmlPage HTML页面

## 介绍

`TiHtmlPage` 是视图类（`VIEW`）的原始 HTML / Vue 模板渲染容器，源码目录 `src/lib/view/html-page/`。它接收 `content` 字符串，调用 Vue 的 `compile` 编译成渲染函数后再用 `h` 创建 VNode 渲染——因此内容里除了 HTML，还可以写 Vue 插值、指令和已全局注册的组件标签（如 `<ti-icon>`）。

使用时需要注意：

- **信任边界**：`content` 会进入 Vue 模板编译器并求值表达式/指令绑定，**不要传入不可信第三方字符串**。该能力不是安全沙箱，未经消毒的模板绑定可触发宿主上下文中的逻辑或 XSS。
- **缺省占位的精确条件**：只有 `content` 为 `null` / `undefined` 时，`render-page.ts` 的 `??` 回退才渲染 `<article>No Conetnt</article>`（源码原文拼写就是 `Conetnt`）。显式传空字符串 `content=""` 会编译空模板，**不会**出现这段占位文字。
- **重复编译**：`RenderPage` 是普通函数式组件，每次渲染都重新执行 `compile(props.content ?? ...)`，没有按字符串缓存编译结果；长模板或高频重渲染场景需注意开销。
- **作用域**：`compile` 生成的渲染函数在组件运行上下文中执行，模板内表达式只能访问该渲染上下文可解析的变量与全局组件，不能直接读取宿主页面局部变量；需要向片段传数据时应把值编进模板字符串，或改用正式 Vue 组件 + Props。

## 例子

### JSON 配置

```json
{
  "content": "<article><h1>这是一个测试页面</h1><p>1 + 2 = {{ 1 + 2 }}</p></article>"
}
```

### Vue 标签调用

```xml
<TiHtmlPage :content="pageTemplate" />
```

`pageTemplate` 是宿主提供的字符串变量；外层 `.ti-html-page` 容器有组件样式类，容器自身高度/排版可配合 `class` 与 `style` 设置。

## 控件参数

### 数据

- **`content`（`string`，无默认值）**：传给 `compile` 的 HTML / Vue 模板字符串。`undefined`（或运行时 `null`）时回退为 `'<article>No Conetnt</article>'`；空字符串 `""` 按空模板编译，不渲染回退占位。

### 行为

本组件无此组参数（`HtmlPageProps` 只有 `content` 与 `CommonProps`）。模板变化由外层 `RenderPage` 重新执行触发重编译。

### 外观

本组件无独立命名外观参数。外层 `.ti-html-page` 容器显式绑定 `class="ti-html-page"` 加 `CssUtils.mergeClassName(props.className)` 与 `CssUtils.toStyle(props.style)`（数值样式值经 `toSize` 转换，如 `12` 转为 `12px`）。

### 回调

本组件无回调参数。

### 嵌套

本组件未提供插槽；内容由 `content` 模板字符串决定，外层 `<div>` 直接放 `<RenderPage :content="props.content" />`，传入的 slot 不会被渲染。模板内部引用自定义标签（如 `<ti-icon>`）时，对应组件必须在宿主应用上全局注册（或已在组件库安装器中注册）。

### 事件

本组件未声明 `defineEmits`，无标准业务 `emit` 事件。传给组件的未声明监听器会按 Vue 默认 attrs 规则透传到外层 `.ti-html-page` 容器（DOM 事件），模板内部标签自身的 `@xxx` 监听则由编译后的模板作用域处理。

> 机械共享 Props（`className`、`style`）的字段定义见 [共享 Props](../../10.concepts/02-common-props.md)，上文已说明它们在本组件的具体落点。

## 更多例子

注册表 `exampleProps` 仅 `simple` 一项。下方 `comConf` 与 `src/lib/view/html-page/example/ex-simple.ts` 完全一致。

### 简单页面（`simple`）

**JSON 配置**

```json
{
  "content": "\n<article>\n  <h1>这是一个测试页面</h1>\n  <hr />\n  <blockquote>可以插入很多元素</blockquote>\n  <hr>\n  而且可以自持插入动态Vue组件\n  <ti-icon :value=\"'zmdi-cocktail'\"/>\n  <div class=\"zozoh\">\n    <ti-roadblock text=\"hello\" icon=\"zmdi-cake\"/> \n  </div>\n</article>"
}
```

**Vue 标签**

```xml
<TiHtmlPage :content="pageTemplate" />
```

> 示例模板中的 `<ti-icon>`、`<ti-roadblock>` 依赖全局组件注册；文本 `而且可以自持插入动态Vue组件` 中的「自持」是源码原文。

## 总结

`TiHtmlPage` 适合渲染**可信来源**的受控 HTML/Vue 模板片段，例如内部说明页或受控富文本。不可信 HTML 必须先由可信消毒流程处理，不能依赖组件自身防注入。
## 延伸阅读

- **源码入口**
  - `src/lib/view/html-page/html-page-index.ts` —— 注册表信息与示例配置。
  - `src/lib/view/html-page/html-page-types.ts` —— `HtmlPageProps`。
  - `src/lib/view/html-page/TiHtmlPage.vue` —— 外层容器样式与 `RenderPage` 挂载。
  - `src/lib/view/html-page/render-page.ts` —— `compile` + `h` 实现。
- **相关文档**
  - 组件注册与动态渲染机制：[组件模型](../../10.concepts/01-component-model.md)。
  - 纯文本片段展示：[TiTextSnippet 文字片段](../tile/ti-text-snippet.md)。
