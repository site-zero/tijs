---
title: TiInputCombo 复合输入框
keywords: [复合输入, 自动补全, combo, TiInputCombo, 下拉建议, 模糊匹配, INPUT, optionFilter, 选项过滤, 动态选项, 级联, 联动]
status: done
---

# TiInputCombo 复合输入框

## 介绍

`TiInputCombo` 是输入类（`INPUT`）的复合输入框：一个带前后缀图标的文本输入框，在输入
过程中弹出下拉建议列表，既可以直接把输入串作为值提交，也可以从建议列表里选中一个标准
选项。它介于「纯文本框」与「必须从选项里选一个」的下拉框之间——适合城市名、联系人、
标签这类「大部分命中历史选项、但也允许自由输入」的字段。

交互要点：

- 输入内容变化后，若 `tipShowDelay` 设为大于 `0`，则按该毫秒数反弹跳再触发建议查询；
  未设置时立即查询。命中选项高亮时按回车 / 方向键选中，直接失焦则把当前输入串作为值提交。
- 建议列表只能由 `loadOptions` 按当前输入文本异步加载；本组件没有静态 `options` / 字典配置。
- 打开了 `showDebugInfo` 会在控件下方展开一张调试表，实时显示原始值、当前选项、建议、
  显示文本等内部状态，开发期定位问题用。

源码目录：`src/lib/input/combo/`。

## 例子

### JSON 配置

```json
{
  "value": "Some Text",
  "valueCase": "upperAll",
  "autoSelect": true,
  "maxSize": 10
}
```

### Vue 标签调用

```xml
<TiInputCombo
  value="Some Text"
  value-case="upperAll"
  :auto-select="true"
  :max-size="10"
  @change="onChange"
/>
```

## 控件参数

### 数据

- **`value`（`any`，无默认值）**：控件值；可以是原始输入串，也可以是选中标准选项后的
  完整选项对象（`valueType` 决定以哪种形态带出，字段来自 `BoxValueProps`）。
- **显示文本**：`DisplayTextProps` 决定输入框里显示哪一段文字；聚焦时是否切回原始值由
  `useTextWhenFocus` 控制。
- **值管道**：`valueCase`、`trimed`、`valuePiping`、`pipeContext`、`pipeProcessers`
  属于展示与回写前的值规整管道，字段含义见
  [值规整管线](../../40.features/value/use-value-input.md)。
- **建议列表**：数据只来自 `loadOptions`（见「回调」），没有静态 `options` / 字典配置；
  `BoxDropListProps`、`OptionItemProps` 只控制列表渲染格式与项取值（`tipList`、`tipFormat`、
  `getIcon/getText/getTip/getValue` 等）。`optionKeepRaw` 虽经 `BoxDropListProps` 声明，
  但只影响 `useBoxDropList` 从原始项取字段，不参与候选过滤。
- **选项过滤（当前限制）**：`InputComboProps` 只声明了 `showCleanOption`（经
  `OptionItemProps`）、`lookup`、`optionKeepRaw`，**未声明 `optionFilter`、`optionFilterVars`、
  `fixedOptions` 与 `clearOptionItemIcon/Text/Style`**。虽然 `use-input-combo-api.ts` 内部调用了
  `useOptionsFilter(props, ...)`，但未声明的字段进不了 `props`：在配置里写 `optionFilter` 等不会
  生效（过滤器恒为不过滤）；`showCleanOption` 是例外，可插入“清除”项，但清除项文字 / 样式
  只能走默认值，无法用 `clearOptionItem*` 定制。
  - 需要按字段过滤候选时：改用 `TiInput` / `TiDroplist`（继承 `BoxOptionsDataProps`，支持
    `optionFilter` + `optionKeepRaw`），字段级写法见
    [options-cascade](../../40.features/options/options-cascade.md)，过滤流水线见
    [use-options-filter](../../40.features/options/use-options-filter.md)。
  - 若必须留在 `TiInputCombo`：在 `loadOptions(query)` 里按查询条件自行过滤或请求后端，
    组件只负责把返回列表变为建议。

### 行为

- **`autoSelect`（`boolean`，无默认值）**：聚焦输入框时是否自动全选已有文本。
- **`autoFocus`（`boolean`，无默认值）**：组件创建时是否自动聚焦输入框。
- **`useTextWhenFocus`（`boolean`，无默认值）**：默认聚焦且可编辑时输入框会切回显示
  原始值；开启后即使聚焦也保持显示翻译后的文本，避免展示 UUID 之类不友好的原始主键。
- **`tipShowDelay`（`number`，无默认值）**：输入停止后多少毫秒才查询 / 过滤建议列表；只有
  大于 `0` 时才做 debounce，未设置或 `<= 0` 时输入即查询（类型注释里的 `500ms` 不是运行默认值）。
- **`showDebugInfo`（`boolean`，无默认值）**：是否在控件下方展开内部状态调试表。
- **只读**：`readonly` 来自共享只读配置，只读时输入框不可编辑、不弹建议。

### 外观

- **`BoxAspectProps`**：状态色、字号、内边距、圆角、宽度等外观通道，变量来源见
  [样式系统](../../10.concepts/05-style-system.md)。
- **尺寸提示**：`ShowBoxSizeProps`（`showSizeWhen`、`showSizeAt`、`forceShowSizeWhen`、
  `maxSize` 等）控制是否在输入框角落显示当前文本长度 / 容量提示。
- **前后缀图标**：`BoxPrefixSuffixProps` 配置前缀 / 后缀图标及其悬浮态、清除行为。

### 回调

- **`loadOptions`（`(query?: string | null) => Promise<Vars[]>`，无默认值）**：按当前输入
  文本异步加载建议选项列表；`query` 为输入框中的查询文本，返回值用于渲染下拉建议列表。

### 嵌套

- **`head`**：主输入区头部内容插槽，渲染在文本框上层。
- **`tail`**：主输入区尾部内容插槽，渲染在文本框下层。

### 事件

- **`change`**：载荷为新值（原始串或选项对象，取决于 `valueType`）；选中建议项或失焦
  提交输入串时触发。
- **`focus`**：输入框获得焦点时触发，无载荷。
- **`blur`**：输入框失去焦点时触发，无载荷。
- **`click`**：载荷为 `value`；点击控件主体时触发。
- **`click:prefix-icon` / `click:suffix-icon`**：点击前后缀图标时触发。

> 本组件同时继承 `CommonProps`、`BoxCompositionProps`、`DisplayTextProps`、
> `PlaceholderProps`、`ReadonlyProps`、`OptionItemProps`、`BoxDropListProps`、
> `ShowBoxSizeProps`、`BoxAspectProps`、`ValuePipeProps`、`BoxPrefixSuffixProps`、
> `BoxValueProps`，字段含义见 [共享 Props](../../10.concepts/02-common-props.md)，
> 本篇不再罗列。

## 更多例子

以下示例与注册表 `exampleProps` 一一对应。

### 复合输入（`simple`）

**JSON 配置**

```json
{
  "value": "Some Text",
  "valueCase": "upperAll",
  "autoSelect": true,
  "showSizeWhen": "auto",
  "showSizeAt": "top-right",
  "forceShowSizeWhen": "fullsize",
  "maxSize": 10
}
```

**Vue 标签**

```xml
<TiInputCombo
  value="Some Text"
  value-case="upperAll"
  :auto-select="true"
  show-size-when="auto"
  show-size-at="top-right"
  force-show-size-when="fullsize"
  :max-size="10"
/>
```

## 总结

`TiInputCombo` 适合「自由输入为主、历史选项为辅」的字段；必须强制从给定枚举里选一个时
改用 `TiDroplist` / `TiMultiDroplist`；只需要纯文本录入、不需要建议列表时改用
`TiInputText`。它的建议数据只能通过 `loadOptions` 异步加载（没有静态 `options`），可用
`tipShowDelay` 控制请求频率；需要按字段过滤候选时改用 `TiInput` / `TiDroplist`，或在
`loadOptions` 内自行过滤。

## 延伸阅读

- **源码入口**
  - `src/lib/input/combo/ti-input-combo-index.ts` —— 注册表信息与示例配置。
  - `src/lib/input/combo/input-combo-types.ts` —— `InputComboProps`、`InputComboEmitter`。
  - `src/lib/input/combo/TiInputCombo.vue` —— 视图、输入区与建议浮层接线。
  - `src/lib/input/combo/use-input-combo-api.ts` —— 值、建议与焦点状态。
  - `src/lib/input/combo/support/` —— 输入变化、选项选择、遮罩点击等交互细分逻辑。
- **相关文档**
  - 值规整管道：[use-value-input](../../40.features/value/use-value-input.md)。
  - 选项过滤与固定项：[use-options-filter](../../40.features/options/use-options-filter.md)。
  - 字段级级联（动态选项 / 清空子字段）：[options-cascade](../../40.features/options/options-cascade.md)。
  - 共享 Props 与只读 / 占位字段：[共享 Props](../../10.concepts/02-common-props.md)。
  - 事件回写规则：[事件绑定](../../10.concepts/03-event-binding.md)。
