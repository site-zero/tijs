---
title: TiDroplist 下拉列表
keywords: [下拉列表, 下拉选择, dropdown, droplist, TiDroplist, 单选下拉, 选项过滤, optionFilter, optionKeepRaw, 级联, 联动, 二级下拉]
status: done
---

# TiDroplist 下拉列表

## 介绍

`TiDroplist` 是纯下拉单选控件：默认不允许在框里手输文本，用户点开候选列表选一项，对外发出该项的值。
**正常 TS 类型与模板主契约固定 `canInput: false`、`trimed: false`、`mustInOptions: true`（类型层 Omit 前两项加 `mustInOptions`）；但事件只转发 `change`，且最小示例初值必须在候选内。**
- 组件 `race` 为 `INPUT`，源码目录为 `src/lib/input/droplist/`。
- **值管道与查询提示主口径**：组件只链接 `use-value-pipe` 与 [字典模型](../../10.concepts/06-dict-model.md)，不复制第二套定义。

## 例子

先给一份最小可用配置，同时给出 schema / `comConf` 的 JSON 形态与 Vue 模板形态（两者配置项等价，Vue 片段附 `@change` 监听入口）：

### JSON 配置

```json
{
  "value": "cat",
  "options": [
    {
      "value": "cat",
      "text": "Cat"
    },
    {
      "value": "dog",
      "text": "Dog"
    }
  ]
}
```

初值改为候选内的 `"cat"`（显示 `"Cat"`），修正了旧文档把 `"otter"` 初值放进只有 `cat`/`dog` 候选的最小例（T07-F04）。下面介绍参数时会单独说明「候选外初值」的真实显示行为。

### Vue 标签调用

```xml
<TiDroplist
  value="cat"
  :options="[{value: 'cat', text: 'Cat'}, {value: 'dog', text: 'Dog'}]"
  @change="onChange"
/>
```

（Vue 标签片段的 props 绑定与上面的 JSON `comConf` 一一对应；`@change` 为可选事件监听示例。）

## 控件参数

> 机械共享 Props（尺寸、颜色、样式、提示、禁用等横切字段）不在此逐一复制，见 [共享 Props](../../10.concepts/02-common-props.md)。`readonly` 因涉及本组只读契约在本篇「行为」单列。

### 数据

- **`value`（`any`，默认 `undefined`（透传底座 `props.value`））**：当前选中值。最小示例给 `'cat'`；下面同时如实说明候选外初值 `otter` 的 legacy 行为，便于理解存量代码表现。
- **`options`（`DictInput`，默认 无）**：候选数组或命名字典字符串（box3 `useDict` 体系，字段映射用 `getValue`/`getText`/`getIcon`/`getTip`，`DictInput` TS 类型不含 `DictSetup` 字面量）。详细候选加载见 [use-dict](../../40.features/options/use-dict.md) 与 [字典模型](../../10.concepts/06-dict-model.md)。
- **`dictVars` / `getValue` / `getText` / `getIcon` / `getTip`（box3 字段映射类型，默认 标准字段回退）**：字典变量与原始行字段提取配置（与 `TiInput` 一致，外部如 `bunya` 的地址下拉正是这样传 `getValue: 'id'`、`getText: 'addr_name'`、`getDisplayText: 'addr_name'` 工作的，已做原样 Props 兼容挂载与选择测试）。
- **`optionFilter` / `optionFilterVars` / `fixedOptions` / `showCleanOption` / `optionKeepRaw` / `lookup`（box3 选项过滤字段，默认 见各能力页）**：候选过滤、固定附加项、清空候选与原始行保留能力完整保留（未被 Omit），说明与用法见 [use-options-filter](../../40.features/options/use-options-filter.md) 与 [options-cascade](../../40.features/options/options-cascade.md)。
- **`useTextWhenFocus`（`boolean`，默认 `true`）**：选项弹层展开 / 聚焦交互时的显示切换（`TiDroplist.vue` `withDefaults` 设为 `true`；底座在弹层展开且 `!useTextWhenFocus` 时才切换显示 `std.value`，本组件默认 true 保持文本显示）。
- **`valueCase`（`string`，默认 无）**：大小写转换模式（如 `'upperAll'`）；设置后默认管道注入 `$CASE` 处理器。
- **`valuePiping`（`string | string[]`，默认 `['$TRIM', '$CASE']`（管道串））**：值处理管道表达式，见 [use-value-pipe](../../40.features/value/use-value-pipe.md)。注意 `DroplistProps` 在 TS 类型层 Omit 了 `trimed`，常规 `DroplistProps` 传参不包含 `trimed` 开关。
- **`pipeContext` / `pipeProcessers`（`Vars` / `Record<string, ValueProcesser>`，默认 无）**：管道上下文变量与自定义处理器映射，可覆盖同名内置处理器。
- **值管道**：`valueCase`、`valuePiping`、`pipeContext`、`pipeProcessers` 等见 [use-value-pipe](../../40.features/value/use-value-pipe.md)。
- **`tipUseHint`（`boolean`，默认 `false`）**：是否把输入框当前提示值用于远程候选查询：为 `false` 时加载走 `dict.getData(false)` 不调用 `query`；为 `true` 且 hint 非空时调用 `queryData`。
- **`renderHint` / `hintVars`（`string` / `Vars`，默认 无）**：`BoxHintCookingProps` 的提示模板与变量：模板按 `${hint}` 与 `hintVars` 编译实际查询提示（`hint` 键覆盖同名 `hintVars`）；非空结果传给 `dict.query`。
- **`forceCookHint`（`boolean`，默认 无（假值））**：为 `true` 时允许空 hint 也进入 `queryData` 分支；但 `dict-impl.ts` 的 `queryData` 对空参数回退 `getData(false)` 不调用 `query`——需配合 `renderHint` 烹饪出非空串才会触发 `query`。
- **`dictVars`（`Vars`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`fixedOptions`（`Vars[] | (() => Vars[])`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`getDisplayText`（`string`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`optionFilter`（`Record<string, any> | Record<string, any>[] | BoxOptionFilterMaker | "lookup"`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`optionFilterVars`（`Vars`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`optionKeepRaw`（`boolean`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`tipList`（`Omit<ListProps, "data">`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`useRawValue`（`boolean`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`valueType`（`BoxValueType`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。

### 行为

- **canInput / trimed / mustInOptions（TS 类型 Omit + 模板固定）**：`DroplistProps = CommonProps & Omit<InputBoxProps, 'canInput' | 'trimed' | 'mustInOptions'>`（`ti-droplist-types.ts:7`）：在 TS 代码或 schema 类型检查中直接给 `DroplistProps` 传这三个字段会报 TS 超额属性错误。模板 `<TiInput>` 显式固定 `:canInput="false"`（`TiDroplist.vue:43`）、`:trimed="false"`（`:44`）、`:mustInOptions="true"`（`:45`），原生 `<input>` 因此 `readOnly`。
- **运行时 $attrs 后门（legacy 边界，业务勿依赖）**：`TiDroplist` 根节点 `inheritAttrs: true` 且未显式 `v-bind="$attrs"` 过滤：如果从 JS / 无类型 schema 绕过 TS 强传 `{canInput: true, mustInOptions: false, trimed: true}`，这三项不在 runtime props 声明里而落入 `$attrs`，fallthrough 合并时**后覆盖** `<TiInput v-bind="props">` 的内联属性。实测内层 vnode props 变为 `{canInput: true, mustInOptions: false, trimed: true}`，原生输入框 `readOnly` 变 `false`，输入 `'bird'` 提交发出 `change('bird')` 而不再清 `null`。这是 legacy `$attrs` 合并副作用，不是公开支持契约，业务代码与文档示例都不应依赖它（`trimed` 在 `useValuePipe` 中本也不作开关接线）。
- **mustInOptions 与候选外初值的真实行为**：以模板固定 `:mustInOptions="true"` 与底座 `use-ti-input-box3-api.ts` 的 `tryNotifyChange` 为准：用户在候选里提交不存在值时会把提交值清为 `null` 发出（但由于 `canInput: false` 正常用户不会手输）。**关键区分：初值或外部受控 `value` 不在候选中并不走这条清空逻辑**——实测 `value: 'otter'` 配 `cat`/`dog` 候选时，内部 `_current_item` 为 `undefined`，`try-update-by-props` 只重载当前项不发 `change`，输入框显示层回退显示裸串 **`"otter"`** 且初始 0 次 `change`。主下拉功能不受影响，后续打开下拉选 `'dog'` 正常发 1 次 `change('dog')` 并显示 `'Dog'`。
- **`readonly`（`boolean | Match`，默认 无（假值））**：透传给内层 `TiInput`：只读时无法打开候选、提交守卫拦截，不发 `change`。
- **autoI18n / autoSelect / suffixIconFor / autoPrefixIcon**：`withDefaults` 明确设置的 4 项默认值：`autoI18n: true`、`autoSelect: false`、`suffixIconFor: 'load-options'`（右侧默认显示展开候选图标）、`autoPrefixIcon: true`（注意 box3 内部不读 `autoPrefixIcon` 开关本身，前缀图标显示仍看 `prefixIcon`/`prefixIconFor` 与当前项 `icon`）。此外 `tipShowTime` 默认 `'focus'`、`tipUseHint` 默认 `false`、`lookup` 默认 `() => ['=text', '=value']`。
- **`autoFocus`（`boolean`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`autoI18n`（`boolean`，默认 `true`）**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`autoSelect`（`boolean`，默认 `false`）**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`clearOptionItemText`（`string`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`forceShowSizeWhen`（`ForceShowBoxSizeWhen`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`fullsizeTipType`（`LogicType`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`keepEmptyValue`（`boolean`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`maxSize`（`number`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`openLink`（`string | Convertor<AnyOptionItem, string>`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`oversizeTipType`（`LogicType`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`safesizeTipType`（`LogicType`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`showCleanOption`（`boolean`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`showDebugInfo`（`boolean`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`showSizeAt`（`ShowBoxSizeAt`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`showSizeWhen`（`ShowBoxSizeWhen`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`tipShowDelay`（`number`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`tipShowTime`（`BoxOptionsShowTime`，默认 `focus`）**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。

### 外观

- **`placeholder` / `tipListMinWidth` / `tipFormat`（`string`，默认 无（`tipFormat` 按展示需求设置））**：空值占位提示、候选浮层最小宽度与候选行文本/提示格式模板（如 `tipFormat: 'T'`）。
- **`showDebugInfo` / `prefixIconFor`（`boolean` / `string`，默认 无）**：调试信息开关与自定义前缀图标用途（如 `'clear'` 清除图标——但注意点击内层图标发出的 `click:prefix-icon` 事件本组件**不向外转发**，清除值本身的 `change` 由底座正常发出）。
- **`align`（`CssAlignment`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`boxFontSize`（`AspectSize`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`boxPadding`（`AspectSize`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`boxRadius`（`AspectSize | "none"`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`clearOptionItemIcon`（`IconInput | null`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`clearOptionItemStyle`（`Vars`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`flexAuto`（`boolean`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`hideBorder`（`boolean`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`inputStyle`（`Vars`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`mainBodyStyle`（`Vars`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`partMainStyle`（`Vars`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`placeholder`（`string`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`prefixHoverIcon`（`IconInput | null`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`suffixHoverIcon`（`IconInput | null`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`suffixIcon`（`IconInput | null`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`suffixIconFor`（`BoxIconFor<any>`，默认 `load-options`）**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`tipItemTagStyles`（`{ text?: Vars | undefined; tip?: Vars | undefined; value?: Vars | undefined; }`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`tipListMinWidth`（`string`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`tipListWidth`（`string`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`type`（`LogicType`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`width`（`string`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`autoPrefixIcon`（`boolean`，默认 `true`）**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。
- **`prefixIcon`（`IconInput | null`，默认 未设默认（`undefined`））**：未被 `DroplistProps` 的 `Omit`（仅 Omit `canInput`/`trimed`/`mustInOptions`）排除，经 `<TiInput v-bind="props">`（`TiDroplist.vue:42`）透传给内层 `TiInput`；未被本组件固定绑定覆盖时按 `TiInput` 同名 Prop 契约消费（本组件固定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`，向外转发 `change` 事件）。

### 回调

- **`onValueChange`（`(newVal: any) => void`，默认 无）**：未被 `DroplistProps` 的 `Omit` 排除（只 Omit `canInput`/`trimed`/`mustInOptions`），随模板 `<TiInput v-bind="props">` 原样透传给内层 `TiInput`（`TiDroplist.vue:42`），在底座 `tryNotifyChange` 中**先于** `emit('change')` 执行（`use-ti-input-box3-api.ts`）。实测点选 `'dog'` 时触发序列精确为 `onValueChange('dog')` → `change('dog')`，载荷为标量 `'dog'`。

### 嵌套

本组件未提供插槽：虽然内部是 `<TiInput>`，但 `<TiDroplist>` 既不声明也不转发插槽，实测外部传 `#head` / `#tail` 渲染 0 个节点。下拉内容完全由 `options` 和前后缀属性决定。

### 事件

- **`change`**（载荷 `any`）：唯一由包装层模板接线转发的事件（`<TiInput ... @change="onInputChange" />`）。选中候选值与 `props.value` 不等时发出（默认载荷为选中项的 `value` 值）。
- **声明但未转发 / 未实现的其他事件**：`DroplistEmitter` 类型和 `defineEmits<DroplistEmitter>()`（`TiDroplist.vue:9`）虽然声明了 `focus`、`blur`、`click`、`click:prefix-icon`、`click:suffix-icon`，但视图模板只接了 `@change`。由于这些事件名已被包装组件 `defineEmits` 声明，外部监听器**不会**经 `$attrs` 自动透传到内层 `TiInput`——实测点前缀图标（即使 `prefixIconFor: 'click'`）、点主体、focus/blur 后额外事件全为 **0**。而 `focus`/`blur`/`click` 在底座 box3 本身也无 emit。因此 `change` 是唯一可靠的公开事件。

## 更多例子

下面逐个对应 `ti-xxx-index.ts` 中的 `exampleProps`（示例名与注册表 `name` 保持一致，JSON 为 `comConf` 原文，Vue 为等价标签写法）。

下面三个示例与注册表 `TiDroplistInfo.exampleProps` 的 `name`（注意后两个是下划线 `with_icon` / `with_tip`）和 `comConf` 一致；三者初值都是 `'otter'` 且各自的 `options` 候选里**都包含 `'otter'`**，初值合法。

### i18n:simple（`simple`）

**JSON 配置**

```json
{
  "value": "otter",
  "placeholder": "Choose one Animal",
  "options": [
    {
      "value": "hippo",
      "text": "Hippo"
    },
    {
      "value": "cow",
      "text": "Cow"
    },
    {
      "value": "spider",
      "text": "Spider"
    },
    {
      "value": "frog",
      "text": "Frog"
    },
    {
      "value": "bugs",
      "text": "Bugs"
    },
    {
      "value": "otter",
      "text": "Otter"
    },
    {
      "value": "feather",
      "text": "Feather"
    },
    {
      "value": "fish",
      "text": "Fish"
    },
    {
      "value": "dragon",
      "text": "Dragon"
    },
    {
      "value": "locust",
      "text": "Locust"
    },
    {
      "value": "dove",
      "text": "Dove"
    },
    {
      "value": "crow",
      "text": "Crow"
    },
    {
      "value": "dog",
      "text": "Dog"
    },
    {
      "value": "worm",
      "text": "Worm"
    },
    {
      "value": "shrimp",
      "text": "Shrimp"
    },
    {
      "value": "mosquito",
      "text": "Mosquito"
    },
    {
      "value": "horse",
      "text": "Horse"
    },
    {
      "value": "cat",
      "text": "Cat"
    }
  ]
}
```

**Vue 标签**

```xml
<TiDroplist
  value="otter"
  placeholder="Choose one Animal"
  :options="[{value: 'hippo', text: 'Hippo'}, {value: 'cow', text: 'Cow'}, {value: 'spider', text: 'Spider'}, {value: 'frog', text: 'Frog'}, {value: 'bugs', text: 'Bugs'}, {value: 'otter', text: 'Otter'}, {value: 'feather', text: 'Feather'}, {value: 'fish', text: 'Fish'}, {value: 'dragon', text: 'Dragon'}, {value: 'locust', text: 'Locust'}, {value: 'dove', text: 'Dove'}, {value: 'crow', text: 'Crow'}, {value: 'dog', text: 'Dog'}, {value: 'worm', text: 'Worm'}, {value: 'shrimp', text: 'Shrimp'}, {value: 'mosquito', text: 'Mosquito'}, {value: 'horse', text: 'Horse'}, {value: 'cat', text: 'Cat'}]"
  @change="onChange"
/>
```

候选 `options` 里本身包含 `otter`（水獭），所以 `value: 'otter'` 在这份注册表配置中是合法的候选内初值。

### i18n:ti-droplist-example-with-icon（`with_icon`）

**JSON 配置**

```json
{
  "value": "otter",
  "placeholder": "Choose one Animal",
  "prefixIconFor": "clear",
  "showCleanOption": true,
  "options": [
    {
      "value": "hippo",
      "text": "Hippo",
      "icon": "fas-hippo"
    },
    {
      "value": "cow",
      "text": "Cow",
      "icon": "fas-cow"
    },
    {
      "value": "spider",
      "text": "Spider",
      "icon": "fas-spider"
    },
    {
      "value": "frog",
      "text": "Frog",
      "icon": "fas-frog"
    },
    {
      "value": "bugs",
      "text": "Bugs",
      "icon": "fas-bugs"
    },
    {
      "value": "otter",
      "text": "Otter",
      "icon": "fas-otter"
    },
    {
      "value": "fish",
      "text": "Fish",
      "icon": "fas-fish"
    },
    {
      "value": "dragon",
      "text": "Dragon",
      "icon": "fas-dragon"
    },
    {
      "value": "locust",
      "text": "Locust",
      "icon": "fas-locust"
    },
    {
      "value": "dove",
      "text": "Dove",
      "icon": "fas-dove"
    },
    {
      "value": "crow",
      "text": "Crow",
      "icon": "fas-crow"
    },
    {
      "value": "dog",
      "text": "Dog",
      "icon": "fas-dog"
    },
    {
      "value": "worm",
      "text": "Worm",
      "icon": "fas-worm"
    },
    {
      "value": "shrimp",
      "text": "Shrimp",
      "icon": "fas-shrimp"
    },
    {
      "value": "mosquito",
      "text": "Mosquito",
      "icon": "fas-mosquito"
    },
    {
      "value": "horse",
      "text": "Horse",
      "icon": "fas-horse"
    },
    {
      "value": "cat",
      "text": "Cat",
      "icon": "fas-cat"
    }
  ]
}
```

**Vue 标签**

```xml
<TiDroplist
  value="otter"
  placeholder="Choose one Animal"
  prefix-icon-for="clear"
  :show-clean-option="true"
  :options="[{value: 'hippo', text: 'Hippo', icon: 'fas-hippo'}, {value: 'cow', text: 'Cow', icon: 'fas-cow'}, {value: 'spider', text: 'Spider', icon: 'fas-spider'}, {value: 'frog', text: 'Frog', icon: 'fas-frog'}, {value: 'bugs', text: 'Bugs', icon: 'fas-bugs'}, {value: 'otter', text: 'Otter', icon: 'fas-otter'}, {value: 'fish', text: 'Fish', icon: 'fas-fish'}, {value: 'dragon', text: 'Dragon', icon: 'fas-dragon'}, {value: 'locust', text: 'Locust', icon: 'fas-locust'}, {value: 'dove', text: 'Dove', icon: 'fas-dove'}, {value: 'crow', text: 'Crow', icon: 'fas-crow'}, {value: 'dog', text: 'Dog', icon: 'fas-dog'}, {value: 'worm', text: 'Worm', icon: 'fas-worm'}, {value: 'shrimp', text: 'Shrimp', icon: 'fas-shrimp'}, {value: 'mosquito', text: 'Mosquito', icon: 'fas-mosquito'}, {value: 'horse', text: 'Horse', icon: 'fas-horse'}, {value: 'cat', text: 'Cat', icon: 'fas-cat'}]"
  @change="onChange"
/>
```

`showCleanOption: true` 在候选里提供清空选项，`prefixIconFor: 'clear'` 显示清除图标；候选含 `otter` 图标配置。

### i18n:ti-droplist-example-with-tip（`with_tip`）

**JSON 配置**

```json
{
  "value": "otter",
  "placeholder": "Choose one Animal",
  "prefixIconFor": "clear",
  "options": [
    {
      "value": "hippo",
      "text": "Hippo",
      "icon": "fas-hippo",
      "tip": "Hipo like water"
    },
    {
      "value": "cow",
      "text": "Cow",
      "icon": "fas-cow",
      "tip": "Cow is a domestic animal"
    },
    {
      "value": "spider",
      "text": "Spider",
      "icon": "fas-spider",
      "tip": "Spider has eight legs"
    },
    {
      "value": "frog",
      "text": "Frog",
      "icon": "fas-frog",
      "tip": "Frog can jump high"
    },
    {
      "value": "bugs",
      "text": "Bugs",
      "icon": "fas-bugs",
      "tip": "Bugs are small insects"
    },
    {
      "value": "otter",
      "text": "Otter",
      "icon": "fas-otter",
      "tip": "Otters live in water"
    },
    {
      "value": "feather",
      "text": "Feather",
      "icon": "fas-feather",
      "tip": "Feathers are soft"
    },
    {
      "value": "fish",
      "text": "Fish",
      "icon": "fas-fish",
      "tip": "Fish live in water"
    },
    {
      "value": "dragon",
      "text": "Dragon",
      "icon": "fas-dragon",
      "tip": "Dragons are mythical creatures"
    },
    {
      "value": "locust",
      "text": "Locust",
      "icon": "fas-locust",
      "tip": "Locusts can destroy crops"
    },
    {
      "value": "dove",
      "text": "Dove",
      "icon": "fas-dove",
      "tip": "Dove symbolizes peace"
    },
    {
      "value": "crow",
      "text": "Crow",
      "icon": "fas-crow",
      "tip": "Crow is a bird"
    },
    {
      "value": "dog",
      "text": "Dog",
      "icon": "fas-dog",
      "tip": "Dog is a loyal animal"
    },
    {
      "value": "worm",
      "text": "Worm",
      "icon": "fas-worm",
      "tip": "Worms live in soil"
    },
    {
      "value": "shrimp",
      "text": "Shrimp",
      "icon": "fas-shrimp",
      "tip": "Shrimps live in water"
    },
    {
      "value": "mosquito",
      "text": "Mosquito",
      "icon": "fas-mosquito",
      "tip": "Mosquitoes can bite"
    },
    {
      "value": "horse",
      "text": "Horse",
      "icon": "fas-horse",
      "tip": "Horses are fast runners"
    },
    {
      "value": "cat",
      "text": "Cat",
      "icon": "fas-cat",
      "tip": "Cats are independent animals"
    }
  ]
}
```

**Vue 标签**

```xml
<TiDroplist
  value="otter"
  placeholder="Choose one Animal"
  prefix-icon-for="clear"
  :options="[{value: 'hippo', text: 'Hippo', icon: 'fas-hippo', tip: 'Hipo like water'}, {value: 'cow', text: 'Cow', icon: 'fas-cow', tip: 'Cow is a domestic animal'}, {value: 'spider', text: 'Spider', icon: 'fas-spider', tip: 'Spider has eight legs'}, {value: 'frog', text: 'Frog', icon: 'fas-frog', tip: 'Frog can jump high'}, {value: 'bugs', text: 'Bugs', icon: 'fas-bugs', tip: 'Bugs are small insects'}, {value: 'otter', text: 'Otter', icon: 'fas-otter', tip: 'Otters live in water'}, {value: 'feather', text: 'Feather', icon: 'fas-feather', tip: 'Feathers are soft'}, {value: 'fish', text: 'Fish', icon: 'fas-fish', tip: 'Fish live in water'}, {value: 'dragon', text: 'Dragon', icon: 'fas-dragon', tip: 'Dragons are mythical creatures'}, {value: 'locust', text: 'Locust', icon: 'fas-locust', tip: 'Locusts can destroy crops'}, {value: 'dove', text: 'Dove', icon: 'fas-dove', tip: 'Dove symbolizes peace'}, {value: 'crow', text: 'Crow', icon: 'fas-crow', tip: 'Crow is a bird'}, {value: 'dog', text: 'Dog', icon: 'fas-dog', tip: 'Dog is a loyal animal'}, {value: 'worm', text: 'Worm', icon: 'fas-worm', tip: 'Worms live in soil'}, {value: 'shrimp', text: 'Shrimp', icon: 'fas-shrimp', tip: 'Shrimps live in water'}, {value: 'mosquito', text: 'Mosquito', icon: 'fas-mosquito', tip: 'Mosquitoes can bite'}, {value: 'horse', text: 'Horse', icon: 'fas-horse', tip: 'Horses are fast runners'}, {value: 'cat', text: 'Cat', icon: 'fas-cat', tip: 'Cats are independent animals'}]"
  @change="onChange"
/>
```

每个选项带 `tip` 说明字段（如 `'Hipo like water'`），在候选浮层中配合 `tipFormat` 显示。

## 总结

只想要「点开候选选一个值、不能乱敲文本」的轻量下拉选 `TiDroplist`；要允许用户手输新文本或走自定义值管道再选 `TiInput` 并设 `canInput`。使用 `TiDroplist` 时牢记：可靠事件只有 `change`、不转发插槽、最小示例初值要在候选内（候选外初值只会裸串回退显示）、不要依赖 `$attrs` 覆盖 Omit 字段的后门。

## 延伸阅读

- **源码入口**
  - `src/lib/input/droplist/ti-droplist-index.ts` —— 注册表信息与示例配置。
  - `src/lib/input/droplist/ti-droplist-types.ts` —— `DroplistProps`、`DroplistEmitter`。
  - `src/lib/input/droplist/TiDroplist.vue` —— 视图，内部复用 box3。
- **相关文档**
  - 可输入下拉与值管道底座：[ti-input](ti-input.md)。
  - 字典加载与候选选项过滤：[use-dict](../../40.features/options/use-dict.md)、[use-options-filter](../../40.features/options/use-options-filter.md)、[options-cascade](../../40.features/options/options-cascade.md)。
  - 字典模型总纲：[06-dict-model.md](../../10.concepts/06-dict-model.md)。
  - 共享 Props：[02-common-props.md](../../10.concepts/02-common-props.md)。
