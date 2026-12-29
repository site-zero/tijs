---
title: TiLoading 加载标牌
keywords: [加载, loading, TiLoading, 等待, spinner, 加载中, 视图]
status: draft
---

# TiLoading 加载标牌

## 介绍

`TiLoading` 是视图类（`VIEW`）的加载占位标牌，源码目录 `src/lib/view/loading/`。它本身没有自定义 Props 类型，而是直接接收 `RoadblockProps` 并渲染内部 `TiRoadblock`：预设加载图标 `fas-spinner fa-spin`（旋转 spinner 图标，不是沙漏；沙漏 `fas-hourglass-half` 是注册表卡片的展示图标）、文字 `i18n:loading` 与 `autoI18n: true`。

使用时需要注意：

- 模板写法是 `<TiRoadblock class="ti-loading" v-bind="props" />`，因此 `RoadblockProps` 的 `icon`、`text`、`mode`、`layout`、`size`、`links` 等都可以传给 `TiLoading` 覆盖默认值。
- `TiLoading.vue` 自己**没有调用 `defineEmits`**。`click-icon`、`click-text` 监听器会作为未声明 attrs 落到内部根组件 `TiRoadblock` 上；`TiRoadblock` 声明了这两个 emit，所以监听器仍能收到内部冒泡上来的组件事件。在模板里写 `@click-icon`、`@click-text` 即可接收。
- 想铺满父容器需显式设置 `mode: 'cover'`；`TiLoadingInfo.liveStyle`（100%×100%）只影响设计器/预览中的实时样式，不等于组件默认 `mode`。

## 例子

### JSON 配置

```json
{
}
```

### Vue 标签调用

```xml
<TiLoading />
```

## 控件参数

参数类型来自 `RoadblockProps`，默认值来自 `TiLoading.vue` 的 `withDefaults` 或内部 `TiRoadblock` 的默认逻辑。

### 数据

- **`text`（`string`，默认 `"i18n:loading"`）**：提示文字；默认开启 `autoI18n` 时经 `i18n:` 前缀查当前语言包（例如 `en-us` 环境实测渲染 `Loading...`），具体显示文案随当前语言包而定。
- **`icon`（`IconInput`，默认 `"fas-spinner fa-spin"`）**：提示图标；传自定义图标类名或图标输入即可替换旋转样式。
- **`links`（`RoadblockLink[]`，无默认值）**：底部链接列表；默认不展示链接区。

### 行为

- **`autoI18n`（`boolean`，默认 `true`）**：是否解析 `text` 中的 `i18n:` 前缀。改为 `false` 且保留默认 `text` 时会原样显示字面字符串 `i18n:loading`。
- **`iconClickable` / `textClickable`（`boolean`，无默认值）**：是否让图标/文字可点击；为真时点击内部图标根元素（`.part-icon` 内的 `.ti-icon`）或文字 `<span>` 才发出对应点击事件（点击外层 `<section class="part-icon">` 空白边缘不会冒泡进子图标根）。

### 外观

- **`mode`（`"cover" | "fit" | "auto"`，行为缺省 `'fit'`）**：`useRoadblock` 用 `mode-${props.mode || "fit"}` 生成类名，不传时实际渲染 `mode-fit`；`cover` 覆盖父容器、`auto` 走 `mode-auto` 样式。
- **`layout`（`"A" | "B" | "C"`，行为缺省 `'A'`）**：`useRoadblock` 用 `layout-${props.layout || "A"}` 生成类名，不传时实际为 `layout-A`。
- **`size`（`AspectSize`，行为缺省按布局取 `'b'` 或 `'m'`）**：`useRoadblock` 取 `props.size ?? ('B' == props.layout ? 'm' : 'b')`，所以默认 `layout`（A）下默认字号档位为 `b`（根节点内联样式出现 `font-size: var(--ti-fontsz-b)`）。
- **`opacity`（`"faint" | "shadowy" | number`，无默认值）**：遮罩/标牌透明度风格或数值。
- **`iconStyle` / `textStyle` / `style`（`Vars`，无默认值）**：图标、文字、整体容器的内联样式配置（数值尺寸经 `CssUtils.toStyle` 归一化）。

### 回调

本组件无自定义回调 Prop；图标、文字点击通过下方事件对接。

### 嵌套

本组件未提供插槽；内部固定渲染 `TiRoadblock`，图标与文字分别由 `icon`、`text` 决定，传入 slot 不会替换标牌内容。

### 事件

以下两个事件名对应内部 `TiRoadblock` 的 emit，在 `TiLoading` 上通过事件监听 fallthrough 接收：

- **`click-icon`**：当 `iconClickable` 为真时点击图标触发；无业务数据载荷。
- **`click-text`**：当 `textClickable` 为真时点击文字触发；无业务数据载荷。

> `TiLoading` 的 Props 类型是 `RoadblockProps`，包含 `CommonProps`（`className`、`style` 等），机械共享字段说明见 [共享 Props](../../10.concepts/02-common-props.md)。

## 更多例子

注册表 `exampleProps` 只有一项（名称 `simple-loading`，`comConf: {}`）。语言包中虽有 `example-color-loading` 文案键，但 `TiLoadingInfo.exampleProps` **没有**登记彩色示例，故本篇不虚构第二个示例。

### 简单加载标牌（`simple-loading`）

**JSON 配置**

```json
{
}
```

**Vue 标签**

```xml
<TiLoading />
```

## 总结

`TiLoading` 适合数据加载、运算等待等轻量占位：默认旋转 spinner + `i18n:loading`。需要错误、空态、成功等非加载提示时直接用 `TiRoadblock`；需要百分比进度与日志面板时用 `TiProcess`。
## 延伸阅读

- **源码入口**
  - `src/lib/view/loading/ti-loading-index.ts` —— 注册表信息、`liveStyle` 与 `simple-loading` 示例。
  - `src/lib/view/loading/TiLoading.vue` —— 默认 Props 与 `TiRoadblock` 透传模板。
  - `src/lib/view/roadblock/ti-roadblock-types.ts` —— `RoadblockProps` 与 `RoadblockLink`。
- **相关文档**
  - 通用占位 / 空态标牌：[ti-roadblock](ti-roadblock.md)。
  - 进度与日志面板：[ti-process](ti-process.md)。
