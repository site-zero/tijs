---
title: TiToggle 拨动开关
keywords: [拨动开关, 开关, toggle, TiToggle, switch, 滑动开关, 布尔开关]
status: done
---

# TiToggle 拨动开关

## 介绍

`TiToggle` 是滑块式拨动开关，和 `TiCheck` 共用同一套 `useBooleanInput` 真假值映射，只是视觉形态为左右拨动轨道。
**判真只看 `isTrue` 或 `values[1]`（深比较），等于 `values[0]` 或其他值均为「关」；组件默认 `value: false`，最小配置就是空对象 `{}`。**
- 组件 `race` 为 `INPUT`，源码目录为 `src/lib/input/toggle/`。
- 只读由 `useBooleanInput.emitToggle` 内部拦截：只读点击 `<aside>` 轨道不发 `change`。

## 例子

先给一份最小可用配置，同时给出 schema / `comConf` 的 JSON 形态与 Vue 模板形态（两者配置项等价，Vue 片段附 `@change` 监听入口）：

### JSON 配置

```json
{}
```

空配置 `{}` 与 `<TiToggle />` 等价：初态为关（默认 `value: false`），与注册表 `simple` 示例完全一致（修正了旧文档 JSON 写 `{}` 而 Vue 写 `:value="true"` 的不一致）。

### Vue 标签调用

```xml
<TiToggle
  @change="onChange"
/>
```

（Vue 标签片段的 props 绑定与上面的 JSON `comConf` 一一对应；`@change` 为可选事件监听示例。）

## 控件参数

> 机械共享 Props（尺寸、颜色、样式、提示、禁用等横切字段）不在此逐一复制，见 [共享 Props](../../10.concepts/02-common-props.md)。`readonly` 因涉及本组只读契约在本篇「行为」单列。

### 数据

- **`value`（`any`，默认 `false`）**：当前开关值（`TiToggle.vue:16` 默认 `false`）。选中（开）判定：有自定义 `isTrue` 函数时用 `isTrue(value)`；否则仅当 `_.isEqual(values[1], value)` 时为开（`use-boolean-input.ts:151`）——**不是**「与 `values` 中任意一项相等即为开」。
- **`values`（`[any, any]`，默认 按 `props.value` 类型推断）**：`[关值, 开值]`。未传时按当前值类型推断：数字值推断为 `[0, 1]`（实测 `TiToggle` 配 `value: 0` 点击发出 `1`），布尔或其他类型推断为 `[false, true]`。
- **`text`（`string | string[]`，默认 无（默认无文字））**：开关旁文字；`TiToggle` 没有默认 `text`（不像 `TiCheck` 默认 `'i18n:yes'`），传二元组分别显示关/开态文字（支持 `i18n:` 前缀）。
- **`icon`（`IconInput | [IconInput, IconInput]`，默认 无）**：开关内图标，可传二元组区分两态。
- **`tip`（`string | string[]`，默认 无）**：悬浮提示文本。

### 行为

- **`readonly`（`boolean | Match`，默认 `false`）**：`emitToggle` 只读直接返回，点击轨道不翻转也不发 `change`。
- **受控回写提示**：`emitToggle` 由 `props.value` 推导下一值（当前为真发 `values[0]`，否则发 `values[1]`），新值与 `props.value` 不等时发 `change`。非受控固定 `value` 连续点击会重复发同一个目标值（如固定 `value: false` 连点发 `[true, true]`），请用 `v-model` 受控。
- **`tipable`（`TipableProps`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`TiToggle.vue:43`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。

### 外观

- **`type` / `boxFontSize`（`LogicType` / `string`，默认 组件样式默认）**：轨道主题色类型与尺寸字号档位（如 `type: 'warn'`、`boxFontSize: 'h'`）。
- **style 中的 CSS 变量**：`style` 支持通过 `--btn-size`、`--box-width`、`--box-height`、`--off-left`、`--space` 等 CSS 变量微调轨道与圆钮几何尺寸（见下方 `with-icon-tip` 示例）。
- **`boxFontSize`（`AspectSize`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`TiToggle.vue:31`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`type`（`LogicType`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`TiToggle.vue:29`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`width`（`string`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`TiToggle.vue:30`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。

### 回调

- **`isTrue`（`(val: any) => boolean`，默认 无）**：自定义开态判定函数（覆盖默认 `values[1]` 深比较）。

### 嵌套

本组件未提供插槽，轨道与文字由模板固定渲染。

### 事件

- **`change`**（载荷 `any`）：点击根 `<aside>` 且非只读、目标值与 `props.value` 不等时触发，载荷为 `values` 中对应的另一项（关→开为 `values[1]`，开→关为 `values[0]`）。

## 更多例子

下面逐个对应 `ti-xxx-index.ts` 中的 `exampleProps`（示例名与注册表 `name` 保持一致，JSON 为 `comConf` 原文，Vue 为等价标签写法）。

### i18n:simple（`simple`）

**JSON 配置**

```json
{}
```

**Vue 标签**

```xml
<TiToggle
  @change="onChange"
/>
```

空配置 `{}`，与组件默认 `value: false` 及最小示例一致。

### i18n:ti-toggle-example-for-int（`for-int`）

**JSON 配置**

```json
{
  "value": 1,
  "text": "Enable Check",
  "type": "warn",
  "boxFontSize": "t"
}
```

**Vue 标签**

```xml
<TiToggle
  :value="1"
  text="Enable Check"
  type="warn"
  box-font-size="t"
  @change="onChange"
/>
```

`value: 1` 的数字型开关（未传 `values` 时数字推断为 `[0, 1]`，点击会发 `0` 切回关）。

### i18n:ti-toggle-example-with-icon-text（`with-icon-text`）

**JSON 配置**

```json
{
  "value": true,
  "text": [
    "i18n:no",
    "i18n:yes"
  ],
  "icon": [
    "fas-radiation",
    "fas-check"
  ],
  "boxFontSize": "h"
}
```

**Vue 标签**

```xml
<TiToggle
  :value="true"
  :text="['i18n:no', 'i18n:yes']"
  :icon="['fas-radiation', 'fas-check']"
  box-font-size="h"
  @change="onChange"
/>
```

`text` 二元组 `["i18n:no", "i18n:yes"]` 分别对应关/开文字。

### i18n:ti-toggle-example-with-icon-tip（`with-icon-tip`）

**JSON 配置**

```json
{
  "style": {
    "--space": "-1px",
    "--off-left": "-1px",
    "--btn-size": "2em",
    "--box-width": "4em",
    "--box-height": "1em",
    "--icon-size": "1.3em"
  },
  "value": 1,
  "type": "secondary",
  "icon": "fas-spinner fa-spin",
  "text": "i18n:ti-toggle-example-loading",
  "tip": "i18n:ti-toggle-example-loading-tip",
  "boxFontSize": "h"
}
```

**Vue 标签**

```xml
<TiToggle
  :style="{'--space': '-1px', '--off-left': '-1px', '--btn-size': '2em', '--box-width': '4em', '--box-height': '1em', '--icon-size': '1.3em'}"
  :value="1"
  type="secondary"
  icon="fas-spinner fa-spin"
  text="i18n:ti-toggle-example-loading"
  tip="i18n:ti-toggle-example-loading-tip"
  box-font-size="h"
  @change="onChange"
/>
```

演示通过 `style` 内 CSS 自定义属性调整滑块尺寸与偏移量。

## 总结

`TiToggle` 用于视觉上的滑动开关，数据契约与 `TiCheck` 一致（`values` 二元组、`isTrue` 判真、`change` 载荷为对面值）。JSON `{}` 与 `<TiToggle />` 都是默认关态；方框勾选样式选 `TiCheck`；多状态按钮组选 `TiSwitcher`。

## 延伸阅读

- **源码入口**
  - `src/lib/input/toggle/ti-toggle-index.ts` —— 注册表信息与示例配置。
  - `src/lib/input/toggle/ti-toggle-types.ts` —— `ToggleProps`。
  - `src/lib/input/toggle/TiToggle.vue` —— 视图与拨动接线。
- **相关文档**
  - 真假值映射 hook：[use-boolean-input](../../40.features/value/use-boolean-input.md)。
  - 方框勾选组件：[ti-check](ti-check.md)。
  - 布尔开关组：[ti-switcher](ti-switcher.md)。
  - 共享 Props：[02-common-props.md](../../10.concepts/02-common-props.md)。
