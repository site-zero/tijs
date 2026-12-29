---
title: TiProcess 处理过程
keywords: [处理过程, process, TiProcess, 进度, progress, 进度条, 日志, 可中止, 视图]
status: draft
---

# TiProcess 处理过程

## 介绍

`TiProcess` 是视图类（`VIEW`）的后台任务过程面板，源码目录 `src/lib/view/process/`。模板固定按顺序排布：标题（可选）、进度条（始终渲染 `TiProgressBar`）、中止按钮区（可选）、状态列表（可选）和日志区（可选）。

使用前必须知道的边界：

- **后补 `logs` 不自动挂滚动观察器**：`MutationObserver` 只在 `onMounted` 时对当时已存在的 `.part-logs` DOM（`$logs.value`）调用一次 `observe`，没有 `watch` 在日志容器后出现时重新挂观察。若挂载时 `logs` 为 `undefined` / `null`，之后才补入数组，日志区会正常出现并更新文本，但**后续推送日志不会触发自动滚底**。需要自动滚底时，请在初始配置中就传入数组（可以是 `[]`）。
- `logs` 模板判断是 `v-if="props.logs"`：空数组 `[]` 为真值，会渲染日志框；只要 `progress.value`（缺省按 `0`）小于 `range` 上限（缺省上限 `1`），日志框末尾就显示旋转的「处理中」行。
- `listCurrentRowIndex` 的 `watch` **没有 `immediate: true`**：首次挂载传入的初始索引不会触发滚动，只有挂载后该值发生变化且内部 `TiList` 已挂载时才调用 `scrollIntoViewByIndex`。

## 例子

### JSON 配置

```json
{
  "title": "Process Title",
  "fillMode": "fit",
  "progress": {"value":0.23},
  "logs": []
}
```

### Vue 标签调用

```xml
<TiProcess title="Process Title" fill-mode="fit" :progress="{ value: 0.23 }" :logs="logs" />
```

要让后补日志也滚底，可在宿主侧监听日志数组变化后自行操作容器 `scrollTop = scrollHeight`，或保证初始就传 `logs` 数组。

## 控件参数

### 数据

- **`title`（`string | TextSnippetProps`，无默认值）**：标题。字符串转换为 `{ text: title }` 交给 `TiTextSnippet`；对象原样 `v-bind`。空字符串/未传时不渲染标题。
- **`progress`（`ProgressBarProps`，无默认值）**：进度条参数，原样 `v-bind` 给始终渲染的 `TiProgressBar`。常用 `value`（配合 `range`，`range` 默认 `[0, 1]`）与 `type`。未传 `progress` 时仍渲染进度条（内部 `value` 按未传处理），而「处理中」动画完成判断使用 `progress?.value || 0` 与 `progress?.range || []` 解构出的第二项（上限缺省 `1`），`value >= max` 时隐藏动画。
- **`logs`（`string[]`，无默认值）**：日志行字符串数组。数组本身需保持响应式（如 `reactive` / `ref` 的 `.value` 内 `push`）才能让 DOM 更新；自动滚底只观察 DOM 子节点列表变化（`{ childList: true, subtree: false }`），且仅对挂载时已存在的容器生效。
- **`listData`（`Vars[]`，无默认值）**：状态行数据。只有 `props.listData` 为真值（空数组也为真值）才渲染状态列表区并挂载内部 `TiList`，数据通过显式 `:data="props.listData"` 传入。
- **`listConf`（`ListProps`，无默认值）**：内部 `TiList` 的额外配置。组件先深拷贝 `listConf`（缺省 `{}`）再用 `_.defaults` 补默认值：`{ className: 'cover-parent', canSelect: false, showChecker: false, canHover: false, multi: false, allowUserSelect: true, borderStyle: 'dashed' }`——调用方在 `listConf` 中显式给出的同名字段优先。`data` 与 `style` 由模板显式属性接管。

### 行为

- **`fillMode`（`"cover" | "fit" | "auto"`，无默认值）**：`fit` 给根节点追加 `fit-parent` 类，`cover` 追加 `cover-parent` 类，`auto` 或缺省不追加这两个布局类；组件未设置默认 `fillMode`。
- **`abort`（`string | ButtonProps`，无默认值）**：中止按钮配置。字符串转为 `{ text: abort }`；对象通过 `_.assign({ text: 'i18n:cancel' }, abort)` 合并（未写 `text` 时补默认文字，显式传 `text: undefined` 会覆盖默认值）。点击按钮触发 `abort` 事件，组件本身不执行取消任务或停止请求逻辑，业务方需在事件里自行取消任务。
- **`listCurrentRowIndex`（`number`，无默认值）**：0 起始行号。挂载后值变化、且内部列表引用存在、且值为 `number` 时调用 `scrollIntoViewByIndex(index)`；`undefined` 与非数值忽略。

### 外观

- **`progressPartStyle`（`Vars`，无默认值）**：绑定在外层 `<div class="part-progress">` 的内联样式。
- **`listPartStyle`（`Vars`，无默认值）**：实际绑定在**内部 `TiList` 的 `style`**（`:style="props.listPartStyle"`），外层 `<div class="part-list">` 本身不绑该样式。
- **`logPartStyle`（`Vars`，无默认值）**：绑定在日志区 `<div class="part-logs">` 的内联样式（需 `logs` 为真值才渲染该元素）。

### 回调

本组件无自定义回调 Prop；任务取消通过注入外部监听 `abort` 事件完成。

### 嵌套

本组件未提供插槽（模板未写 `<slot>`，传插槽不会渲染）。固定组合子组件：`TiTextSnippet`（标题）、`TiProgressBar`（进度）、`TiButton`（中止）、`TiList`（状态列表）。

### 事件

- **`abort`**：点击中止按钮时触发，`emit('abort')` 不传业务参数（回调收到 `undefined`）。是否继续执行后续逻辑由宿主决定。

> `TiProcess` 声明了 `inheritAttrs: false`：未声明的非 Prop 属性不会自动落到根 `.ti-process` 上。`className`、`style`（`CommonProps`）被显式合成为根 `TopClass`/`TopStyle`（`style` 数值经 `toSize` 转换），详见 [共享 Props](../../10.concepts/02-common-props.md)。

## 更多例子

`simple` 与 `abortable` 下方 JSON 是与注册表 `comConf` **完整一致**的全部字段（含全部 31 行 `logs`）；`list` 的 `listData` 源码在模块加载时循环生成 100 行对象（前 20 行 `icon` 为 `{ type: 'font', value: 'fas-check', logicType: 'success' }` 图标对象、其余 80 行为 `'fas-hourglass-start'` 字符串），下方 JSON 只展示第 1 行作节选，已明确标注。

### 简单（`simple`）

**JSON 配置**

```json
{
  "title": "Process Title",
  "fillMode": "fit",
  "progress": {"value":0.23},
  "logs": ["2021-05-01 12:00:00 - Start","2021-05-01 12:00:01 - Step 1","2021-05-01 12:00:02 - Step 2","2021-05-01 12:00:03 - Step 3","2021-05-01 12:00:04 - Step 4","2021-05-01 12:00:05 - Step 5","2021-05-01 12:00:06 - Step 6","2021-05-01 12:00:07 - Step 7","2021-05-01 12:00:08 - Step 8","2021-05-01 12:00:09 - Step 9","2021-05-01 12:00:09 - Step 10","2021-05-01 12:00:01 - Step 11","2021-05-01 12:00:02 - Step 12","2021-05-01 12:00:03 - Step 13","2021-05-01 12:00:04 - Step 14","2021-05-01 12:00:05 - Step 15","2021-05-01 12:00:06 - Step 16","2021-05-01 12:00:07 - Step 17","2021-05-01 12:00:08 - Step 18","2021-05-01 12:00:09 - Step 19","2021-05-01 12:00:09 - Step 20","2021-05-01 12:00:01 - Step 21","2021-05-01 12:00:02 - Step 22","2021-05-01 12:00:03 - Step 23","2021-05-01 12:00:04 - Step 24","2021-05-01 12:00:05 - Step 25","2021-05-01 12:00:06 - Step 26","2021-05-01 12:00:07 - Step 27","2021-05-01 12:00:08 - Step 28","2021-05-01 12:00:09 - Step 29","2021-05-01 12:00:10 - End"]
}
```

**Vue 标签**

```xml
<TiProcess title="Process Title" fill-mode="fit" :progress="{ value: 0.23 }" :logs="logs" />
```

> `logs` 变量对应上方 JSON 中的 31 行数组。

### 可中止（`abortable`）

**JSON 配置**

```json
{
  "title": "Abortable Processing",
  "fillMode": "fit",
  "progress": {"type":"warn","value":0.69},
  "abort": {"icon":"far-circle-stop","type":"info"},
  "logs": ["2021-05-01 12:00:00 - Start","2021-05-01 12:00:01 - Step 1","2021-05-01 12:00:02 - Step 2","2021-05-01 12:00:03 - Step 3","2021-05-01 12:00:04 - Step 4","2021-05-01 12:00:05 - Step 5","2021-05-01 12:00:06 - Step 6","2021-05-01 12:00:07 - Step 7","2021-05-01 12:00:08 - Step 8","2021-05-01 12:00:09 - Step 9","2021-05-01 12:00:09 - Step 10","2021-05-01 12:00:01 - Step 11","2021-05-01 12:00:02 - Step 12","2021-05-01 12:00:03 - Step 13","2021-05-01 12:00:04 - Step 14","2021-05-01 12:00:05 - Step 15","2021-05-01 12:00:06 - Step 16","2021-05-01 12:00:07 - Step 17","2021-05-01 12:00:08 - Step 18","2021-05-01 12:00:09 - Step 19","2021-05-01 12:00:09 - Step 20","2021-05-01 12:00:01 - Step 21","2021-05-01 12:00:02 - Step 22","2021-05-01 12:00:03 - Step 23","2021-05-01 12:00:04 - Step 24","2021-05-01 12:00:05 - Step 25","2021-05-01 12:00:06 - Step 26","2021-05-01 12:00:07 - Step 27","2021-05-01 12:00:08 - Step 28","2021-05-01 12:00:09 - Step 29","2021-05-01 12:00:10 - End"]
}
```

**Vue 标签**

```xml
<TiProcess title="Abortable Processing" fill-mode="fit" :progress="{ type: 'warn', value: 0.69 }" :abort="{ icon: 'far-circle-stop', type: 'info' }" :logs="logs" @abort="onAbort" />
```

### 状态列表（`list`）

**JSON 配置**

```json
{
  "title": "Processing With Status",
  "fillMode": "fit",
  "progress": {"type":"info","value":0.4},
  "abort": {"icon":"fas-pause","type":"warn"},
  "listCurrentRowIndex": 0,
  "listData": [{"icon":{"type":"font","value":"fas-check","logicType":"success"},"text":"Demo 0","value":"~/demo_0.js"}]
}
```

**Vue 标签**

```xml
<TiProcess title="Processing With Status" fill-mode="fit" :progress="{ type: 'info', value: 0.4 }" :abort="{ icon: 'fas-pause', type: 'warn' }" :list-current-row-index="0" :list-data="listData" @abort="onAbort" />
```

> `listData` 变量在源码中是由脚本生成的 100 行数组，上方 JSON 只列第 1 项（`Demo 0`），挂载初值 `listCurrentRowIndex: 0` 因 watch 无 `immediate` 不会在挂载时触发滚动。

## 总结

`TiProcess` 适合导入、转换、批处理等后台任务的进度 + 状态列表 + 日志组合展示，但它只负责展示和发 `abort` 事件，不托管任务生命周期。自动滚底依赖挂载时已存在 `logs` 容器这一前提；只需轻量等待用 `TiLoading`，只需进度百分比用 `TiProgressBar`。
## 延伸阅读

- **源码入口**
  - `src/lib/view/process/ti-process-index.ts` —— 注册表信息与三项示例引用。
  - `src/lib/view/process/ti-process-types.ts` —— `ProcessProps`。
  - `src/lib/view/process/TiProcess.vue` —— 区块编排、一次性日志观察器与中止按钮。
  - `src/lib/view/process/example/` —— `simple`、`abortable`、`list` 原始示例源码目录。
- **相关文档**
  - 进度条本体：[TiProgressBar 进度条](../tile/ti-progress-bar.md)。
  - 轻量加载占位：[ti-loading](ti-loading.md)。
  - 状态列表：[ti-list](ti-list.md)。
