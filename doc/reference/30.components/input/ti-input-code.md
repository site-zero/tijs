---
title: TiInputCode 编号输入
keywords: [编号, code, TiInputCode, 记录主键, 编码输入, 描述区, 字典编号, 选项过滤, optionFilter, optionKeepRaw, 级联, 联动]
status: done
---

# TiInputCode 编号输入

## 介绍

业务表单里经常既要保存短编码（如物料码 `'WT'`、国家码 `'CN'`）又要让人看懂含义。`TiInputCode` 在 `TiInput` 底座上做了一层「左编码输入框 + 右描述文本区」的组合视图。
**它并不是裸的 `TiInput` 默认值：本组件就地覆盖了多个默认值（尤其 `valueCase: 'upperAll'`、`mustInOptions: true`、`useRawValue: true`），且 `change` 只发标量编码（清空或假值编码为 `null`）。**
- 组件 `race` 为 `INPUT`，源码目录为 `src/lib/input/code/`。
- 只读沿底座 box3 的只读链生效（输入框只读、清除与下拉不触发，提交不发 `change`）；复制描述/编码的复制图标本身不改模型值。

## 例子

先给一份最小可用配置，同时给出 schema / `comConf` 的 JSON 形态与 Vue 模板形态（两者配置项等价，Vue 片段附 `@change` 监听入口）：

### JSON 配置

```json
{
  "value": "BO",
  "options": [
    {
      "value": "BO",
      "text": "Boat",
      "type": "WAREHOUSE"
    },
    {
      "value": "WT",
      "text": "Weight",
      "type": "LOGISTICS"
    }
  ],
  "optionFilter": {
    "type": "WAREHOUSE"
  },
  "optionKeepRaw": true
}
```

初值 `'BO'` 在候选内且匹配 `optionFilter: {type: 'WAREHOUSE'}`；左侧输入框默认显示编码 `'BO'`，右侧描述区显示 `'Boat'`。

### Vue 标签调用

```xml
<TiInputCode
  value="BO"
  :options="[{value: 'BO', text: 'Boat', type: 'WAREHOUSE'}, {value: 'WT', text: 'Weight', type: 'LOGISTICS'}]"
  :option-filter="{type: 'WAREHOUSE'}"
  :option-keep-raw="true"
  @change="onChange"
/>
```

（Vue 标签片段的 props 绑定与上面的 JSON `comConf` 一一对应；`@change` 为可选事件监听示例。）

## 控件参数

> 机械共享 Props（尺寸、颜色、样式、提示、禁用等横切字段）不在此逐一复制，见 [共享 Props](../../10.concepts/02-common-props.md)。`readonly` 因涉及本组只读契约在本篇「行为」单列。

### 数据

- **`value`（`any`（标量编码），默认 `undefined`（组件层未设默认；内部 `_item` 初始 `null`））**：模型值是编码值本身（如 `'BO'`），不是整行对象。内部 `_item` 保存当前标准项，`value` 由底座 `props.value` 驱动加载。
- **`options` / `getText` / `getIcon` / `getTip`（`DictInput` 类型同 `TiInput`，命名字典传注册名）及 `optionFilter` / `optionFilterVars` / `fixedOptions` / `showCleanOption` / `optionKeepRaw`（链接与说明见 [options-cascade](../../40.features/options/options-cascade.md) 与 [use-options-filter](../../40.features/options/use-options-filter.md)）。
- **`valueType`（被内部覆盖）（`string`，默认 内部固定 `std-item`（对外输出标量））**：内部 `<TiInput>` 模板在 `v-bind="InputConfig"` 之后**写死了 `valueType="std-item"`**（`TiInputCode.vue:200`）：外部即使传 `valueType: 'raw-item'` 也会被覆盖。`TiInputCode` 自己的 `onBoxItemChange` 再发 `emit('change', it?.value || null)`，所以对外 `change` 载荷始终是编码标量（实测传 `valueType: 'raw-item'` 选 `'WT'` 仍发字符串 `'WT'`）。
- **`valueCase`（`string`，默认 `"upperAll"`）**：变体默认覆盖：未配置管道规则时默认把输入值统一转大写再匹配候选（实测输入 `'wt'` 命中 `'WT'` 候选并发出 `'WT'`）。若业务编码大小写敏感，请显式调整该值。
- **`useRawValue`（`boolean`，默认 `true`）**：变体默认覆盖：为 `true` 时左侧输入框默认显示编码值（如 `'BO'`），右侧描述区显示可读文本——这是默认状态就有的分工，**不是**靠 `useTextWhenFocus` 切换出来的（本组件未把 `useTextWhenFocus` 设为默认 true）。
- **`mustInOptions`（`boolean`，默认 `true`）**：变体默认覆盖：比底座 `TiInput`（组件层无统一默认）更严格，默认手输不在候选的值提交时会被底座改为 `null`。
- **`valuePiping`（`string | string[]`，默认 `['$TRIM', '$CASE']`（默认管道））**：实际生效的值管道表达式（继承自 `ValuePipeProps`）：`InputConfig` 未 omit 它，透传给内层 box3 `useValuePipe`。默认管道下输入 `'zzz'` 经 `$TRIM` 和 `$CASE`（本组件 `valueCase` 默认 `'upperAll'`）发出 `'ZZZ'`；若自定义 `valuePiping: '$MY'` 并配 `pipeProcessers` 覆盖处理器，实测把 `'zzz'` 改写为 `'WT'`（`mustInOptions: false` 时外层 `change` 发 `'WT'`）。详见 [use-value-pipe](../../40.features/value/use-value-pipe.md)。
- **`pipeContext`（`Vars`，默认 无）**：管道处理器执行的上下文变量对象，随 `valuePiping` 一起经 `InputConfig` 透传到内层底座管道。
- **`pipeProcessers`（`Record<string, ValueProcesser>`，默认 无）**：自定义/覆盖管道处理器映射（如 `{ $MY: (s) => s === 'zzz' ? 'WT' : s }`），同名键覆盖内置处理器（`$TRIM` / `$CASE`），见 [use-value-pipe](../../40.features/value/use-value-pipe.md)。
- **`getDisplayText`（`string`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`getText`（`string | Convertor<Vars, string | undefined>`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`getTip`（`string | Convertor<Vars, string | undefined>`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`getValue`（`((string | ((item: Vars, index: number) => any)) & (string | Convertor<Vars, any>))`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`hintVars`（`Vars`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`lookup`（`ItemLookupInput | ItemLookupInput[] | ItemMatcher`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`renderHint`（`string | ((vars: Vars) => string)`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`tipList`（`Omit<ListProps, "data">`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`dictVars`（`Vars`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`fixedOptions`（`Vars[] | (() => Vars[])`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`optionFilter`（`Record<string, any> | Record<string, any>[] | BoxOptionFilterMaker | "lookup"`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`optionFilterVars`（`Vars`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`optionKeepRaw`（`boolean`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`tipFormat`（`BoxDropItemFormat`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。

### 行为

- **`readonly`（`boolean | Match`，默认 无（假值））**：经 box3 底座拦截值提交（含程序化 change），不发出 `change`。
- **`canInput` / `trimed` / `autoSelect`（`boolean`，默认 `true` / `true` / `true`）**：`TiInputCode` 的 `withDefaults` 把这三项显式设为 `true`（`trimed` 开关在 `useValuePipe` 中仍未接线，`$TRIM` 恒执行；`autoSelect` 在 `TiInput` 本身无统一默认）。
- **`tipShowTime` / `tipUseHint`（`string` / `boolean`，默认 `"focus"` / `false`）**：`tipShowTime` 默认 `'focus'`，`tipUseHint` 默认 `false`（与底座一致，默认加载走 `getData` 不走 `query`）。另外当 `InputConfig` 未设置 `tipFormat` 时组件内部补默认 `tipFormat: 'VT'`。
- **`hideDescription`（`boolean`，默认 `false`）**：为 `true` 时不给主区域设置编码宽度 `mainBodyStyle`，并且**不渲染右侧描述区**；为 `false`（默认）时左侧按 `codeWidth` 定宽、右侧渲染描述文本。
- **`showDebugInfo`（`boolean`，默认 无）**：调试信息开关：`InputConfig` 的 `_.omit` 列表未排除它（`TiInputCode.vue:43-53`），随 `v-bind="InputConfig"` 透传给内层 `TiInput` 由 box3 消费（`bunya` 外部样本也传了它）。
- **`autoFocus`（`boolean`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`autoI18n`（`boolean`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`canInput`（`boolean`，默认 `true`）**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`clearOptionItemText`（`string`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`forceCookHint`（`boolean`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`forceShowSizeWhen`（`ForceShowBoxSizeWhen`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`fullsizeTipType`（`LogicType`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`keepEmptyValue`（`boolean`，默认 未设默认（`undefined`））**：未被 `InputConfig` omit（透传给内层 box3），但底座 box3 主提交链未读取 `keepEmptyValue`，不额外改变内层空串处理。
- **`maxSize`（`number`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`openLink`（`string | Convertor<AnyOptionItem, string>`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`oversizeTipType`（`LogicType`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`safesizeTipType`（`LogicType`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`showSizeAt`（`ShowBoxSizeAt`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`showSizeWhen`（`ShowBoxSizeWhen`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`tipListWidth`（`string`，默认 未设默认（`undefined`））**：`tipListWidth` 在 `InputCodeProps` 类型链中声明，但被 `InputConfig` 的 `_.omit` 显式排除（`TiInputCode.vue:43-53`），不会经 `v-bind` 传给内层 `TiInput`；外观/提示需求请用本组件专用 Prop 或 `customizeStyle`。
- **`tipShowDelay`（`number`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`showCleanOption`（`boolean`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`useTextWhenFocus`（`boolean`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。

### 外观

- **`codeWidth`（`string`，默认 `"5em"`）**：编码显示宽度，作用于 `mainBodyStyle.width`（主区域样式），不是单独给内部 `<input>` 设 CSS `width`。
- **`gap`（`string`，默认 `"t"`）**：编码区与右侧描述区之间的间距档位（影响 `marginLeft` 间距）。
- **`descriptionPlaceholder`（`string`，默认 `''`（空串））**：当前没有选中项 `_item` 时右侧描述区显示的占位文本（如配 `'Choose State'`）；自定义实测有效。
- **`textBoxStyle`（`Vars`，默认 无（内部回退 `{}`））**：右侧描述区的顶层样式 Prop：`CodeTextStyle` 以 `_.cloneDeep(props.textBoxStyle ?? {})` 为基础，叠加 `gap` 间距与 `customizeStyle` 返回的 `codeTextStyle` 后渲染到描述区 `:style`（`TiInputCode.vue:76-85`）。**顶层 Prop 名是 `textBoxStyle`**，不是 `codeTextStyle`。
- **`align`（`CssAlignment`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`autoPrefixIcon`（`boolean`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`boxFontSize`（`AspectSize`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`boxPadding`（`AspectSize`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`boxRadius`（`AspectSize | "none"`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`clearOptionItemIcon`（`IconInput | null`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`clearOptionItemStyle`（`Vars`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`flexAuto`（`boolean`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`getIcon`（`string | Convertor<Vars, IconInput | undefined>`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`hideBorder`（`boolean`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`inputStyle`（`Vars`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`partMainStyle`（`Vars`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`placeholder`（`string`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`prefixHoverIcon`（`IconInput | null`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`prefixIcon`（`IconInput | null`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`prefixIconFor`（`BoxIconFor<any>`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`suffixHoverIcon`（`IconInput | null`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`suffixIcon`（`IconInput | null`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`suffixIconFor`（`BoxIconFor<any>`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`tipItemTagStyles`（`{ text?: Vars | undefined; tip?: Vars | undefined; value?: Vars | undefined; }`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`tipListMinWidth`（`string`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`type`（`LogicType`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`mainBodyStyle`（`Vars`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。
- **`width`（`string`，默认 未设默认（`undefined`））**：未被 `InputConfig` 的 `_.omit` 排除（`TiInputCode.vue:43-53`），随模板 `<TiInput v-bind="InputConfig">` 透传给内层 `TiInput`（内层固定 `valueType='std-item'`，相关默认覆盖见本篇「行为」），按 `TiInput` 同名 Prop 契约消费。

### 回调

- **`getDescription`（`(item: any) => string` 或函数字符串配置，默认 无（按内置回退））**：自定义从当前选中项计算右侧描述文本的函数。未设置时的内置回退规则（`TiInputCode.vue:87-106`）：`useRawValue: true`（默认）取 `text ?? tip ?? value`（如 `'Boat'`）；`useRawValue: false` 取 `tip ?? text ?? value`（同一条数据会优先显示 `tip` 如 `'TipFirst'`）。若 `_item` 不存在则回退 `descriptionPlaceholder ?? ''`。
- **`customizeStyle`（`(rawItem: Vars | null) => InputCodeCustomizedStyle | undefined | void`，默认 无）**：返回动态外观覆盖对象 `InputCodeCustomizedStyle`（`ti-input-code-types.ts:5-8`）：其子键 **`boxAspect`**（合入内部输入框 `InputConfig`）与 **`codeTextStyle`**（合入右侧描述区 `CodeTextStyle`）**只是返回值字段、不是本组件顶层 Props**。回调第一个参数来自 `_rawItem`（`TiInputCode.vue:69-72`），`_rawItem` 只在 `updateItem()` 按 `props.value` 加载链写入（`:152` 起）：挂载 `'BO'` 后列表点选 `'WT'`（外部未同步改 `props.value`）时正常发 `change('WT')`、描述变 `'Weight'`，但回调最后收到的参数仍是 `'BO'` 的原始行；清空 `props.value` 也不刷新该参数。
- **`onValueChange`（`(newVal: any) => void`，默认 无）**：继承自 `InputBoxProps`（`types-box-value.ts:22`）且未被 `InputConfig` omit，透传给内层 `TiInput` 并在内层 `emit('change')` **之前**调用（`use-ti-input-box3-api.ts`）。**载荷与外层 `change` 不同**：因内层写死 `valueType='std-item'`，`onValueChange` 收到的是内层标准项对象 `newVal`（实测选中 `'WT'` 时为 `{"text":"Weight","value":"WT"}` 形态的标准项对象），随后外层 `onBoxItemChange` 才向外发标量 `change('WT')`。只读或未变化时不触发。
- **iconFor 等回调**：底座自定义图标映射回调按 `use-box-icon` 规则执行（只读下仍会求图标，但改值提交被拦截）。

### 嵌套

本组件未向外部提供可用插槽：模板在内部占用了底座的 `tail` 插槽渲染右侧描述区，也没有把 `head` 插槽转发给外层——实测外部给 `<TiInputCode>` 传 `#head` / `#tail` 模板插槽均渲染 0 个节点。需要自定义前后内容请用外层布局包裹，或直接组合 [ti-input](ti-input.md)。

### 事件

- **`change`**（载荷 `string` 或 `null`——类型签名写 `string`，但运行时是 `it?.value || null`，`TiInputCode.vue:118`）：选中候选或提交编码时发出编码标量；清空、未命中或编码值为 `0` / `''` 等假值时统一发 **`null`**。
- **`click:prefix-icon` / `click:suffix-icon`（经 `$attrs` 透传）**：`TiInputCode` 自身的 `defineEmits` **只声明了 `change`**，因此这两个监听器不会被当作已声明 emit 拦截，而是作为 fallthrough 监听器落到根 `<TiInput>` 上——实测配置 `prefixIconFor: 'click'` 后点击前缀图标**能收到**回调。
- **当前不发射的事件**：`focus` / `blur` / `click` 底座本身不发，本组件也不发，绑定后 0 触发（不要在文档或业务里假设它们从 `TiInput` 继承后可用）。

## 更多例子

下面逐个对应 `ti-xxx-index.ts` 中的 `exampleProps`（示例名与注册表 `name` 保持一致，JSON 为 `comConf` 原文，Vue 为等价标签写法）。

本篇注册表 `TiInputCodeInfo.exampleProps` 共 1 项（`simple`），下面配置与该内联 `comConf` 一致（源码文件内未被引用的 `ex-input-code-simple.ts` 不混入本篇示例）。注意 `#Quantities` 属于宿主应用需预先注册的命名字典，仓库本身不带这份业务字典数据。

### i18n:simple（`simple`）

**JSON 配置**

```json
{
  "placeholder": "Choose WT",
  "options": "#Quantities",
  "optionFilter": {
    "type": "WAREHOUSE"
  },
  "optionKeepRaw": true,
  "value": "BO"
}
```

**Vue 标签**

```xml
<TiInputCode
  placeholder="Choose WT"
  options="#Quantities"
  :option-filter="{type: 'WAREHOUSE'}"
  :option-keep-raw="true"
  value="BO"
  @change="onChange"
/>
```

注册表实际引用的是 `ti-input-code-index.ts:44` 的内联配置：`options: '#Quantities'`、`optionFilter: {type: 'WAREHOUSE'}`、`optionKeepRaw: true`、初值 `value: 'BO'`。**不是**源码目录里未被注册表引用的 `example/ex-input-code-simple.ts`（后者写的是 `#WeightUnits` / `KG`）。使用前请先在宿主应用注册 `#Quantities` 字典并确保数据行含 `type: 'WAREHOUSE'` 的 `'BO'` 记录（见 [字典模型](../../10.concepts/06-dict-model.md)），否则初值候选匹配不到。

## 总结

`TiInputCode` 适合「编码落库 + 旁边中文/英文描述」的场景：默认大写规整（`valueCase: 'upperAll'`）、默认必须在候选内、输入框显示编码、右侧描述默认取 `text`。集成时牢记 `valueType` 被覆盖、`change` 假值变 `null`、`customizeStyle` 参数不随列表点选实时更新，且不向外提供插槽。

## 延伸阅读

- **源码入口**
  - `src/lib/input/code/ti-input-code-index.ts` —— 注册表信息与示例配置。
  - `src/lib/input/code/ti-input-code-types.ts` —— `InputCodeProps`。
  - `src/lib/input/code/TiInputCode.vue` —— 编码区 + 描述区视图。
- **相关文档**
  - 选项过滤与级联配置：[use-options-filter](../../40.features/options/use-options-filter.md)、[options-cascade](../../40.features/options/options-cascade.md)。
  - 底座输入框（值管道、插槽与 `use-display-text` 规则）：[ti-input](ti-input.md)。
  - 命名字典注册机制：[06-dict-model.md](../../10.concepts/06-dict-model.md)。
  - 共享 Props：[02-common-props.md](../../10.concepts/02-common-props.md)。
