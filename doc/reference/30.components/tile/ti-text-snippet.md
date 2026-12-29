---
title: TiTextSnippet 文字片段
keywords: [文字, 文本, snippet, text, TiTextSnippet, 前缀图标, 动态文本, TILE]
status: draft
---

# TiTextSnippet 文字片段

## 介绍

`TiTextSnippet` 是小片类（`TILE`）的文字展示件，在一个可指定标签名的容器里渲染一段文字，
文字前后可挂图标。它是最基础的"一行说明文字"控件，常被嵌在面包屑头 / 尾、卡片标题、字段
旁注里。

文字本身可以是纯文本，也可以是 `html` 片段（按 `v-html` 插入）；`dynamic` 开启后还会把
文字当模板，用 `vars` 做变量替换。除了渲染文字，它也能通过 `comType` 换成任意注册组件来
显示——这是它比 `<span>` 更灵活的地方。

使用时需要注意：

- 根元素标签由 `tagName` 决定，默认 `div`；`attrs` / `props` 会按约定前缀（`^` / `.`）
  落到根元素上。
- `textType: "html"` 时文字按 HTML 插入，不可信内容有 XSS 风险。
- 声明 `comType` 后进入定制渲染模式，不再渲染自带的文字与图标。

源码目录：`src/lib/tile/text-snippet/`。

## 例子

最小可用配置如下，JSON（`comConf`）与 Vue 标签两种写法 props 严格等价（均已通过挂载 smoke 与 `vue-tsc` 核验）：

### JSON 配置

```json
{
  "text": "Hello TiJS",
  "prefixIcon": "zmdi-format-quote"
}
```

（schema / 动态渲染视角的 `comConf` 对象。）

### Vue 标签调用

```xml
<TiTextSnippet
  text="Hello TiJS"
  prefix-icon="zmdi-format-quote" />
```

（等价的 `<TiTextSnippet ... />` 模板写法。）

## 控件参数

### 数据

- **`text`（`string`，无默认值）**：要显示的文字内容；`autoI18n` 为真时先经 `I18n.text`；无 `comType` 且 `dynamic` 为真时按 `Tmpl` 模板变量替换。空串不渲染 `.as-snippet-text`（前后缀图标仍渲染）。
- **`textType`（`TextContentType`，无默认值）**：`"text"` 按纯文本插值，`"html"` 按
  `v-html` 插入。
- **`autoI18n`（`boolean`，默认 undefined/falsy）**：显式设为 `true` 才对 `text` 做 `I18n.text`（如 `"i18n:nil"` 默认原样输出，设 `autoI18n: true` 后显示 `"Nil"`）。
- **`vars`（`Vars`，无默认值）**：`dynamic` 模板渲染的变量上下文，也作为定制组件的解释
  上下文。
- **`ctrlTip`（`string`，无默认值）**：`Ctrl` 组合键提示内容，写到根元素 `data-tip`。
- **`prefixTip` / `suffixTip`（`string`，无默认值）**：前 / 后缀图标的悬浮提示。

### 行为

- **`dynamic`（`boolean`，无默认值）**：互斥两分支——无 `comType` 时把非空 `text` 用 `Tmpl.exec(text, props.vars ?? {})` 替换 `${key}`；有 `comType` 时控制是否对 `comConf` 执行 `Util.explainObj`（见「嵌套」T09-Q02）。
- **`events`（`Record<string, EmitAdaptor>`，无默认值）**：经 `useEmitAdaptor` 生成根 `<component>` 的 `v-on`；`TiTextSnippet` 的 handler 会 `emit(event.eventName, event.data)`（并打一条 `console.log("OnCustomizedlEvents.handler", ...)`）。布尔 `true`/字符串改名对 `payload instanceof Event` 的原生事件 `stopPropagation()` 后忽略；非 `Event` 载荷按原名/新名再 emit（字符串支持 `${eventName}`/`${payload}` 模板）。函数值直接调用该函数（参数 `{ eventName, orginName, data }`），`TiTextSnippet` 不再因此 emit。注意 `TextSnippetEmitter` 运行时 emits 非具体事件名列表，外层 `onXxx` 也会作为 fallthrough 绑到根 `<component>` 上（自定义 `comType` 组件发出同名事件时可能同时收到 fallthrough 监听）。
- **`autoValue`（`string | null`，默认 `"value"`）**：定制渲染时，指定把值绑到组件的哪个
  属性；传 `null` 不自动绑值。

### 外观

- **`tagName`（`string`，默认 `"div"`）**：根元素标签名。
- **`className`（`any`，无默认值）**：根元素样式类。
- **`style`（`Vars`，无默认值）**：根元素内联样式。
- **`textStyle`（`Vars`，无默认值）**：文字部分追加的内联样式。
- **`attrs`（`Vars`，无默认值）**：键先 `_.kebabCase` 再补 `^` 前缀放进 `TopAttrs`（对应 Vue `v-bind` 对象语法的 attribute 修饰前缀，最终落为对应 DOM attribute，实测 `dataFoo:"bar"` 落为 `data-foo="bar"`）；nil 值跳过。
- **`props`（`Vars`，无默认值）**：键先 `_.kebabCase` 再补 `.` 前缀放进 `TopAttrs`（对应 `v-bind` 对象语法的 DOM property 绑定修饰前缀）；nil 值跳过。有 `comType` 时前后缀图标不渲染（进入定制分支）。
- **`logicType`（`LogicType`，无默认值）**：前 / 后缀图标的状态色。
- **`prefixIcon`（`IconInput`，无默认值）**：文字前缀图标。
- **`suffixIcon`（`IconInput`，无默认值）**：文字后缀图标。

### 回调

本组件无此组参数。

### 嵌套

- **`comType` + `comConf`**（来自 `FieldComProps`）：声明后进入定制渲染，`tag` 变为 `useFieldCom` 解析出的 `CustomizedCom.rawCom`，`comConf` 经 `autoGetCom` 合并到根 `v-bind`，内置前后缀图标与 `.as-snippet-text` 不再渲染。
- **T09-Q02 核查结论（已源码与挂载探针证实消费，非“待核实”）**：当 `comType` 为真且 `dynamic: true` 时，`explainOptions` **被真实消费**：链路为 `useTextSnippet` → `useFieldCom.autoGetCom` → `autoGetComConf` → `getComConf`（`props.dynamic` 分支）→ `Util.explainObj(context, comConf, props.explainOptions)`。解释上下文 `context` 为 `props.vars ?? { text }`（不是 `{data, vars}` 包装）；`explainOptions.iteratee` 会执行；`evalFunc` 默认 `true` 把函数值执行出结果（`evalFunc: false` 保留函数引用；默认 `_.defaults` 合并会原地修改 `explainOptions` 对象）。`autoValue` 默认 `"value"` 向 `comConf` 补 `value = text`，传 `null` 不注入。
- **未消费的 `FieldComProps` 字段**：`readonlyComType`、`readonlyComConf`、`activatedComType`、`activatedComConf`、`changeEventName` 不被 `TextSnippet` 读取（传给 `autoGetCom` 的 status 恒为 `{}`），按未接线现状标明。

### 事件

- **`<适配后的事件名>`**：由 `events` 中布尔 `true`（原事件名，仅非 `Event` 载荷）或字符串新名适配后触发，`TiTextSnippet` 以 `emit(新名, 载荷)` 发出；函数适配器直接调用用户函数、不额外发该事件。

> 本组件同时继承 `CommonProps` 相关字段，含义见
> [共享 Props](../../10.concepts/02-common-props.md)，本篇不再罗列。

## 更多例子

以下 1 个示例按顺序对应注册表 `exampleProps`（示例名与 `exampleProps` 的 `name` 一致；每组 JSON `comConf` 与 XML 标签 props 深等）。与源例有差异处在各示例下注明。

### 简单文字（`simple`）

**JSON 配置**

```json
{
  "text": "Hello"
}
```

**Vue 标签**

```xml
<TiTextSnippet
  text="Hello" />
```

## 总结

`TiTextSnippet` 适合在任意位置放一行带前后图标、可做模板替换的说明文字，常作为其他控件的
头 / 尾片段或容器装饰。需要把可信 HTML 放进独立文档与样式环境展示时用 `TiHtmlFrame`（非安全隔离），需要事件委托的
HTML 片段用 `TiHtmlSnippet`，需要带状态色块的单值回显用 `TiLabel`。`textType: "html"` 不做
转义，渲染不可信内容前需自行消毒。

## 延伸阅读

- **源码入口**
  - `src/lib/tile/text-snippet/text-snippet-index.ts` —— 注册表信息与示例配置。
  - `src/lib/tile/text-snippet/text-snippet-types.ts` —— `TextSnippetProps`、`TextSnippetEmitter`。
  - `src/lib/tile/text-snippet/TiTextSnippet.vue` —— 动态标签与前后图标渲染。
  - `src/lib/tile/text-snippet/use-text-snippet.ts` —— 文本解析、模板替换与定制组件解析。
- **相关文档**
  - 带状态色块的单值：[ti-label](ti-label.md)。
  - HTML 片段 / 独立文档展示：[ti-html-snippet](ti-html-snippet.md)、[ti-html-frame](ti-html-frame.md)（后者非安全隔离）。
  - 事件回写规则：[事件绑定](../../10.concepts/03-event-binding.md)。
