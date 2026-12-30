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

**内层透传机制**（下文标注「同 `TiInput`」的条目均适用）：`DroplistProps = CommonProps & Omit<InputBoxProps, 'canInput' | 'trimed' | 'mustInOptions'>`（`ti-droplist-types.ts:6-7`），TS 类型层 Omit 仅排除 `canInput`、`trimed`、`mustInOptions` 三个键；其余 Props 经 `<TiInput v-bind="props" ...>`（`TiDroplist.vue:42`）整体透传给内层 `TiInput`，契约与 [ti-input](ti-input.md) 同名 Prop 一致。但内层在 `v-bind` 之后固定绑定 `:canInput="false"`、`:trimed="false"`、`:mustInOptions="true"`（`TiDroplist.vue:43-45`），这三项经 props 传入会被固定值覆盖（绕过 TS 经 `$attrs` 强传的后门风险见「行为」）；事件只经 `@change="onInputChange"` 向外转发 `change`（`TiDroplist.vue:34-37,46`），其余内层事件不向外转发（见「事件」）。本组件 `withDefaults` 覆盖的默认值在对应条目单独标明；下文各条只写类型、默认值与职责/差异，不再逐条重复 Omit 与 `v-bind` 声明。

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
- **`dictVars`（`Vars`，默认 `undefined`）**：传给命名字典的变量（如 `#Name(=field)` 参数代入），同 `TiInput`。
- **`fixedOptions`（`Vars[] | (() => Vars[])`，默认 `undefined`）**：固定附加在候选列表中的选项（不受普通过滤排除），同 `TiInput`。
- **`getDisplayText`（`string`，默认 `undefined`）**：自定义显示文本字段表达式（非空优先，按 `|` 拆分取首个非 nil 值），同 `TiInput`。
- **`optionFilter`（`Record<string, any> | Record<string, any>[] | BoxOptionFilterMaker | "lookup"`，默认 `undefined`）**：选项过滤条件（打开或输入时筛选候选），同 `TiInput`。
- **`optionFilterVars`（`Vars`，默认 `undefined`）**：选项过滤器的额外变量上下文，同 `TiInput`。
- **`optionKeepRaw`（`boolean`，默认 `undefined`）**：为 `true` 时内部 std-item 保留原始行引用，同 `TiInput`。
- **`tipList`（`Omit<ListProps, "data">`，默认 `undefined`）**：候选浮层列表配置（不含 `data`），同 `TiInput`。
- **`useRawValue`（`boolean`，默认 `undefined`）**：为 `true` 时显示文本取原始 `value`（等价 `getDisplayText: 'value'`），同 `TiInput`。
- **`valueType`（`BoxValueType`，默认 `undefined`）**：选中后内层 `change` 载荷形态（`'val' | 'std-item' | 'raw-item'`，内层底座默认 `'val'`），本组件未固定，同 `TiInput`。

### 行为

- **canInput / trimed / mustInOptions（TS 类型 Omit + 模板固定）**：`DroplistProps = CommonProps & Omit<InputBoxProps, 'canInput' | 'trimed' | 'mustInOptions'>`（`ti-droplist-types.ts:7`）：在 TS 代码或 schema 类型检查中直接给 `DroplistProps` 传这三个字段会报 TS 超额属性错误。模板 `<TiInput>` 显式固定 `:canInput="false"`（`TiDroplist.vue:43`）、`:trimed="false"`（`:44`）、`:mustInOptions="true"`（`:45`），原生 `<input>` 因此 `readOnly`。
- **运行时 $attrs 后门（legacy 边界，业务勿依赖）**：`TiDroplist` 根节点 `inheritAttrs: true` 且未显式 `v-bind="$attrs"` 过滤：如果从 JS / 无类型 schema 绕过 TS 强传 `{canInput: true, mustInOptions: false, trimed: true}`，这三项不在 runtime props 声明里而落入 `$attrs`，fallthrough 合并时**后覆盖** `<TiInput v-bind="props">` 的内联属性。实测内层 vnode props 变为 `{canInput: true, mustInOptions: false, trimed: true}`，原生输入框 `readOnly` 变 `false`，输入 `'bird'` 提交发出 `change('bird')` 而不再清 `null`。这是 legacy `$attrs` 合并副作用，不是公开支持契约，业务代码与文档示例都不应依赖它（`trimed` 在 `useValuePipe` 中本也不作开关接线）。
- **mustInOptions 与候选外初值的真实行为**：以模板固定 `:mustInOptions="true"` 与底座 `use-ti-input-box3-api.ts` 的 `tryNotifyChange` 为准：用户在候选里提交不存在值时会把提交值清为 `null` 发出（但由于 `canInput: false` 正常用户不会手输）。**关键区分：初值或外部受控 `value` 不在候选中并不走这条清空逻辑**——实测 `value: 'otter'` 配 `cat`/`dog` 候选时，内部 `_current_item` 为 `undefined`，`try-update-by-props` 只重载当前项不发 `change`，输入框显示层回退显示裸串 **`"otter"`** 且初始 0 次 `change`。主下拉功能不受影响，后续打开下拉选 `'dog'` 正常发 1 次 `change('dog')` 并显示 `'Dog'`。
- **`readonly`（`boolean | Match`，默认 无（假值））**：透传给内层 `TiInput`：只读时无法打开候选、提交守卫拦截，不发 `change`。
- **autoI18n / autoSelect / suffixIconFor / autoPrefixIcon**：`withDefaults` 明确设置的 4 项默认值：`autoI18n: true`、`autoSelect: false`、`suffixIconFor: 'load-options'`（右侧默认显示展开候选图标）、`autoPrefixIcon: true`（注意 box3 内部不读 `autoPrefixIcon` 开关本身，前缀图标显示仍看 `prefixIcon`/`prefixIconFor` 与当前项 `icon`）。此外 `tipShowTime` 默认 `'focus'`、`tipUseHint` 默认 `false`、`lookup` 默认 `() => ['=text', '=value']`。
- **`autoFocus`（`boolean`，默认 `undefined`）**：挂载后自动聚焦，同 `TiInput`。
- **`autoI18n`（`boolean`，默认 `true`）**：字典标准项文本按 `i18n:` 规则自动翻译（本组件 `withDefaults` 默认 `true`），同 `TiInput`。
- **`autoSelect`（`boolean`，默认 `false`）**：提交/交互时自动选中（本组件 `withDefaults` 默认 `false`），同 `TiInput`。
- **`clearOptionItemText`（`string`，默认 `undefined`）**：继承声明字段，底座 box3 未直接读取，不保证单独生效（同 `TiInput`）。
- **`forceShowSizeWhen`（`ForceShowBoxSizeWhen`，默认 `undefined`）**：强制显示尺寸标记的条件档位（底座默认 `'oversize'`），同 `TiInput`。
- **`fullsizeTipType`（`LogicType`，默认 `undefined`）**：达到 `maxSize` 满尺寸时的提示类型（底座默认 `'star'`），同 `TiInput`。
- **`keepEmptyValue`（`boolean`，默认 `undefined`）**：透传给内层，但底座主提交链未读取该字段，不改变空串处理（同 `TiInput`）。
- **`maxSize`（`number`，默认 `undefined`）**：触发尺寸标记的最大尺寸阈值，同 `TiInput`。
- **`openLink`（`string | Convertor<AnyOptionItem, string>`，默认 `undefined`）**：「打开」链接模板或生成函数（点击打开对应链接），同 `TiInput`。
- **`oversizeTipType`（`LogicType`，默认 `undefined`）**：超出 `maxSize` 时的提示类型（底座默认 `'danger'`），同 `TiInput`。
- **`safesizeTipType`（`LogicType`，默认 `undefined`）**：安全尺寸范围内的提示类型（底座默认 `'tip'`），同 `TiInput`。
- **`showCleanOption`（`boolean`，默认 `undefined`）**：是否在候选列表中显示「清空」选项（底座默认 `false`），同 `TiInput`。
- **`showDebugInfo`（`boolean`，默认 `undefined`）**：调试信息开关（内层模板显式读取并绑定），同 `TiInput`。
- **`showSizeAt`（`ShowBoxSizeAt`，默认 `undefined`）**：尺寸标记显示位置（底座默认 `'top-right'`），同 `TiInput`。
- **`showSizeWhen`（`ShowBoxSizeWhen`，默认 `undefined`）**：尺寸标记显示时机（底座默认 `'auto'`），同 `TiInput`。
- **`tipShowDelay`（`number`，默认 `undefined`）**：候选提示面板显示延迟毫秒数（内层底座默认 `0`），同 `TiInput`。
- **`tipShowTime`（`BoxOptionsShowTime`，默认 `focus`）**：候选面板何时显示（本组件 `withDefaults` 默认 `'focus'`），同 `TiInput`。

### 外观

- **`placeholder` / `tipListMinWidth` / `tipFormat`（`string`，默认 无（`tipFormat` 按展示需求设置））**：空值占位提示、候选浮层最小宽度与候选行文本/提示格式模板（如 `tipFormat: 'T'`）。
- **`showDebugInfo` / `prefixIconFor`（`boolean` / `string`，默认 无）**：调试信息开关与自定义前缀图标用途（如 `'clear'` 清除图标——但注意点击内层图标发出的 `click:prefix-icon` 事件本组件**不向外转发**，清除值本身的 `change` 由底座正常发出）。
- **`align`（`CssAlignment`，默认 `undefined`）**：输入框内容对齐方式，同 `TiInput`。
- **`boxFontSize`（`AspectSize`，默认 `undefined`）**：输入框字号档位，同 `TiInput`。
- **`boxPadding`（`AspectSize`，默认 `undefined`）**：输入框内边距档位，同 `TiInput`。
- **`boxRadius`（`AspectSize | "none"`，默认 `undefined`）**：外框圆角大小，同 `TiInput`。
- **`clearOptionItemIcon`（`IconInput | null`，默认 `undefined`）**：继承声明字段，底座 box3 未直接读取，不保证单独生效（同 `TiInput`）。
- **`clearOptionItemStyle`（`Vars`，默认 `undefined`）**：继承声明字段，底座 box3 未直接读取，不保证单独生效（同 `TiInput`）。
- **`flexAuto`（`boolean`，默认 `undefined`）**：是否让输入区域在 flex 容器中自动伸缩占据剩余宽度（底座默认 `true`），同 `TiInput`。
- **`hideBorder`（`boolean`，默认 `undefined`）**：是否隐藏输入框边框，同 `TiInput`。
- **`inputStyle`（`Vars`，默认 `undefined`）**：自定义输入框样式变量，同 `TiInput`。
- **`mainBodyStyle`（`Vars`，默认 `undefined`）**：主区域（`.main-body`）自定义样式对象，同 `TiInput`。
- **`partMainStyle`（`Vars`，默认 `undefined`）**：主部件（`.part-main`）自定义样式对象，同 `TiInput`。
- **`placeholder`（`string`，默认 `undefined`）**：空值占位提示（底座经 `api.Placeholder` 绑定到原生输入框），同 `TiInput`。
- **`prefixHoverIcon`（`IconInput | null`，默认 `undefined`）**：悬停时显示的前缀图标，同 `TiInput`。
- **`suffixHoverIcon`（`IconInput | null`，默认 `undefined`）**：悬停时显示的后缀图标，同 `TiInput`。
- **`suffixIcon`（`IconInput | null`，默认 `undefined`）**：自定义后缀图标，同 `TiInput`。
- **`suffixIconFor`（`BoxIconFor<any>`，默认 `load-options`）**：后缀图标用途（本组件 `withDefaults` 默认 `'load-options'`，显示展开候选图标），同 `TiInput`。
- **`tipItemTagStyles`（`{ text?: Vars | undefined; tip?: Vars | undefined; value?: Vars | undefined; }`，默认 `undefined`）**：候选行 `text`/`tip`/`value` 各部分的标签样式映射，同 `TiInput`。
- **`tipListMinWidth`（`string`，默认 `undefined`）**：候选浮层最小宽度（与输入框宽度取较大者），同 `TiInput`。
- **`tipListWidth`（`string`，默认 `undefined`）**：候选浮层宽度（未设时取输入框宽度），同 `TiInput`。
- **`type`（`LogicType`，默认 `undefined`）**：逻辑颜色类型（`LogicType`，影响配色档位），同 `TiInput`。
- **`width`（`string`，默认 `undefined`）**：外层宽度 CSS 值，同 `TiInput`。
- **`autoPrefixIcon`（`boolean`，默认 `true`）**：前缀图标自动开关（本组件 `withDefaults` 默认 `true`）；box3 不单独读取该开关，前缀图标显示仍看 `prefixIcon`/`prefixIconFor` 与当前项 `icon`。
- **`prefixIcon`（`IconInput | null`，默认 `undefined`）**：自定义前缀图标（当前项有 `icon` 时优先显示当前项图标），同 `TiInput`。

### 回调

- **`onValueChange`（`(newVal: any) => void`，默认 无）**：值提交回调（透传给内层，见上方「内层透传机制」）。在底座 `tryNotifyChange` 中**先于** `emit('change')` 执行；实测点选 `'dog'` 触发序列精确为 `onValueChange('dog')` → `change('dog')`，载荷为标量 `'dog'`。

### 嵌套

本组件未提供插槽：虽然内部是 `<TiInput>`，但 `<TiDroplist>` 既不声明也不转发插槽，实测外部传 `#head` / `#tail` 渲染 0 个节点。下拉内容完全由 `options` 和前后缀属性决定。

### 事件

- **`change`**（载荷 `any`）：唯一由包装层模板接线转发的事件（`<TiInput ... @change="onInputChange" />`）。选中候选值与 `props.value` 不等时发出（默认载荷为选中项的 `value` 值）。
- **声明但未转发 / 未实现的其他事件**：`DroplistEmitter` 类型和 `defineEmits<DroplistEmitter>()`（`TiDroplist.vue:9`）虽然声明了 `focus`、`blur`、`click`、`click:prefix-icon`、`click:suffix-icon`，但视图模板只接了 `@change`。由于这些事件名已被包装组件 `defineEmits` 声明，外部监听器**不会**经 `$attrs` 自动透传到内层 `TiInput`——实测点前缀图标（即使 `prefixIconFor: 'click'`）、点主体、focus/blur 后额外事件全为 **0**。而 `focus`/`blur`/`click` 在底座 box3 本身也无 emit。因此 `change` 是唯一可靠的公开事件。

## 更多例子

下面覆盖该组件几种典型配置模式；文档中候选只保留精简示意（内联 `options` 保留源例前 2 项），完整数据与更多组合见对应源码 `example/` 文件。

三个示例对应注册表 `TiDroplistInfo.exampleProps` 的 `simple` / `with_icon` / `with_tip`（注意后两个 `name` 为下划线命名）；源例初值均为 `'otter'`，不在保留的前 2 项候选内，精简后三处 `value` 均按规则收敛为第 1 项候选值 `'hippo'`。

### i18n:simple（`simple`）

**JSON 配置**

```json
{
  "value": "hippo",
  "placeholder": "Choose one Animal",
  "options": [
    {
      "value": "hippo",
      "text": "Hippo"
    },
    {
      "value": "cow",
      "text": "Cow"
    }
  ]
}
```

**Vue 标签**

```xml
<TiDroplist
  value="hippo"
  placeholder="Choose one Animal"
  :options="[{value: 'hippo', text: 'Hippo'}, {value: 'cow', text: 'Cow'}]"
/>
```

> 文档为精简示意（候选保留源例前 2 项）；完整候选与源配置见源码 `src/lib/input/droplist/example/ex-droplist-simple.ts`（exampleProps key：`simple`）。

### i18n:ti-droplist-example-with-icon（`with_icon`）

**JSON 配置**

```json
{
  "value": "hippo",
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
    }
  ]
}
```

**Vue 标签**

```xml
<TiDroplist
  value="hippo"
  placeholder="Choose one Animal"
  prefix-icon-for="clear"
  :show-clean-option="true"
  :options="[{value: 'hippo', text: 'Hippo', icon: 'fas-hippo'}, {value: 'cow', text: 'Cow', icon: 'fas-cow'}]"
/>
```

`showCleanOption: true` 在候选里提供清空选项，`prefixIconFor: 'clear'` 显示清除图标；保留的前 2 项候选均保留源例 `icon` 字段。

> 文档为精简示意（候选保留源例前 2 项）；完整候选与源配置见源码 `src/lib/input/droplist/example/ex-droplist-with-icon.ts`（exampleProps key：`with_icon`）。

### i18n:ti-droplist-example-with-tip（`with_tip`）

**JSON 配置**

```json
{
  "value": "hippo",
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
    }
  ]
}
```

**Vue 标签**

```xml
<TiDroplist
  value="hippo"
  placeholder="Choose one Animal"
  prefix-icon-for="clear"
  :options="[{value: 'hippo', text: 'Hippo', icon: 'fas-hippo', tip: 'Hipo like water'}, {value: 'cow', text: 'Cow', icon: 'fas-cow', tip: 'Cow is a domestic animal'}]"
/>
```

每个选项带 `icon` 与 `tip` 说明字段（如 `'Hipo like water'`，保留源例文案原文），在候选浮层中配合 `tipFormat` 显示。

> 文档为精简示意（候选保留源例前 2 项）；完整候选与源配置见源码 `src/lib/input/droplist/example/ex-droplist-with-tip.ts`（exampleProps key：`with_tip`）。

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
