---
title: TiCodeEditor 代码编辑
keywords: [代码编辑, code editor, TiCodeEditor, ace, 代码高亮, JSON 编辑, markdown 编辑, EDIT]
status: done
---

# TiCodeEditor 代码编辑

## 介绍

`TiCodeEditor` 是编辑类（`EDIT`）控件里的代码编辑器，基于 Ace 封装，用来在页面里直接
编辑一段文本代码：JS、CSS、HTML、JSON、Markdown 等都能胜任。它自带语法高亮、软 Tab、
浅色 / 深色主题跟随，适合做配置项编辑、SQL 维护、富文本源码查看这类「需要敲代码」的表单字段。

它和普通输入框的区别在于：内容是一整段多行文本，改动不需要实时同步，而是等你停下来或
失焦时才回调一次。

使用时需要注意：

- 内容通过 `change` 事件向外抛出，默认 1000 毫秒反弹跳；`readonly` 开启后编辑器只读，
  不再抛出任何 `change`。
- `value` 传对象时会先被 `JSON.stringify` 成两格缩进的字符串再显示；传字符串则原样显示。
- 编辑器依赖全局 `ace`（`ace.edit`），宿主页面需要自行引入 Ace 脚本。

源码目录：`src/lib/edit/code/`。

## 例子

### JSON 配置

```json
{
  "type": "json",
  "value": "{\"name\": \"xiaobai\"}",
  "format": "JSON"
}
```

上面 JSON 是动态渲染 / schema 场景使用的 `comConf`（纯 Props 对象）。

### Vue 标签调用

```xml
<TiCodeEditor
  type="json"
  :value="'{&quot;name&quot;: &quot;xiaobai&quot;}'"
  format="JSON"
  @change="onChange"
/>
```

两组写法中的 Props 名称与取值一一对应；Vue 标签上的 `@` 事件监听是外层宿主绑定，不属于 `comConf` Props（事件回写规则见[事件绑定](../../10.concepts/03-event-binding.md)）。
`value` 中的字符串即 JSON 文本 `'{"name": "xiaobai"}'`，`codeText` 之类外部变量不再需要；宿主仍需在页面加载全局 `ace` 脚本。

## 控件参数

### 数据

- **`value`（`any`，无默认值）**：编辑器内容；非空非字符串经 `JSON.stringify(val, null, "  ")`
  转两格缩进字符串；空值或 `undefined` 转为 `""`。外部 `value` 变化经 watch 调 `updateEditorValue`
  同步进编辑器（先记光标位置、不同才 `setValue`、再恢复光标）。
- **`type`（`string`，无默认值）** 与 **`mime`（`string`，无默认值）**：共同决定 Ace 模式，顺序为
  `MODE_MAPPING[mime] || MODE_MAPPING[type] || type || "text"`（`use-code-ace.ts:70-80`），最终
  `session.setMode("ace/mode/" + 结果)`：
  - 先查 `mime` 映射：`text/json`→`json`、`text/json5`→`json5`、`text/html`→`html`、
    `text/css`→`css`、`text/xml`→`xml`、`text/markdown`→`markdown`、`application/json`→`json`；
  - 再查 `type` 映射：`txt`→`text`、`md`→`markdown`、`js`→`javascript`、`htm`/`html`→`html`、
    `json`→`json`、`json5`→`json5`、`xml`→`xml`、`css`→`css`；
  - **未命中映射的 `type` 原样使用**，不立即退回 `text`：实测 `type: "unknown-lang"` 得到
    `ace/mode/unknown-lang`；`type: "weird"` 配 `mime: "application/json"` 得到 `ace/mode/json`；
    两者都不给才是 `ace/mode/text`。Ace 若未加载该 mode 模块会自行回退其默认行为。
- **`editorStatus`（`ObjDataStatus`，默认 `"ready"`）**：只控制外围遮罩与画布 `display`：
  `"loading"` 渲染 1 个 `TiLoading`（`mode=cover, layout=A, size=m, opacity=0.4`）；`"saving"`
  渲染带 `class-name="is-info"` 与 `text="i18n:saving"` 的 `TiLoading`；`"empty"` 给 `<main>`
  加 `display:none` 并渲染 `TiRoadblock`；`"ready"`（含 `value: undefined`）不渲染 `TiLoading`、
  画布正常显示（均经挂载实测）。

### 行为

- **`readonly`（`boolean`，无默认值）**：挂载初始化时若为真调用 `setReadOnly(true)`，且**不注册**
  `session.on("change")` 与 `editor.on("blur")`（实测两者注册数均为 0），因此只读模式不发 `change`。
  组件**没有 `readonly` 的 watch**，挂载后动态切换 `readonly` 不会重新调用 `setReadOnly` 或补挂事件。
- **`debounce`（`number`，默认 `1000`）**：键入经 lodash 防抖（`leading: false, trailing: true`）
  等待停顿后调用 `tryNotifyChange`。**失焦立即调 `tryNotifyChange`，但不会取消尚未到期的防抖
  定时器**：若定时器触发时文本仍不同于 `EditorInputValue`（即父级未把回写值更新进 `value`），
  会再发一次——实测改为 `hello world` 后 500ms 触发 blur 收到 1 次，再推进 1500ms 共收到
  `['hello world', 'hello world']` 两次。
- **`format`（`"JSON" | "JSON5" | (str: string) => string`，无默认值）**：只作用于显示字符串
  `EditorInputValue`（`"JSON"` 用 JSON5 解析后 `JSON.stringify(..., null, '  ')`，`"JSON5"` 用
  `JSON5.stringify` 序列化），因此格式化后的文本若被 `change` 抛出，抛出的是编辑器当前字符串，
  不是原始对象。判重比较的是 `tryNotifyChange` 中编辑器文本与 `EditorInputValue`。
- **`theme`（`WindowTheme | "auto"`，默认 `"auto"`）**：`"light"` / `"dark"` 强制指定，`"auto"`
  跟随 `Dom.RootThemeClass`；主题切换经 `watch` 调 `setTheme("ace/theme/" + EditorTheme)`。

### 外观

- **`editorStyle`（`Vars`，默认 `{ fontFamily: Consolas..., lineHeight: 1.5em, fontSize: 14px }`）**：
  编辑器画布的内联样式。
- **`editorOptions`（`Vars`，默认 `{ useSoftTabs: true, tabSize: 2 }`）**：透传给
  `editor.setOptions` 的 Ace 选项。
- **`editorTheme`（`Record<WindowTheme, string>`，默认 `{ light: "tomorrow", dark: "tomorrow_night_bright" }`）**：
  浅色 / 深色各自对应的 Ace 主题名（不带 `ace/theme/` 前缀）；默认浅色实际调 `setTheme("ace/theme/tomorrow")`，
  `theme: "dark"` 时调 `ace/theme/tomorrow_night_bright`。`use-code-ace.ts:58-64` 的
  `_.assign({ light: "chrome", dark: "terminal" }, props.editorTheme)` 让 `props.editorTheme` 后写覆盖前兜底，
  因此只有显式传入缺少 `light` / `dark` 键的对象（如 `editorTheme: {}`）时才回退 `chrome` / `terminal`（均已挂载实测）。
- **`emptyRoadblock`（`RoadblockProps`，无默认值）**：`editorStatus` 为 `"empty"` 时挡路板的
  覆盖配置；默认带一个按 `type` / `mime` 推断的文件图标与「无内容」文案。

### 回调

本组件无用户注入回调函数 Prop（事件通知统一走下方 `change`）。

### 嵌套

本组件未提供插槽，编辑器画布、加载与空值遮罩全部由上述数据与外观属性决定。

### 事件

- **`change`**：载荷为编辑器当前全文字符串 `str`（`_editor.getValue() || ""`）。`readonly` 为真时因未注册
  事件监听不会触发；非只读时键入停止超过 `debounce` 毫秒触发防抖通知，失焦立即触发一次。
  每次发出前用宽松不等 `EditorInputValue != str` 判等（显示串与编辑器串相同时不发），组件本身
  不回写 `props.value`，是否再次发出取决于父级回写（见「行为」的防抖与失焦叠加示例）。


> 本组件同时继承 `CommonProps`（`className`、`style`），字段含义见
> [共享 Props](../../10.concepts/02-common-props.md)，本篇不再罗列。

## 更多例子

以下 JSON 配置与注册表 `exampleProps` 一一对应（源例未改的 `comConf` 原样保留）；下方 Vue 标签已把 JSON 字段内联展开为字面量 Props，与 JSON 逐项相等（`@` 事件监听为外层宿主绑定除外）。

### 简单文本（`simple`）

**JSON 配置**

```json
{
  "value": "hello world"
}
```

**Vue 标签**

```xml
<TiCodeEditor value="hello world" />
```

### HTML 页面（`html`）

**JSON 配置**

```json
{
  "type": "html",
  "value": "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"UTF-8\">\n  <title>示例 HTML 页面</title>\n</head>\n<body>\n  <header>\n    <h1>欢迎来到我的网站</h1>\n  </header>\n  <main>\n    <p>这是一个简单的 HTML 示例页面。</p>\n  </main>\n</body>\n</html>\n"
}
```

**Vue 标签**

```xml
<TiCodeEditor type="html" :value="htmlText" />
```

### CSS 样式（`css`）

**JSON 配置**

```json
{
  "type": "css",
  "value": "body {\n  font-family: Arial, sans-serif;\n  background-color: #f0f0f0;\n  margin: 0;\n  padding: 0;\n}\n\nh1 {\n  color: #333;\n  text-align: center;\n}\n"
}
```

**Vue 标签**

```xml
<TiCodeEditor type="css" :value="cssText" />
```

### JavaScript（`js`）

**JSON 配置**

```json
{
  "type": "js",
  "value": "// 打印消息到控制台\nconsole.log(\"Hello, world!\");\n\nfunction greet(name) {\n  return \"Hello, \" + name + \"!\";\n}\n\nvar message = greet(\"Alice\");\nconsole.log(message);\n"
}
```

**Vue 标签**

```xml
<TiCodeEditor type="js" :value="jsText" />
```

### JSON 对象（`json`）

**JSON 配置**

```json
{
  "type": "json",
  "value": {
    "name": "John Doe",
    "age": 30,
    "email": "john.doe@example.com",
    "address": {
      "street": "123 Main St",
      "city": "Anytown",
      "state": "CA",
      "zip": "12345"
    }
  }
}
```

**Vue 标签**

```xml
<TiCodeEditor type="json" :value="jsonObj" />
```

### Markdown（`markdown`）

`type: "md"` 经 `MODE_MAPPING.md` 映射为 `markdown`，最终 Ace mode 为 `ace/mode/markdown`。

**JSON 配置**

```json
{
  "type": "md",
  "value": "# Markdown 示例\n\n这是一个简单的 Markdown 文件示例。\n\n## 列表\n\n- 项目一\n- 项目二\n- 项目三\n\n## 链接\n\n[链接](https://www.example.com)。\n"
}
```

**Vue 标签**

```xml
<TiCodeEditor type="md" :value="mdText" />
```

## 总结

`TiCodeEditor` 适合编辑一整段结构化文本代码，语法高亮与深浅主题开箱即用；只需要单行或
少量文字时用 `TiInput` / `TiInputMultiLines` 更轻；需要所见即所得的富文本文档，改用
`TiEditRich`。它依赖全局 Ace 脚本，且内容按字符串抛出，上层拿到后需自行决定是否反序列化。

## 延伸阅读

- **源码入口**
  - `src/lib/edit/code/ti-code-editor-index.ts` —— 注册表信息与示例配置。
  - `src/lib/edit/code/ti-code-editor-types.ts` —— `CodeEditorProps`、`CodeEditorEmitter`。
  - `src/lib/edit/code/TiCodeEditor.vue` —— 视图与加载 / 保存 / 空值遮罩接线。
  - `src/lib/edit/code/use-code-ace.ts` —— Ace 实例、主题、语法模式与防抖回写。
- **相关文档**
  - 富文本（所见即所得）编辑：[ti-edit-rich](ti-edit-rich.md)。
  - 状态色与主题变量：[样式系统](../../10.concepts/05-style-system.md)。
  - 事件回写规则：[事件绑定](../../10.concepts/03-event-binding.md)。
