---
title: TiEditRich 富文本编辑
keywords: [富文本, rich editor, TiEditRich, TiEditRichProse, prosemirror, 文档编辑, WYSIWYG, EDIT]
status: done
---

# TiEditRich 富文本编辑

## 介绍

本组件存在两个不同层面的名字（极易混淆，务必区分）：

- **schema 注册表键 `TiEditRich`**：`all-edit.ts:16` 写作 `TiEditRich: TiEditRichProseInfo`，
  用于 `comType: "TiEditRich"` 的 schema 渲染、`tiGetComponent("TiEditRich")` 动态查组件。
- **Vue 组件名 / 全局标签 `TiEditRichProse`**：`install` 注册的全局组件键是 `TiEditRichProse`
  （`ti-edit-rich-prose-index.ts`），SFC 文件与默认导出名为 `TiEditRichProse.vue`。模板里必须写
  `<TiEditRichProse>`；**写 `<TiEditRich>` 在全局安装下不是已注册标签**。也不提供反向别名。
  用 `tiGetComponent` 查注册表时键是 `TiEditRich`：传 `tiGetComponent("TiEditRichProse", "")` 返回
  `undefined`（缺省第二参 `dft = "TiUnknown"` 时按 `ti-coms.ts:113-122` 回退为 `TiUnknown` 组件）。

`TiEditRich`（schema 键）对应的底层组件是 `TiEditRichProse`（基于 ProseMirror，注册表信息类为
`TiEditRichProseInfo`）。它带工具条、文档结构树导航、正文编辑区与脚注区，内置标题、加粗 / 斜体 /
下划线、段落、分隔线、表格等节点与标记；内容序列化支持 `json` 与 `html`，类型声明虽含 `markdown`
但运行时抛错占位（见「数据」）。

它适合写文章、写富文本说明、带结构化文档树的长文本编辑；只需要存一段代码或纯文本时，
用 `TiCodeEditor` 或 `TiInputMultiLines` 更轻。

使用时需要注意：

- 该组件注册表打了 `tags: ['ing']` 标记，仍在建设中：当前挂载后外部 `value` 变化的回灌
  逻辑在视图里被注释掉了，**仅初始化时读取一次 `value`**，后续父组件改值不会同步进编辑器。
- 内容以 `change` 事件抛出，载荷恒为字符串；非空初始 `value` 在挂载解析时也可能触发一次 `change`（见「事件」）。
- `markdown` 只是抛错占位：解析抛 `"Markdown 格式不支持解析"`、渲染抛 `"Markdown 格式不支持渲染"`，当前版本不要传 `contentType: "markdown"`。
- `plugins` 只内置 `"test"`、`"image"` 两个字符串键；自定义插件对象必须是**挂有 `.setup` / `.ready` 方法的函数型对象**才会被调用（普通 `{name, setup}` 对象会被忽略，详见「行为」）。

源码目录：`src/lib/edit/rich/prose/`。

## 例子

### JSON 配置

```json
{
  "contentType": "html",
  "plugins": [
    "image"
  ]
}
```

上面 JSON 是动态渲染 / schema 场景使用的 `comConf`（纯 Props 对象）。

### Vue 标签调用

```xml
<TiEditRichProse
  content-type="html"
  :plugins="[
  'image',
]"
  @change="onChange"
/>
```

两组写法中的 Props 名称与取值一一对应；Vue 标签上的 `@` 事件监听是外层宿主绑定，不属于 `comConf` Props（事件回写规则见[事件绑定](../../10.concepts/03-event-binding.md)）。
**为什么 JSON 与 Vue 标签名不同**：JSON 是给 schema / 动态渲染器用的配置（对应 schema 注册表键 `comType: "TiEditRich"`），Vue 标签则用真实全局组件名 `TiEditRichProse`；两者的 Props 字段与取值完全相同。挂载后编辑器为异步 chunk 加载，首次渲染完成以 `.ti-edit-rich-prose` 出现为准。

## 控件参数

### 数据

- **`value`（`string`，无默认值）**：初始文档内容字符串，按 `contentType` 解析；仅挂载时读取一次，
  外部后续改 `value` 的回灌代码已被注释，不会同步进编辑器。
- **`contentType`（`"html" | "json" | "markdown"`，默认 `"json"`）**：序列化格式。
  - `"json"`：ProseMirror 文档 `toJSON()` 结果经 `JSON.stringify(doc, null, jsonFormator)`（默认紧凑
    无换行字符串；实测非空初始文档挂载即抛出紧凑 JSON 字符串）；
  - `"html"`：经 HTML 序列化器输出（标签按 ProseMirror schema 规范化，如实测 `<b>` 输出为
    `<strong>`：`<p>hello <b>rich</b></p>` 变为 `<p>hello <strong>rich</strong></p>`）；
  - `"markdown"`：**类型声明有但运行时不可用**——`parse` 直接 `throw new Error("Markdown 格式不支持解析")`，
    `render` 直接 `throw new Error("Markdown 格式不支持渲染")`；实测 `contentType: "markdown"` 配非空
    `value` 挂载时错误处理捕获 `"Markdown 格式不支持解析"`。
  序列化转换器 `makeConvertor` 在 setup 阶段只取一次，挂载后动态改 `contentType` 不会切换序列化器。
- **`jsonFormator`（`number | (data: any) => string`，无默认值）**：仅 `contentType: "json"` 生效；
  数字传给 `JSON.stringify` 作为空格缩进（实测 `jsonFormator: 2` 输出多行缩进 JSON 字符串）。

### 行为

- **`plugins`（`RichEditorPlugin[] | string[]`，无默认值）**：插件列表（`init-prose-editor.ts`
  按 `_.isString` / 属性存在性分支处理）：
  - 字符串：内置仅 `"test"`、`"image"` 两个键有效；
  - 对象分支判据不是 `typeof plug === 'object'`，而是检查 `plug.setup` / `plug.ready` 是否存在并直接调用
    `plug.setup(...)` / `plug.ready(...)`：实测普通 `{ name, setup, ready }` 对象**会被忽略**（`setup` 调用
    0 次）；而**带 `.setup` / `.ready` 属性的函数对象**（自身是函数且挂着这两个方法）会被执行（实测
    `setup` / `ready` 各调用 1 次）；若传了既非字符串又无 `.setup` 方法的普通函数，会因 `plug.setup is not a function`
    在装配期抛错。自定义插件请按源码 `RichEditorPlugin` 的实际结构（函数对象挂 `name`、`setup`、`ready` 等属性）
    书写，并用最小插件实测确认后再接入。
  - `pluginVars` 传参键：`props.pluginVars?.[plug.name] || {}`。
- **`pluginVars`（`Record<string, Vars>`，无默认值）**：按 `plug.name` 取 `pluginVars[plug.name]`（缺省 `{}`）
  传给插件的 `setup` / `ready`。

### 外观

- **`toolbar`（`EditorToolbarItem[] | undefined | null`，无默认值）**：工具条配置：
  - 不传（`undefined`）时默认固定为 `[["B", "I", "U"], "|", ["undo", "redo"]]`——**并不是按已启用插件
    动态汇总生成**；实测挂载后 `<header>` 内有 1 个 `.ti-actionbar` 根、3 个顶级项（2 个组合按钮组
    + 1 个分隔符）共 5 个 `.bar-item-info` 按钮。
  - 每项可为命令字符串键、`ActionBarItem`、或数组组合；未知字符串键 `console.warn` 后跳过。
  - 传 `null` 或 `[]` 时**`<header>` 与 `.ti-actionbar` 根容器仍然渲染**，只是内部按钮数为 0（实测
    按钮数 0，不是隐藏工具条）。需要隐藏整个工具条请在块外层或布局上处理。
  - 工具条点击只经 `onFire` 处理 `name === "run:command"` 的动作去执行 `runCommand`。

### 回调

本组件无此组参数（扩展能力通过 `plugins` 数据配置完成，不接受单独的渲染函数注入）。

### 嵌套

本组件内部固定渲染「工具条 + 文档树导航 + 正文 + 属性窗格 + 脚注区」布局，不对外暴露
插槽；正文中的节点与标记通过 `plugins` 扩展，而不是 slot。

### 事件

- **`change`**：载荷**恒为字符串**（按 setup 时确定的 `contentType` 序列化器生成）。当 ProseMirror
  事务 `tr.docChanged` 为真时触发；仅移动选区不触发。注意两个已实测的时序事实：
  1. **非空初始 `value` 在挂载阶段就可能发 1 次 `change`**：onMounted 的 `updateContent` 通过事务
     设置初始文档，`tr.docChanged` 为真；而传 `{}` 等空文档时挂载发 0 次。父级首次挂载监听器即会收到
     初始内容回传（`json` 下为紧凑 JSON 字符串，`jsonFormator: 2` 下为带缩进多行字符串）。
  2. 父级若不回写或外部更新 `value`，组件不会回灌（外部 `value` watch 回灌已注释），`change` 只来自编辑器内部事务。


> 本组件同时继承 `CommonProps`（`className`、`style`），字段含义见
> [共享 Props](../../10.concepts/02-common-props.md)，本篇不再罗列。

## 更多例子

以下 JSON 配置与注册表 `exampleProps` 一一对应（源例未改的 `comConf` 原样保留）；下方 Vue 标签已把 JSON 字段内联展开为字面量 Props，与 JSON 逐项相等（`@` 事件监听为外层宿主绑定除外）。

### 空编辑器（`simple`）

**JSON 配置**

```json
{}
```

**Vue 标签**

```xml
<TiEditRichProse
/>
```

## 总结

`TiEditRich`（schema 注册表键）/ `TiEditRichProse`（Vue 全局组件标签）适合需要结构化文档树、
工具条与 JSON / HTML 序列化的长文本富文本编辑。当前处于建设中（`tags: ['ing']`）：外部 `value` 回灌
未接线、`contentType: "markdown"` 运行时抛错不可用、`plugins` 自定义对象形态苛刻（需挂 `.setup` 的
函数对象），生产接入前务必按本篇「行为」「事件」实测结论对接。只编辑代码 / 配置文本时改用
`TiCodeEditor`；只编辑多行纯文本时改用 `TiInputMultiLines`。

## 延伸阅读

- **源码入口**
  - `src/lib/edit/rich/prose/ti-edit-rich-prose-index.ts` —— 注册表信息（schema 注册键 `TiEditRich`，
    组件 / 全局标签名 `TiEditRichProse`）与示例配置。
  - `src/lib/edit/rich/prose/ti-edit-rich-prose-types.ts` —— `TiEditRichProseProps`、
    `TiEditRichProseEmitter`、`RichEditorPlugin`。
  - `src/lib/edit/rich/prose/TiEditRichProse.vue` —— 整体布局（工具条 / 文档树 / 正文 /
    属性窗格 / 脚注）。
  - `src/lib/edit/rich/prose/use-editor-api.ts` —— 编辑器实例、事务回写与命令分发。
  - `src/lib/edit/rich/prose/init-prose-editor.ts` —— Schema、键盘映射与内置插件装配。
  - `src/lib/edit/rich/prose/api/` 与 `plugin/` —— 工具条、命令、文档树、选区与内置插件。
- **相关文档**
  - 代码 / 配置文本编辑：[ti-code-editor](ti-code-editor.md)。
  - 事件回写规则：[事件绑定](../../10.concepts/03-event-binding.md)。
