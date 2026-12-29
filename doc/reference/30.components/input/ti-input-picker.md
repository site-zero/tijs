---
title: TiInputPicker 挑选输入框
keywords: [挑选, 弹窗选择, picker, TiInputPicker, 模态选择, scaffold, INPUT, 选项过滤, optionFilter, optionKeepRaw, 级联, 联动]
status: done
---

# TiInputPicker 挑选输入框

## 介绍

`TiInputPicker` 是输入类（`INPUT`）的挑选输入框，注册表带 `scaffold` 脚手架标签。它的
设计意图是：一个普通输入框，点击后弹出模态框在更大的界面里挑选值（比如从树形目录、
大列表、地图里选一个记录），再把结果回填进输入框。

**当前版本它只是 `TiInput`（box3）的一层薄包装**：视图里直接渲染 `<TiInput v-bind="InputProps" @change="emit('change', $event)" />`，参数原样透传，内部 `TiInput` 的 `change` 已显式转发给外层（载荷类型 `any`）。还没有实现「点击弹出挑选对话框」的行为，`dialog` 属性已经在类型里声明，但视图尚未消费，保留备用。

使用时需要注意：

- 值输入与 `@change` 回写已与 `TiInput` 对齐，但仍不要指望 `dialog` 弹窗或插槽转发已经生效。
- 如果需要「输入框 + 弹出日历 / 颜色板」这类已落地的弹出选择，请直接用 `TiInputDate`、
  `TiInputColor` 等具体控件。

源码目录：`src/lib/input/picker/`。

## 例子

### JSON 配置

```json
{
  "value": "Some Value"
}
```

### Vue 标签调用

```xml
<TiInputPicker value="Some Value" @change="onChange" />
```

## 控件参数

### 数据

- **`value`（`any`，来自 `InputBoxProps`）**：控件当前值，透传给内部 `TiInput`。
- **选项与显示**：`options` / `dictVars` / `getIcon` / `getText` / `getTip` / `getValue`（`DictProps`）、
  `getDisplayText` 等（`DisplayTextProps`）、`tipList` / `tipFormat` 等（`BoxDropListProps`）
  全部继承自 `InputBoxProps`（box3 输入框基类）并透传给内部 `TiInput`；字典规则见
  [字典模型](../../10.concepts/06-dict-model.md)。
- **选项过滤与固定项（`InputPickerProps` 继承 `InputBoxProps`，其中含 `BoxOptionsDataProps`）**：
  这些字段随 `v-bind` 原样透传给内部 `TiInput`；候选列表按「清除项 → 固定项 → 过滤后的字典项」拼装。
  流水线规则见 [use-options-filter](../../40.features/options/use-options-filter.md)，字段级级联的
  完整示例见 [options-cascade](../../40.features/options/options-cascade.md)。
  - **`optionFilter`（`Record<string, any> | Record<string, any>[] | BoxOptionFilterMaker | "lookup"`，无默认值）**：
    候选过滤器。对象 / 数组按 `Match` 匹配描述过滤；函数接收 `optionFilterVars` 返回
    `(item) => boolean`；`"lookup"` 走 `lookup` 规则（未声明 `lookup` 时恒真）。
  - **`optionFilterVars`（`Vars`，无默认值）**：过滤器上下文——函数形态作为入参，对象形态用于解释
    `optionFilter` 里的变量（`=键` 写法）。
  - **`fixedOptions`（`Vars[] | (() => Vars[])`，无默认值）**：置顶到候选列表前部的固定项；
    函数形态每次取列表现算。
  - **`optionKeepRaw`（`boolean`，默认 `false`）**：是否保留字典原始项。**按自定义字段
    （如 `type`）过滤时必须设为 `true`**，否则选项先被转成 `{icon,text,tip,value}` 标准项，
    自定义字段会被丢弃，过滤条件命中不了。
  - **`showCleanOption`（`boolean`，默认 `false`）**：是否在候选列表首部插入“清除”项（`value: null`）。
  - **`clearOptionItemIcon`（`IconInput | null`，无默认值）**：清除项图标；传 `null` 不显示图标。
    源码注释称缺省 `zmdi-delete`，但当前实现直接取传入值、未回填默认图标，需要时请显式传入。
  - **`clearOptionItemText`（`string`，默认 `"i18n:clear"`）**：清除项文字，支持 `i18n:` 写法。
  - **`clearOptionItemStyle`（`Vars`，默认 `{ color: "var(--ti-color-secondary)" }`）**：清除项内联样式。
- **值管道**：`ValuePipeProps` 字段含义见
  [use-value-pipe](../../40.features/value/use-value-pipe.md)。

- **值管道消费位置**：本组件自身不调用 `useValuePipe`，`ValuePipeProps` 随 `v-bind="InputProps"` 传给内部 `TiInput`（box3）消费。

### 行为

- **`dialog`（`AppModalProps`，无默认值）**：挑选对话框的配置；**类型已声明，当前版本
  视图未接线，保留备用**。
- 其余交互开关（`readonly`、`autoFocus`、`autoSelect`、`useTextWhenFocus`、
  `tipShowTime`、`tipShowDelay`、`keepEmptyValue` 等）均来自 `InputBoxProps`，透传给
  内部 `TiInput`。

### 外观

全部外观通道（`BoxAspectProps`、前后缀图标 `BoxPrefixSuffixProps`、尺寸提示
`ShowBoxSizeProps`）来自 `InputBoxProps`，透传渲染；变量来源见
[样式系统](../../10.concepts/05-style-system.md)。

### 回调

本组件未新增回调；`dialog` 是挑选对话框配置（类型已声明，视图未消费），不是回调。
`InputBoxProps` 的 `onValueChange`、`prefixIconFor` / `suffixIconFor` 等回调类字段均继承并
透传给内部 `TiInput`，见 [ti-input](ti-input.md)。

### 嵌套

本组件未提供插槽；内部 `TiInput` 的插槽也没有向外转发。

### 事件

- **`change`**：由模板 `@change="emit('change', $event)"` **显式转发**内部 `TiInput` 的 `change`，每次内部值变化提交时触发一次；emit 载荷声明已从 `number` **拓宽为 `any`**（匹配 box3 `InputBoxEmitter` 的 `(event: 'change', value: any): void`，既有 `(v: number) => void` 监听代码也仍可编译）。实测输入 `'xyz'`、`''`、`'42'` 依次原样回写这 3 个载荷（字符串 `'42'` 不会自动转成数字，`''` 在这条手打 change 路径上就是 `''`），同时 `onValueChange` 回调也照常各执行一次，互不吞掉。
- **`click:prefix-icon` / `click:suffix-icon`**：组件自身未声明这两个事件，监听作为 fallthrough 落到内部 `TiInput` 的同名 emit 上；当 `prefixIconFor` / `suffixIconFor` 设为 `'click'` 时点击对应图标触发，**无载荷参数**（回调收到 0 个参数）。
- **`focus` / `blur` / `click`（当前基线未触发，勿依赖）**：同样未在 Picker 声明，fallthrough 到内部 `TiInput` 的同名 emit 监听而非根 div 原生 DOM 监听；box3 已声明这三个事件但当前基线未发出它们，实测对内部输入框派发 focus/blur、根节点派发 click 时外层 `onFocus` / `onBlur` / `onClick` 均为 0 次。box3 未发出这三事件时，本节与 [ti-input](ti-input.md) 均按当前不发射记录；后续若源码接线需同步更新两页。

> 本组件参数主体继承自 `InputBoxProps`（即 box3 输入框基类），共享字段含义见
> [共享 Props](../../10.concepts/02-common-props.md)，本篇不再罗列。

## 更多例子

以下示例与注册表 `exampleProps` 一一对应。

### 简单挑选框（`simple`）

**JSON 配置**

```json
{}
```

**Vue 标签**

```xml
<TiInputPicker />
```

## 总结

`TiInputPicker` 是面向未来「弹窗式挑选」场景预留的脚手架组件：当前可作为带显式 `@change` 转发的薄 `TiInput` 包装使用，但**没有弹窗挑选功能，也不转发插槽**。需要弹出面板选择时，按场景选择已落地的 `TiInputDate` / `TiInputDatetime`（日历浮层）、`TiInputColor` 等具体控件（`TiInputColor` / `TiInputIcon` 目前也是 scaffold 占位，见各自页面说明）。

## 延伸阅读

- **源码入口**
  - `src/lib/input/picker/ti-input-picker-index.ts` —— 注册表信息与示例配置。
  - `src/lib/input/picker/ti-input-picker-types.ts` —— `InputPickerProps`（`InputBoxProps`
    加 `dialog`）。
  - `src/lib/input/picker/TiInputPicker.vue` —— 薄包装视图，透传 `TiInput`。
- **相关文档**
  - 被透传的输入框基类：[TiInput 输入框](./ti-input.md)（box3）。
  - 选项过滤与固定项：[use-options-filter](../../40.features/options/use-options-filter.md)。
  - 字段级级联（动态选项 / 清空子字段）：[options-cascade](../../40.features/options/options-cascade.md)。
  - 值处理管道（值经 box3 `useValuePipe` 处理）：[use-value-pipe](../../40.features/value/use-value-pipe.md)。
  - 共享 Props：[共享 Props](../../10.concepts/02-common-props.md)。
