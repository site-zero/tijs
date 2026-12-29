---
title: TiUploadTile 上传贴片
keywords: [上传, upload, upload-tile, TiUploadTile, 文件卡片, 缩略图上传, 拖拽, TILE]
status: draft
---

# TiUploadTile 上传贴片

## 介绍

`TiUploadTile` 是小片类（`TILE`）的卡片式上传块：在一个带边框的方形贴片里，用 `TiThumb`
展示大缩略图和文字，底下挂竖向排列的操作按钮。它适合做头像上传、商品图上传、图片附件等
"大方块"上传位。

和 `TiUploadBar` 一样，它只是交互外壳：选 / 拖到文件后 `emit("upload", file)`，进度由外层
回写 `progress.value`，真正的上传在外层完成。

使用时需要注意：

- 默认尺寸 `100px × 100px`，默认内置上传与清除按钮都开启。
- 是否上传中由 `progress.value > 0` 推断；空值时可用 `placeholder` 指定占位贴片内容。
- 缩略图预览缺省用 `zmdi-plus` 加号图标作为占位。

源码目录：`src/lib/tile/upload/tile/`。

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
  "text": "Gift For You",
  "width": "140px",
  "height": "140px"
}
```

（schema / 动态渲染视角的 `comConf` 对象。）

### Vue 标签调用

```xml
<TiUploadTile
  :preview='{"src":{"type":"font","value":"fas-briefcase"}}'
  text="Gift For You"
  width="140px"
  height="140px" />
```

（等价的 `<TiUploadTile ... />` 模板写法。）

## 控件参数

### 数据

- **`preview`（`ImageProps`，无默认值）**：缩略图预览配置；缺省占位图标 `zmdi-plus`。
- **`progress`（`ProgressBarProps`，无默认值）**：上传进度；其 `value` 驱动上传态与按钮切换。
- **`text`（`string | TextSnippetProps`，无默认值）**：缩略图下方文字；缺省 `i18n:nil-obj`。
- **`tip`（`string`，无默认值）**：类型已声明，当前视图与 `use-upload-tile` 均未消费（不写根 `data-tip` 也不传给内部 `TiThumb`），未接线保留备用。
- **`nilValue`（`boolean`，无默认值）**：是否按空值渲染。
- **`placeholder`（`ThumbProps`，无默认值）**：经 `_.defaults`（以深拷贝后的 `placeholder` 补 `re` 未设的键）合并进内部 `ObjThumb` 默认配置，并非只在 `nilValue` 时才参与。

### 行为

- **`readonly`（`boolean`，无默认值）**：只读态。内置动作条按钮、`clear`、`stop-upload` 由 `onUploadActionFire` 首行拦截；本任务修复后拖放 `dragenter`/`dragover`/`drop` 也被只读守卫拦截（H31/T09-F02）。动作条仍渲染在 DOM 中；`actions` 中 `action` 为**函数**时由内部 `TiActionBar` 直接执行回调，不经只读守卫（legacy 边界，外层需在回调内自行判断只读）。
- **`uploadButton`（`ActionBarItemInfo | boolean`，默认 `true`）**：内置上传按钮。
- **`clearButton`（`ActionBarItemInfo | boolean`，默认 `true`）**：内置清除按钮。
- **`actions`（`ActionBarItem[]`，无默认值）**：追加的自定义动作项（与默认项浅合并）。`action` 为内置命令名（`choose-file`、`clear`、`stop-upload`）走内置分支；其他字符串命令经 `fire` 转发；`action` 为函数则直接调用该函数（不发 `fire`）。
- **`actionBar`（`Omit<ActionBarProps, "items">`，无默认值）**：动作条整体布局配置。
- **`accept`（`string`，无默认值）**：选文件对话框 `accept` 过滤。
- **`multi`（`boolean`，无默认值）**：是否允许多选（实际只取第一个发出）。
- **`canEmptyChooseFile`（`boolean`，无默认值）**：类型已声明但 `TiUploadTile` 当前未消费（不会切换左侧选择入口），未接线保留备用。
- **`canReplace`（`boolean`，无默认值）**：**仅约束拖放替换路径**：非只读且 `!canReplace() && hasValue()` 时忽略拖入；内置按钮选文件路径不检查 `canReplace`（两个入口规则不混写）。

### 外观

- **`type`（`LogicType`，无默认值）**：状态色，驱动边框 / 文字 / 背景配色。
- **`width`（`string | number`，默认 `"100px"`）**：贴片宽度。
- **`height`（`string | number`，默认 `"100px"`）**：贴片高度。
- **`style`（`Vars`，无默认值）**：根容器追加的内联样式。
- **`textSize`（`AspectSize`，默认 `"s"`）**：`withDefaults` 有默认值，但 `use-upload-tile.ts` 未把它传给内部 `ObjThumb`（仅 `placeholder.textSize` 可生效），按未消费现状标明。
- **`textPadding`（`AspectSize`，默认 `"s"`）**：同 `textSize`，当前未传给内部 `ObjThumb`（`placeholder.textPadding` 可生效），未消费。
- **`textAlign`（`CssAlignment`，默认 `"center"`）**：同 `textSize`，当前未传给内部 `ObjThumb`（`placeholder.textAlign` 可生效），未消费。
- **`boxRadius`（`AspectSize`，默认 `"s"`）**：贴片圆角分级。
- **`thumbStyle`（`Vars`，无默认值）**：内部 `TiThumb` 的自定义样式。
- **`borderStyle`（`CssBorderStyle`，默认 `"solid"`）**：贴片边框样式。
- **`borderWidth`（`string | number`，无默认值）**：类型已声明但视图未消费（SCSS `border-width` 固定 `1px`；`borderStyle` 映射 `<main border>` 的 `solid/dashed/dotted`），未接线保留备用。

### 回调

本组件无此组参数。

### 嵌套

本组件未提供插槽；缩略图、文字、动作条全部由上述属性配置，内部由 `TiThumb` + `TiActionBar`
组合，不支持通过 slot 替换。

### 事件

- **`upload`**：非只读且通过各自入口门控时发出，载荷恒为第一个 `File`（`multi: true` 也只发一个），真正上传由外层执行。按钮路径经 `Be.chooseFiles` 选到非空列表即发（不看 `canReplace`/`nilValue`）；拖放路径仅在非只读且（`canReplace` 为真或 `nilValue` 为真）时发出。
- **`clear`**：非只读点击内置清除按钮时触发，无载荷。
- **`stop-upload`**：上传中（`progress.value > 0`）点击停止按钮触发（非只读），无载荷。
- **`choose-file`**：类型在 `AbstracUploadEmitter` 声明，但当前 `TiUploadTile` 从不 `emit("choose-file")`（未接线事件；勿与 `TiUploadBar` 的前缀 `choose-file` 混淆）。
- **`fire`**：`actions` 中 `action` 为非内置字符串命令时点击按钮触发；实测载荷为该项 `value ?? uniqKey`（如 `value: "PV-1"` 时载荷为 `"PV-1"`），不是 `ActionBarEvent` 对象；函数型 `action` 不发 `fire`。

> 本组件同时继承 `CommonProps`（`className`、`style`），字段含义见
> [共享 Props](../../10.concepts/02-common-props.md)，本篇不再罗列。

## 更多例子

以下 3 个示例按顺序对应注册表 `exampleProps`（示例名与 `exampleProps` 的 `name` 一致；每组 JSON `comConf` 与 XML 标签 props 深等）。与源例有差异处在各示例下注明。

### 简单上传贴片（`simple`）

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
  ],
  "width": "140px",
  "height": "200px"
}
```

**Vue 标签**

```xml
<TiUploadTile
  :preview='{"src":{"type":"font","value":"fas-briefcase"}}'
  text="Gift For You"
  :actions='[{"text":"i18n:open","action":"open"}]'
  width="140px"
  height="200px" />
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
  },
  "width": "200px",
  "height": "150px"
}
```

**Vue 标签**

```xml
<TiUploadTile
  :preview='{"src":{"type":"font","value":"far-file-zipper"}}'
  text="Hello My Document"
  :progress='{"value":0.64}'
  width="200px"
  height="150px" />
```

### 空值贴片（`nil`）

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
  "nilValue": true,
  "placeholder": {
    "text": "hahaha"
  }
}
```

**Vue 标签**

```xml
<TiUploadTile
  :preview='{"src":{"type":"font","value":"fas-hands-holding-child"}}'
  text="Empty Bar"
  :nil-value='true'
  :placeholder='{"text":"hahaha"}' />
```

## 总结

`TiUploadTile` 适合卡片式上传占位与进度展示。按钮选文件只看 `readonly`、只发首个 `File`、不看 `canReplace`；拖放入口在非只读时受 `canReplace` 与 `nilValue` 门控，`readonly` 下拖放已被拦截。因 `tip`/`canEmptyChooseFile`/`borderWidth`/`textSize` 等未接线且 `choose-file` 未发出，本篇保持 `draft`；需要左侧前缀交互用 `TiUploadBar`。

## 延伸阅读

- **源码入口**
  - `src/lib/tile/upload/tile/ti-upload-tile-index.ts` —— 注册表信息与示例配置。
  - `src/lib/tile/upload/tile/ti-upload-tile-types.ts` —— `UploadTileProps`、`UploadTileEmitter`。
  - `src/lib/tile/upload/tile/TiUploadTile.vue` —— 贴片布局与竖向动作条。
  - `src/lib/tile/upload/tile/use-upload-tile.ts` —— `TiThumb` 与动作条组装。
  - `src/lib/tile/upload/_support/use-uploader.ts` —— 动作分发、拖放与共享上传逻辑。
- **相关文档**
  - 横向上传条：[ti-upload-bar](ti-upload-bar.md)。
  - 缩略图：[ti-thumb](ti-thumb.md)。
  - 动作条：[TiActionBar 动作条](../action/ti-action-bar.md)。
