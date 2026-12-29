---
title: TiUploadBar 上传条
keywords: [上传, upload, upload-bar, TiUploadBar, 文件上传, 进度, 拖拽, TILE]
status: done
---

# TiUploadBar 上传条

## 介绍

`TiUploadBar` 是小片类（`TILE`）的横向上传条目：左边一个文件图标预览、中间文字说明、
右边一组操作按钮，底下可压一条上传进度条。它是"一个文件位"的完整交互外壳——点击按钮选文件、
把文件拖进来、上传中停止、上传后清除，这些动作都由组件抛出事件，真正的上传由外层接事件后
执行。

它本身不发起 HTTP 上传：选 / 拖到文件后只 `emit("upload", file)`，进度靠外层回写
`progress.value`。

使用时需要注意：

- 是否在上传中由 `progress.value > 0` 推断，此时按钮区切换为"停止"。
- 默认 `nilValue` 为 `false`；`canReplace` 未开启时已有文件不能再拖入替换。
- 前缀图标默认在悬浮时变成"清除"按钮；`prefixForClean` 可改由 `actions` 自定义清除入口。

源码目录：`src/lib/tile/upload/bar/`。

## 例子

最小可用配置如下，JSON（`comConf`）与 Vue 标签两种写法 props 严格等价（均已通过挂载 smoke 与 `vue-tsc` 核验）：

### JSON 配置

```json
{
  "preview": {
    "src": {
      "type": "font",
      "value": "fas-briefcase"
    }
  },
  "text": "Gift For You"
}
```

（schema / 动态渲染视角的 `comConf` 对象。）

### Vue 标签调用

```xml
<TiUploadBar
  :preview='{"src":{"type":"font","value":"fas-briefcase"}}'
  text="Gift For You" />
```

（等价的 `<TiUploadBar ... />` 模板写法。）

## 控件参数

### 数据

- **`preview`（`ImageProps`，无默认值）**：左侧文件预览配置；缺省用文件类型图标 `far-file`。
- **`progress`（`ProgressBarProps`，无默认值）**：底部进度条；其 `value` 同时驱动"是否上传中"
  与按钮区切换。
- **`text`（`string | TextSnippetProps`，无默认值）**：中间说明文字；字符串简写或完整文字片段
  配置。
- **`tip`（`string`，无默认值）**：左侧预览区的悬浮提示（写到 `title`）。
- **`nilValue`（`boolean`，无默认值）**：是否按空值渲染。
- **`placeholder`（`string`，无默认值）**：未指定 `text` 时的占位文字，缺省 `i18n:nil-obj`。

### 行为

- **`readonly`（`boolean`，无默认值）**：只读态。**只读时不渲染动作条**（`v-if="_bar.ActionBar.value && !props.readonly"`）；初始只读不挂载拖放监听（`onMounted` 判断 `!props.readonly`），本任务修复后动态切为只读时，已挂载的拖放 `drop` 与左侧前缀 `clear`/`choose-file` 点击也被拦截。
- **`uploadButton`（`ActionBarItemInfo | boolean`，默认 `true`）**：内置上传按钮；传对象可
  覆盖图标 / 文字。
- **`clearButton`（`ActionBarItemInfo | boolean`，默认 `false`）**：内置清除按钮。
- **`actions`（`ActionBarItem[]`，无默认值）**：自定义动作项，追加在内置按钮之后；未命中内置
  动作名的按钮会通过 `fire` 抛出。
- **`actionBar`（`Omit<ActionBarProps, "items">`，无默认值）**：动作条整体布局配置。
- **`accept`（`string`，无默认值）**：选文件对话框的 `accept` 过滤。
- **`multi`（`boolean`，无默认值）**：是否允许多选文件（实际只取第一个发出）。
- **`canEmptyChooseFile`（`boolean`，无默认值）**：控制左侧“选择”前缀按钮分支（模板为 `v-else-if="props.canEmptyChooseFile"`：前缀清除分支不满足且该项为真即渲染，**并非严格只在 `nilValue=true` 时出现**）；点击发 `choose-file` 事件。
- **`canReplace`（`boolean`，无默认值）**：**仅门控拖放路径**：非只读且 `!canReplace() && hasValue()` 时忽略拖入；动作条内置上传按钮路径（非只读才渲染）不检查 `canReplace`。
- **`prefixForClean`（`"no" | "yes"`，无默认值）**：是否启用前缀悬浮清除；缺省随
  `!clearButton` 自动决定。

### 外观

- **`type`（`LogicType`，无默认值）**：状态色，驱动进度条、按钮与边框配色。
- **`width` / `height`（`string | number`，无默认值）**：内容区宽高。
- **`style`（`Vars`，无默认值）**：根容器追加的内联样式。
- **`textSize`（`AspectSize`，默认 `"s"`）**：文字字号分级。
- **`textPadding`（`AspectSize`，默认 `"s"`）**：内边距分级。
- **`textAlign`（`CssAlignment`，默认 `"center"`）**：文字对齐。
- **`boxRadius`（`AspectSize`，默认 `"s"`）**：圆角分级。
- **`conStyle`（`Vars`，无默认值）**：内层内容容器追加的内联样式。
- **`conClass`（`any`，无默认值）**：内层 `.bar-con` 内容容器追加的样式类（本任务已补齐 `ConClass` 消费，未传时默认类名输出不变）。

### 回调

本组件无此组参数。

### 嵌套

本组件未提供插槽；预览、文字、动作条、进度全部由上述属性配置，内部由 `TiImage` /
`TiTextSnippet` / `TiActionBar` / `TiProgressBar` 组合，不支持通过 slot 替换。

### 事件

- **`upload`**：非只读下动作条内置上传按钮经 `Be.chooseFiles` 选到文件后发出（载荷第一个 `File`，不看 `canReplace`），或经非只读拖放门控通过后发出；真正上传由外层执行。
- **`clear`**：非只读下点击前缀清除（`!nilValue && isPrefixForClean`）或清除按钮触发，无载荷。
- **`stop-upload`**：上传中（`progress.value > 0`）且非只读（动作条渲染中）点击停止按钮触发，无载荷。
- **`choose-file`**：非只读下点击左侧“选择”前缀按钮（`canEmptyChooseFile` 分支）触发，无载荷；只发事件、不直接弹文件框，与动作条 `upload` 链路独立。
- **`fire`**：`actions` 中 `action` 为非内置字符串命令时（非只读渲染动作条时）转发动作项回调值（实测为 `item.value ?? uniqKey`），不是完整 `ActionBarEvent`；函数型 `action` 在非只读渲染动作条时直接调函数、不发 `fire`。

> 本组件同时继承 `CommonProps`（`className`、`style`），字段含义见
> [共享 Props](../../10.concepts/02-common-props.md)，本篇不再罗列。

## 更多例子

以下 3 个示例按顺序对应注册表 `exampleProps`（示例名与 `exampleProps` 的 `name` 一致；每组 JSON `comConf` 与 XML 标签 props 深等）。与源例有差异处在各示例下注明。

### 简单上传条（`simple`）

**JSON 配置**

```json
{
  "preview": {
    "src": {
      "type": "font",
      "value": "fas-briefcase"
    }
  },
  "text": "Gift For You",
  "actions": [
    {
      "text": "i18n:open",
      "action": "open"
    }
  ]
}
```

**Vue 标签**

```xml
<TiUploadBar
  :preview='{"src":{"type":"font","value":"fas-briefcase"}}'
  text="Gift For You"
  :actions='[{"text":"i18n:open","action":"open"}]' />
```

### 带进度条（`in-progress`）

**JSON 配置**

```json
{
  "preview": {
    "src": {
      "type": "font",
      "value": "far-file-zipper"
    }
  },
  "text": "Hello My Document",
  "progress": {
    "value": 0.64
  }
}
```

**Vue 标签**

```xml
<TiUploadBar
  :preview='{"src":{"type":"font","value":"far-file-zipper"}}'
  text="Hello My Document"
  :progress='{"value":0.64}' />
```

### 空值上传条（`nil`）

**JSON 配置**

```json
{
  "preview": {
    "src": {
      "type": "font",
      "value": "fas-hands-holding-child"
    }
  },
  "text": "Empty Bar",
  "nilValue": true
}
```

**Vue 标签**

```xml
<TiUploadBar
  :preview='{"src":{"type":"font","value":"fas-hands-holding-child"}}'
  text="Empty Bar"
  :nil-value='true' />
```

## 总结

`TiUploadBar` 适合横向紧凑上传入口。只读时不渲染动作条、初始只读不挂拖放，修复后动态切只读也拦截拖放与前缀改值；`canReplace` 仅约束拖放替换；前缀 `choose-file` 与按钮 `upload` 是两套独立机制。

`done` 核验范围：本批补齐 `conClass` 消费与只读前缀/动态拖放守卫（非只读默认行为不变），全部公开 Props/Events 落点已源码核对，最小例与 3 组 `exampleProps` 示例通过 JSON/XML 深等与挂载 smoke 核验。

## 延伸阅读

- **源码入口**
  - `src/lib/tile/upload/bar/ti-upload-bar-index.ts` —— 注册表信息与示例配置。
  - `src/lib/tile/upload/bar/ti-upload-bar-types.ts` —— `UploadBarProps`、`UploadBarEmitter`。
  - `src/lib/tile/upload/bar/TiUploadBar.vue` —— 横向布局、前缀清除与动作条。
  - `src/lib/tile/upload/bar/use-upload-bar.ts` —— 文字、预览、动作条与上传态计算。
  - `src/lib/tile/upload/_support/use-uploader.ts` —— 动作分发、拖放与共享上传逻辑。
- **相关文档**
  - 卡片式上传块：[ti-upload-tile](ti-upload-tile.md)。
  - 进度条：[ti-progress-bar](ti-progress-bar.md)。
  - 动作条：[TiActionBar 动作条](../action/ti-action-bar.md)。
