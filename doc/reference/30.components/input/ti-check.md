---
title: TiCheck 勾选框
keywords: [勾选框, 复选框, checkbox, TiCheck, 布尔开关, 勾选, 自定义真假值]
status: done
---

# TiCheck 勾选框

## 介绍

`TiCheck` 是 TiJS 的标准勾选框，内部通过 `useBooleanInput` 把「选中/未选中」映射成任意二元值对（默认 `false`/`true`，也可自定义 `'N'/'Y'`、`[12, 19]` 或任意对象）。
**真假判定铁律：缺省只有值深度等于 `values[1]` 才算选中，等于 `values[0]` 是假（不是「等于 values 中任意一项都算选中」）；自定义判断请传 `isTrue`。**
- 组件 `race` 为 `INPUT`，源码目录为 `src/lib/input/check/`。
- 布尔映射完整 hook 契约见 `use-boolean-input`（链接见「相关文档」）；本页保留组件自身参数与实测事件行为。

## 例子

先给一份最小可用配置，同时给出 schema / `comConf` 的 JSON 形态与 Vue 模板形态（两者配置项等价，Vue 片段附 `@change` 监听入口）：

### JSON 配置

```json
{
  "value": true
}
```

默认 `value` 为 `false`（未选中），下面最小示例显式传 `value: true` 展示选中初态；文字默认取 `i18n:yes`（英文环境下显示 `"Yes"`）。

### Vue 标签调用

```xml
<TiCheck
  :value="true"
  @change="onChange"
/>
```

（Vue 标签片段的 props 绑定与上面的 JSON `comConf` 一一对应；`@change` 为可选事件监听示例。）

## 控件参数

> 机械共享 Props（尺寸、颜色、样式、提示、禁用等横切字段）不在此逐一复制，见 [共享 Props](../../10.concepts/02-common-props.md)。`readonly` 因涉及本组只读契约在本篇「行为」单列。

### 数据

- **`value`（`any`，默认 `false`）**：当前值（`TiCheck.vue:18` `withDefaults` 默认 `false`）。选中态由 `useBooleanInput` 判定：未传 `isTrue` 时，当解析后的二元组长度 `> 1`，仅 `_.isEqual(values[1], props.value)` 为真（`use-boolean-input.ts:151`）——等于 `values[0]` 是假，不等于 `values[1]` 的其他任意值也为假。
- **`values`（`[any, any]`，默认 按 `props.value` 类型推断）**：`[假值, 真值]` 二元组。未传 `values` 时 `getBoolValues`（`use-boolean-input.ts:130`）按当前 `props.value` 类型推断：数字值推断为 `[0, 1]`，布尔值或其他类型推断为 `[false, true]`。
- **`text`（`string | string[]`，默认 `"i18n:yes"`）**：勾选框旁文字；传二元组时按开/关状态分别显示，支持 `i18n:` 前缀。默认经 i18n 翻译为 `"Yes"`。
- **`icon`（`IconInput | [IconInput, IconInput]`，默认 `["zmdi-square-o", "zmdi-check-square"]`）**：未选中 / 选中两种状态对应的图标。
- **`tip`（`string | string[]`，默认 无）**：悬浮提示文本（支持 `i18n:` 前缀与二元组）。

### 行为

- **`readonly`（`boolean | Match`（`ReadonlyProps`），默认 `false`）**：`useBooleanInput.emitToggle` 首行通过 `useReadonly` 检查只读，只读时点击根节点不执行切换、不发 `change`。
- **isTrue 函数见「回调」**：真假判定优先级：`props.isTrue` 为函数时优先调用它判断当前值是否为真（例如把 `'other'` 也判为开），否则走上面的 `values[1]` 深比较规则。
- **非受控重复点击注意**：`emitToggle` 用 `I = isTrue(props.value) ? 0 : 1` 从 `props.value` 推导对面值（`values[0]` 或 `values[1]`），且仅当目标值与 `props.value` 深比较不等时 `emit('change', val)`。如果外部固定传 `value: false` 而不回写，连续点击两次会发两次 **`[true, true]`**（不会自己内部翻转成 false）——请配合 `v-model` 或在 `change` 中回写。
- **`tipable`（`TipableProps`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`TiCheck.vue:51`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。

### 外观

- **`type` / `boxFontSize` / `boxPadding`（共享外观字段，默认 见组件样式）**：勾选框颜色主题类型、字号与内边距（`type` 如 `'primary'` / `'secondary'` 等）。
- **`tipMaxWidth` / `tipContentType` / `tipDockMode`（`string` 等，默认 `"640px"` / `"text"` / `"V"`）**：提示框宽度上限、内容类型与停靠模式（`TiCheck.vue` `withDefaults` 显式默认）。
- **`boxFontSize`（`AspectSize`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`TiCheck.vue:39`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。

### 回调

- **`isTrue`（`(val: any) => boolean`，默认 无）**：自定义「当前值是否处于选中态」的判定函数；传入后覆盖默认的 `values[1]` 深比较判定（实测 `value: 'other', values: ['N','Y'], isTrue: v => v === 'other'` 显示为选中态）。

### 嵌套

本组件未提供插槽；图标、勾选文字与提示由 `icon`、`text`、`tip` 属性驱动。

### 事件

- **`change`**（载荷 `any`）：点击根节点 `.ti-check` 且非只读、计算出的对面值与 `props.value` 深比较不等时触发；载荷为 `values` 中与当前状态相对的另一项（开→关发 `values[0]`，关→开或 `values[0]` 态发 `values[1]`）。

## 更多例子

下面逐个对应 `ti-xxx-index.ts` 中的 `exampleProps`（示例名与注册表 `name` 保持一致，JSON 为 `comConf` 原文，Vue 为等价标签写法）。

### i18n:simple（`simple`）

**JSON 配置**

```json
{
  "value": true,
  "text": "hello"
}
```

**Vue 标签**

```xml
<TiCheck
  :value="true"
  text="hello"
  @change="onChange"
/>
```

`value: true` 配自定义 `text: 'hello'`，展示默认布尔值下的选中态。

### i18n:ti-check-example-customized-values（`customized-values`）

**JSON 配置**

```json
{
  "value": "Hello",
  "text": [
    "I said: 'Hello'",
    "I said: 'World'"
  ],
  "values": [
    "Hello",
    "World"
  ]
}
```

**Vue 标签**

```xml
<TiCheck
  value="Hello"
  :text="['I said: \'Hello\'', 'I said: \'World\'']"
  :values="['Hello', 'World']"
  @change="onChange"
/>
```

自定义字符串真假值对 `['Hello', 'World']`，`text` 二元组分别对应两态文字。

### i18n:ti-check-example-cus-number（`cus-number`）

**JSON 配置**

```json
{
  "value": 19,
  "text": "Actived",
  "values": [
    12,
    19
  ]
}
```

**Vue 标签**

```xml
<TiCheck
  :value="19"
  text="Actived"
  :values="[12, 19]"
  @change="onChange"
/>
```

`values: [12, 19]` 数字映射（注意不是 0/1），当前 `value: 19` 为真。

### i18n:ti-check-example-cus-any（`cus-any`）

**JSON 配置**

```json
{
  "value": {
    "color": "red"
  },
  "text": "Actived",
  "values": [
    {
      "color": "red"
    },
    {
      "age": 18
    }
  ]
}
```

**Vue 标签**

```xml
<TiCheck
  :value="{color: 'red'}"
  text="Actived"
  :values="[{color: 'red'}, {age: 18}]"
  @change="onChange"
/>
```

任意对象作为真假值（深比较 `_.isEqual`），适合布尔枚举对象。

### i18n:ti-check-example-with-icon-tip（`with-icon-tip`）

**JSON 配置**

```json
{
  "value": true,
  "type": "secondary",
  "icon": "fas-spinner fa-spin",
  "text": "i18n:ti-toggle-example-loading",
  "tip": "i18n:ti-toggle-example-loading-tip",
  "boxFontSize": "h"
}
```

**Vue 标签**

```xml
<TiCheck
  :value="true"
  type="secondary"
  icon="fas-spinner fa-spin"
  text="i18n:ti-toggle-example-loading"
  tip="i18n:ti-toggle-example-loading-tip"
  box-font-size="h"
  @change="onChange"
/>
```

组合旋转图标、主题类型与 i18n 提示键（语言包键为组件示例内置 i18n 资源）。

## 总结

`TiCheck` 用 `values` + `isTrue` 就能适配后端布尔、`0/1`、`'Y'/'N'` 或对象枚举。判断「是否选中」只看 `isTrue` 或 `values[1]`，使用受控 `v-model` 避免非受控连点重复发同一真值。视觉上是拨动开关而非方框勾选时看 [ti-toggle](ti-toggle.md)。

## 延伸阅读

- **源码入口**
  - `src/lib/input/check/ti-check-index.ts` —— 注册表信息与示例配置。
  - `src/lib/input/check/ti-check-types.ts` —— `CheckProps`。
  - `src/lib/input/check/TiCheck.vue` —— 视图与切换接线。
  - `src/lib/_features/use-boolean-input.ts` —— 真假值映射与两态内容 hook。
- **相关文档**
  - 布尔值输入 hook：[use-boolean-input](../../40.features/value/use-boolean-input.md)。
  - 滑动开关：[ti-toggle](ti-toggle.md)。
  - 候选项多选：[ti-check-list](ti-check-list.md)。
  - 共享 Props：[02-common-props.md](../../10.concepts/02-common-props.md)。
