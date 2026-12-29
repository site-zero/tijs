---
title: TiInput 输入框
keywords: [输入框, input, TiInput, box3, 字典, 可输入下拉, 选项过滤, optionFilter, optionKeepRaw, 级联, 联动, 动态选项]
status: done
---

# TiInput 输入框

## 介绍

Vue 原生输入框只能输入自由文本；当你需要边输入边匹配字典候选、显示前后缀图标、或者按标准项 / 原始记录返回选中值时，用 `TiInput`（内部视图 `TiInputBox3`）。
**核心契约一句话：组件默认值为 `value: ''`，提交时先走 `useValuePipe` 值管道，有候选时按 `mustInOptions` 校验命中；可靠事件只有 `change` 和前后缀图标点击。**
- 组件 `race` 为 `INPUT`，源码目录为 `src/lib/input/box3/`。
- **只读契约**：`readonly` 开启时原生 `<input>` 为 `readOnly`，清除图标与下拉打开被拦截，且组件提交收口 `tryNotifyChange` 直接拦截改值（含程序化 `change` / `Enter` / `Tab` 派发）；外部受控 `value` 更新仍会刷新显示。
- **共享字典边界**：字典主机制（命名字典注册、`useDict` 与 `useOptions` 分工）见 [字典模型](../../10.concepts/06-dict-model.md)，本篇只写 `TiInput` 的消费差异。

## 例子

先给一份最小可用配置，同时给出 schema / `comConf` 的 JSON 形态与 Vue 模板形态（两者配置项等价，Vue 片段附 `@change` 监听入口）：

### JSON 配置

```json
{
  "value": "CN",
  "options": [
    {
      "value": "CN",
      "text": "China"
    },
    {
      "value": "US",
      "text": "USA"
    }
  ],
  "mustInOptions": true,
  "placeholder": "Choose country"
}
```

初值 `"CN"` 在候选内，输入框初始显示 `"China"`；用户选择另一项或在候选内提交后通过 `change` 发出 `value`（默认 `valueType: 'val'`）。

### Vue 标签调用

```xml
<TiInput
  value="CN"
  :options="[{value: 'CN', text: 'China'}, {value: 'US', text: 'USA'}]"
  :must-in-options="true"
  placeholder="Choose country"
  @change="onChange"
/>
```

（Vue 标签片段的 props 绑定与上面的 JSON `comConf` 一一对应；`@change` 为可选事件监听示例。）

## 控件参数

> 机械共享 Props（尺寸、颜色、样式、提示、禁用等横切字段）不在此逐一复制，见 [共享 Props](../../10.concepts/02-common-props.md)。`readonly` 因涉及本组只读契约在本篇「行为」单列。

### 数据

- **`value`（`any`，默认 `""`（空串））**：`withDefaults` 源码默认是空串 `''`（`TiInputBox3.vue:31`），不是 `undefined`；本字段是源码默认值，示例中的 `"CN"` 属于 JSON 初态覆盖。`value` 未命中候选时输入框显示层回退裸串、不自动纠正。
- **`valueType`（`string`（`'val' | 'std-item' | 'raw-item'`），默认 `"val"`）**：选中候选后 `change` 载荷形态：`'val'` 只发原始值（如 `'cat'`）；`'std-item'` 发标准项对象 `{icon, text, tip, value}`（`tip` 可为 `undefined`）；`'raw-item'` 发原始行完整对象（需 `optionKeepRaw: true` 保留自定义字段）。直接手输提交时按管道与 `useBoxValue` 规则处理。
- **`keepEmptyValue`（`boolean`，默认 无（声明未消费））**：仅在类型 `ti-input-box3-types.ts:83` 声明，box3 运行时未读取：清空输入提交空串时发 `''` 而不是 `null`（`unifyValue` 只把 `null`/`undefined` 归一为 `null`），传 `keepEmptyValue: true/false` 结果相同。
- **`options`（`DictInput`（`string | DictName | Vars[]`），默认 无）**：候选项数组或命名字典字符串；`DictInput` 的 TS 类型不含 `DictSetup` 对象字面量，动态字典请先注册再传名。box3 经 `useDict` 读数据，行字段用 `getValue` / `getText` / `getIcon` / `getTip`（不是 `getOption*`），见 [字典模型](../../10.concepts/06-dict-model.md) 与 [use-dict](../../40.features/options/use-dict.md)。
- **`dictVars`（`Vars`，默认 无）**：传给命名字典的变量，用于 `#Name(=field)` 等参数代入；规则见 [use-dict](../../40.features/options/use-dict.md)。
- **`getValue` / `getText` / `getIcon` / `getTip`（`string | ((item, index) => any)`，默认 标准字段回退）**：从原始行取 `value` / `text` / `icon` / `tip` 的字段名或函数；未配置时回退到标准同名字段。
- **`optionFilter`（`Vars`，默认 无）**：选项过滤条件对象，打开或输入候选时按过滤链筛选候选。
- **`optionFilterVars`（`Vars`，默认 无）**：选项过滤器的额外变量上下文。
- **`fixedOptions`（`Vars[]`，默认 无）**：固定附加在候选列表中的选项（不受普通过滤排除），详见 [use-options-filter](../../40.features/options/use-options-filter.md)。
- **`showCleanOption`（`boolean`，默认 `false`）**：是否在候选列表中显示「清空」选项，见 [use-options-filter](../../40.features/options/use-options-filter.md)。
- **`optionKeepRaw`（`boolean`，默认 `false`）**：为 `true` 时内部 std-item 保留原始行引用（`raw-item` 值类型与自定义描述依赖它）。
- **`lookup`（`string | string[]`，默认 默认按文本/值匹配）**：输入过滤与回车匹配候选时的查找字段表达式，如 `['=text', '=value']`、`['^~value']`；与 [选项过滤](../../40.features/options/use-options-filter.md) 配合。
- **`valueCase`（`string`，默认 无）**：大小写转换模式（如 `'upperAll'`）；配置后默认管道注入 `$CASE` 处理器。
- **`trimed`（`boolean`，默认 `true`）**：`withDefaults` 默认 `true`，但 `useValuePipe` 未把 `trimed` 作开关接线：默认 `$TRIM` 始终执行（传 `trimed: false` 提交仍会 trim）。
- **`valuePiping`（`string | string[]`，默认 `['$TRIM', '$CASE']`（管道串））**：值处理管道表达式；`$CASE` 仅在设置 `valueCase` 时注入处理器，见 [use-value-pipe](../../40.features/value/use-value-pipe.md)。
- **`pipeContext` / `pipeProcessers`（`Vars` / `Record<string, ValueProcesser>`，默认 无）**：传给管道处理器的上下文变量与自定义处理器映射；自定义 `pipeProcessers` 可覆盖同名内置处理器。
- **值管道**：`valueCase`、`trimed`、`valuePiping`、`pipeContext`、`pipeProcessers` 来自 `ValuePipeProps`，字段含义见 [use-value-pipe](../../40.features/value/use-value-pipe.md)（`trimed` 在该 hook 中未作开关接线，默认 `$TRIM` 始终执行）。
- **查询提示**：`renderHint`、`hintVars` 来自 `BoxHintCookingProps`，配合 `tipUseHint` 编译远程查询提示，规则见 [字典模型](../../10.concepts/06-dict-model.md)。
- **`tipUseHint`（`boolean`，默认 `false`）**：是否把输入框当前提示值用于远程候选查询：为 `false` 时加载走 `dict.getData(false)` 不调用 `query`；为 `true` 且 hint 非空时调用 `queryData`。
- **`renderHint` / `hintVars`（`string` / `Vars`，默认 无）**：`BoxHintCookingProps` 的提示模板与变量：模板按 `${hint}` 与 `hintVars` 编译实际查询提示（`hint` 键覆盖同名 `hintVars`）；非空结果传给 `dict.query`。
- **`forceCookHint`（`boolean`，默认 无（假值））**：为 `true` 时允许空 hint 也进入 `queryData` 分支；但 `dict-impl.ts` 的 `queryData` 对空参数回退 `getData(false)` 不调用 `query`——需配合 `renderHint` 烹饪出非空串才会触发 `query`。
- **`getDisplayText` / `useRawValue`（`string` / `boolean`，默认 `'text|value'` / `false`）**：`getDisplayText` 非空优先；`useRawValue` 等价于 `'value'`。显示文本按 `|` 拆分字段取第一个非 nil 值（空串非 nil，会截断后续回退），全空返回 `''`。有 `LastHint` 时优先显示 `LastHint`；选项弹层展开中且 `useTextWhenFocus` 为假时显示 `std.value`，否则显示选中项显示文本，详见 [use-display-text](../../40.features/value/use-display-text.md)。
- **`tipFormat`（`BoxDropItemFormat`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`_fea/use-box-drop-list.ts:79`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`tipList`（`Omit<ListProps, "data">`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`_fea/use-box-drop-list.ts:35`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。

相关 TypeScript 参考片段（可直接编译）：

```ts
import { Dicts } from '@site0/tijs';

// 命名字典前置注册示例（业务侧执行一次即可）：
Dicts.createDict(
  Dicts.makeDictOptions({
    data: [
      { value: 'CN', text: 'China' },
      { value: 'US', text: 'USA' },
    ],
    value: 'value',
    text: 'text',
  }),
  'Countries',
);
```

### 行为

- **`readonly`（`boolean | Match`（`ReadonlyProps`），默认 无（假值））**：只读匹配条件。开启后输入框只读、下拉与清除图标不执行，且 `tryNotifyChange` 首行拦截一切值提交（不 emit `change`）；不影响外部 `props.value` 更新显示。开启 `"open"` 链接与 `"copy"` 复制图标不在值修改范围内仍可使用。
- **`canInput`（`boolean`，默认 `true`）**：为 `false` 时原生输入框 `readOnly`（不能手输），但仍可通过候选下拉选择；与 `readonly` 区分。
- **`mustInOptions`（`boolean`，默认 组件层 `undefined`（未统一默认））**：有候选数据时提交值若未命中选项：为 `true` 把提交值改为 `null` 发出；为 `false` 原样发出手输串。注意它只约束**提交**路径：初值或受控 `props.value` 不在候选内时，内部 `_current_item` 为 `undefined`，输入框回退显示裸串且**不会**发 `change` 纠正。组件默认与注册表各 `exampleProps` 自行覆盖的初值请分开看。
- **`autoSelect` / `autoFocus`（`boolean`，默认 组件层 `undefined`（未统一默认））**：`autoSelect` 控制提交/交互时的自动选中行为，`autoFocus` 控制挂载自动聚焦；`TiInputBox3.vue` 未给二者设 `withDefaults` 默认，注册表示例里显式写了 `true` 的是示例配置而非组件默认。
- **trimed 与值管道行为**：输入 `'  xyz  '` 提交实际发出 `'xyz'`（`trimed: false` 也一样），由 `src/lib/_features/use-value-pipe.ts` 的管道执行链决定。
- **`autoPrefixIcon`（`boolean`，默认 box3 未读取）**：在 `src/lib/input/box3/_fea/types-box-prefix-suffix.ts:31` 声明，但 box3 视图与 `use-box-icon.ts` 均不读取该开关：单独传 `autoPrefixIcon: true` 不会出现前缀图标。前缀图标是否显示及内容由 `prefixIcon` / `prefixIconFor` 与当前项 `icon` 决定（`prefixIcon` 非空且当前项有 `icon` 时优先显示当前项 `icon`）。
- **`tipShowTime` / `tipShowDelay`（`string` / `number`，默认 `"focus"` / `0`）**：提示（候选）面板何时显示与延迟毫秒数。JSDoc 注释写 500ms 是过时注释，实际 `withDefaults` 默认 `tipShowDelay: 0`（`TiInputBox3.vue:34`）。
- **`autoI18n`（`boolean`，默认 `true`）**：开启后字典标准项文本支持按 `i18n:` 规则自动翻译，见 [共享 Props](../../10.concepts/02-common-props.md) 与国际化说明。
- **`clearOptionItemText`（`string`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.clearOptionItemText`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。
- **`forceShowSizeWhen`（`ForceShowBoxSizeWhen`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.forceShowSizeWhen`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。
- **`fullsizeTipType`（`LogicType`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.fullsizeTipType`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。
- **`maxSize`（`number`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`_fea/use-show-box-size.ts:36`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`openLink`（`string | Convertor<AnyOptionItem, string>`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`_fea/use-box-prefix-suffix.ts:28`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`oversizeTipType`（`LogicType`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.oversizeTipType`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。
- **`safesizeTipType`（`LogicType`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.safesizeTipType`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。
- **`showDebugInfo`（`boolean`，默认 未设默认（`undefined`））**：在本组件 SFC 模板中显式读取 `props.showDebugInfo`（`src/lib/input/box3/TiInputBox3.vue`）绑定到内部子组件或根节点，参与渲染/行为。
- **`showSizeAt`（`ShowBoxSizeAt`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`_fea/use-show-box-size.ts:32`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`showSizeWhen`（`ShowBoxSizeWhen`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`_fea/use-show-box-size.ts:33`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`tipShowDelay`（`number`，默认 `0`）**：源码运行链读取该字段（消费点证据：`use-ti-input-box3-api.ts:82`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`tipShowTime`（`BoxOptionsShowTime`，默认 `focus`）**：源码运行链读取该字段（消费点证据：`support/on-click-top.ts:5`、`support/try-focus.ts:11`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`useTextWhenFocus`（`boolean`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`use-ti-input-box3-api.ts:138`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。

### 外观

- **`boxFontSize` / `boxPadding` / `boxRadius`（`string`（AspectSize），默认 组件层未设（走样式表默认））**：输入框字号、内边距、圆角的外观档位；`withDefaults` 中这几项保持注释未写死默认。
- **`flexAuto`（`boolean`，默认 `true`）**：是否让输入区域在 flex 容器中自动伸缩占据剩余宽度。
- **`width`（`string`，默认 无）**：外层宽度 CSS 值（落在外层样式）。前后缀图标的间距、显隐与提示宽度 `tipListMinWidth` 等通用外观见共享文档。
- **`align`（`CssAlignment`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`_fea/use-box-aspect.ts:166`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`boxFontSize`（`AspectSize`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`_fea/use-box-aspect.ts:157`、`_fea/use-box-drop-list.ts:26`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`boxPadding`（`AspectSize`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`_fea/use-box-aspect.ts:160`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`boxRadius`（`AspectSize | "none"`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`_fea/use-box-aspect.ts:163`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`clearOptionItemIcon`（`IconInput | null`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.clearOptionItemIcon`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。
- **`clearOptionItemStyle`（`Vars`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.clearOptionItemStyle`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。
- **`hideBorder`（`boolean`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`_fea/use-box-aspect.ts:82`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`inputStyle`（`Vars`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`_fea/use-box-aspect.ts:90`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`mainBodyStyle`（`Vars`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`_fea/use-box-aspect.ts:81`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`partMainStyle`（`Vars`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`_fea/use-box-aspect.ts:65`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`placeholder`（`string`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.placeholder`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。
- **`prefixHoverIcon`（`IconInput | null`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`_fea/use-box-prefix-suffix.ts:71`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`suffixHoverIcon`（`IconInput | null`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`_fea/use-box-prefix-suffix.ts:86`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`suffixIcon`（`IconInput | null`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`_fea/use-box-prefix-suffix.ts:85`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`tipItemTagStyles`（`{ text?: Vars | undefined; tip?: Vars | undefined; value?: Vars | undefined; }`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`_fea/use-box-drop-list.ts:62`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`tipListWidth`（`string`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`_fea/use-box-aspect.ts:131`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`type`（`LogicType`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`_fea/use-box-aspect.ts:170`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`prefixIcon`（`IconInput | null`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`_fea/use-box-prefix-suffix.ts:70`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`tipListMinWidth`（`string`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`_fea/use-box-aspect.ts:126`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。

### 回调

- **`onValueChange`（`(newVal: any) => void`，默认 无）**：值提交且 `newVal` 与 `props.value` 深比较不相等（`!_.isEqual`）时，**先于** `emit('change', newVal)` 调用；只读或未变化时不调用。
- **`iconFor` / `prefixIconFor` / `suffixIconFor`（`Function` / `string`，默认 `suffixIconFor` 视场景而定）**：前后缀图标配置。注意：自定义 `iconFor` 函数在只读态仍会被 `use-box-icon.ts` 调用以求图标配置，但函数触发的改值提交仍会被 `tryNotifyChange` 只读守卫拦截。

### 嵌套

- **`head` 插槽**：渲染在 `.part-main` 内 `.main-body` **之前**（`TiInputBox3.vue:193`），适合放前置标签或说明片段。
- **`tail` 插槽**：渲染在 `.part-main` 内 `.main-body` **之后**（`TiInputBox3.vue:238`），[TiInputCode](ti-input-code.md) 右侧描述区正是消费这个插槽的现成例子。
```xml
<TiInput value="CN" placeholder="Choose">
  <template #head><span>Country</span></template>
  <template #tail><small>ISO-2</small></template>
</TiInput>
```

### 事件

- **`change`**（载荷 `any`，默认 `valueType: 'val'` 时为字段值）：用户提交有效新值、下拉选择或清除且新值与 `props.value` 深比较不等时触发。
- **`click:prefix-icon` / `click:suffix-icon`**（无载荷参数）：点击对应前缀 / 后缀图标时触发（`create-prefix-suffix.ts:26`）。
- **当前不发射的声明事件**：`InputBoxEmitter`（`ti-input-box3-types.ts:21`）虽声明了 `focus`、`blur`、`click`，但 `support/try-focus.ts:4`、`support/try-blur.ts:22`、`support/on-click-top.ts:4` 均无 `emit` 调用——绑定这三个事件监听器不会收到回调，请不要依赖它们做表单联动。

## 更多例子

下面逐个对应 `ti-xxx-index.ts` 中的 `exampleProps`（示例名与注册表 `name` 保持一致，JSON 为 `comConf` 原文，Vue 为等价标签写法）。

本篇多个注册表示例引用外部命名字典字符串（如 `#Countries`、`#Currencies`、`#Quantities`、`#hello100` 等，具体以各 `exampleProps` 为准）。TiJS 仓库内只定义了字典配置机制、**未内置这些名称的数据**：直接复制到业务前必须先按 [字典模型](../../10.concepts/06-dict-model.md) 注册同名且数据字段匹配的字典，否则下拉候选为空。下面代码块与注册表 `exampleProps` 的 `name` 和 `comConf` 一致。

### i18n:simple（`simple`）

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
<TiInput
  value="Some Text"
  value-case="upperAll"
  :auto-select="true"
  show-size-when="auto"
  show-size-at="top-right"
  force-show-size-when="fullsize"
  :max-size="10"
  @change="onChange"
/>
```

### i18n:ti-input-example-open-copy（`open-copy`）

**JSON 配置**

```json
{
  "value": "vuejs.org",
  "openLink": "https://${value}/",
  "suffixIconFor": "open",
  "prefixIconFor": "copy"
}
```

**Vue 标签**

```xml
<TiInput
  value="vuejs.org"
  open-link="https://${value}/"
  suffix-icon-for="open"
  prefix-icon-for="copy"
  @change="onChange"
/>
```

### i18n:ti-input-example-lookup（`lookup`）

**JSON 配置**

```json
{
  "valueCase": "upperAll",
  "trimed": true,
  "autoSelect": true,
  "placeholder": "2 Digital Country Code",
  "prefixIconFor": "clear",
  "options": "#Countries",
  "mustInOptions": true,
  "tipFormat": "VT",
  "tipShowTime": "auto",
  "useTextWhenFocus": true,
  "tipUseHint": false,
  "tipListMinWidth": "320px",
  "lookup": [
    "^~value",
    "^~text"
  ]
}
```

**Vue 标签**

```xml
<TiInput
  value-case="upperAll"
  :trimed="true"
  :auto-select="true"
  placeholder="2 Digital Country Code"
  prefix-icon-for="clear"
  options="#Countries"
  :must-in-options="true"
  tip-format="VT"
  tip-show-time="auto"
  :use-text-when-focus="true"
  :tip-use-hint="false"
  tip-list-min-width="320px"
  :lookup="['^~value', '^~text']"
  @change="onChange"
/>
```

引用命名字典 `#Countries`，需先在应用中注册（见上文「命名字典前置」说明）。

### i18n:ti-input-example-as-obj（`as-obj`）

**JSON 配置**

```json
{
  "value": {
    "value": "CNY"
  },
  "valueType": "raw-item",
  "valueCase": "upperAll",
  "trimed": true,
  "autoSelect": true,
  "placeholder": "---",
  "prefixIconFor": "clear",
  "options": "#Currencies",
  "mustInOptions": true,
  "tipFormat": "VT",
  "tipShowTime": "auto",
  "useTextWhenFocus": true,
  "tipUseHint": false,
  "tipListMinWidth": "320px",
  "lookup": [
    "^~value",
    "^~text"
  ]
}
```

**Vue 标签**

```xml
<TiInput
  :value="{value: 'CNY'}"
  value-type="raw-item"
  value-case="upperAll"
  :trimed="true"
  :auto-select="true"
  placeholder="---"
  prefix-icon-for="clear"
  options="#Currencies"
  :must-in-options="true"
  tip-format="VT"
  tip-show-time="auto"
  :use-text-when-focus="true"
  :tip-use-hint="false"
  tip-list-min-width="320px"
  :lookup="['^~value', '^~text']"
  @change="onChange"
/>
```

引用 `#Currencies` 且 `valueType: 'raw-item'`，初值为对象 `{value: 'CNY'}`（`raw-item` 匹配原始行字段）。

### i18n:ti-input-example-filter（`filter`）

**JSON 配置**

```json
{
  "valueCase": "upperAll",
  "trimed": true,
  "autoSelect": true,
  "placeholder": "2 Digital QU",
  "prefixIconFor": "clear",
  "suffixIconFor": "load-options",
  "options": "#Quantities",
  "optionFilter": {
    "type": "VOLUME"
  },
  "optionKeepRaw": true,
  "mustInOptions": true,
  "tipShowTime": "auto",
  "useTextWhenFocus": true,
  "tipUseHint": false,
  "tipFormat": "VpT",
  "getDisplayText": "tip|text|value",
  "tipListMinWidth": "420px",
  "lookup": [
    "^~value",
    "^~text",
    "^~tip"
  ]
}
```

**Vue 标签**

```xml
<TiInput
  value-case="upperAll"
  :trimed="true"
  :auto-select="true"
  placeholder="2 Digital QU"
  prefix-icon-for="clear"
  suffix-icon-for="load-options"
  options="#Quantities"
  :option-filter="{type: 'VOLUME'}"
  :option-keep-raw="true"
  :must-in-options="true"
  tip-show-time="auto"
  :use-text-when-focus="true"
  :tip-use-hint="false"
  tip-format="VpT"
  get-display-text="tip|text|value"
  tip-list-min-width="420px"
  :lookup="['^~value', '^~text', '^~tip']"
  @change="onChange"
/>
```

引用 `#Quantities` 并带 `optionFilter: {type: 'VOLUME'}`，演示类型过滤候选。

### i18n:ti-input-example-query（`query`）

**JSON 配置**

```json
{
  "valueCase": "upperAll",
  "trimed": true,
  "autoSelect": true,
  "placeholder": "Keyin for tips",
  "prefixIconFor": "clear",
  "suffixIconFor": "copy",
  "mustInOptions": false,
  "tipShowTime": "auto",
  "useTextWhenFocus": true,
  "tipUseHint": true,
  "tipListMinWidth": "640px",
  "options": "#hello100",
  "lookup": [
    "*~text"
  ]
}
```

**Vue 标签**

```xml
<TiInput
  value-case="upperAll"
  :trimed="true"
  :auto-select="true"
  placeholder="Keyin for tips"
  prefix-icon-for="clear"
  suffix-icon-for="copy"
  :must-in-options="false"
  tip-show-time="auto"
  :use-text-when-focus="true"
  :tip-use-hint="true"
  tip-list-min-width="640px"
  options="#hello100"
  :lookup="['*~text']"
  @change="onChange"
/>
```

演示 `tipUseHint: true` 远程提示查询配置（字典或数据源需在宿主应用注册/配置）。

### i18n:ti-input-example-droplist（`droplist`）

**JSON 配置**

```json
{
  "trimed": false,
  "placeholder": "Choose one Animal",
  "type": "primary",
  "boxFontSize": "s",
  "prefixIconFor": "clear",
  "suffixIconFor": "load-options",
  "mustInOptions": true,
  "autoPrefixIcon": true,
  "canInput": false,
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
      "value": "feather",
      "text": "Feather",
      "icon": "fas-feather"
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
<TiInput
  :trimed="false"
  placeholder="Choose one Animal"
  type="primary"
  box-font-size="s"
  prefix-icon-for="clear"
  suffix-icon-for="load-options"
  :must-in-options="true"
  :auto-prefix-icon="true"
  :can-input="false"
  :options="[{value: 'hippo', text: 'Hippo', icon: 'fas-hippo'}, {value: 'cow', text: 'Cow', icon: 'fas-cow'}, {value: 'spider', text: 'Spider', icon: 'fas-spider'}, {value: 'frog', text: 'Frog', icon: 'fas-frog'}, {value: 'bugs', text: 'Bugs', icon: 'fas-bugs'}, {value: 'otter', text: 'Otter', icon: 'fas-otter'}, {value: 'feather', text: 'Feather', icon: 'fas-feather'}, {value: 'fish', text: 'Fish', icon: 'fas-fish'}, {value: 'dragon', text: 'Dragon', icon: 'fas-dragon'}, {value: 'locust', text: 'Locust', icon: 'fas-locust'}, {value: 'dove', text: 'Dove', icon: 'fas-dove'}, {value: 'crow', text: 'Crow', icon: 'fas-crow'}, {value: 'dog', text: 'Dog', icon: 'fas-dog'}, {value: 'worm', text: 'Worm', icon: 'fas-worm'}, {value: 'shrimp', text: 'Shrimp', icon: 'fas-shrimp'}, {value: 'mosquito', text: 'Mosquito', icon: 'fas-mosquito'}, {value: 'horse', text: 'Horse', icon: 'fas-horse'}, {value: 'cat', text: 'Cat', icon: 'fas-cat'}]"
  @change="onChange"
/>
```

通过 `canInput: false` 把可输入框降为纯下拉选择形态（它与 `TiDroplist` 的差异见 [ti-droplist](ti-droplist.md)）。

## 总结

需要「自由输入 + 字典候选 + 前后缀扩展」选 `TiInput`；纯下拉不可手输优先选 `TiDroplist`，单行纯文本无需字典选轻量输入形态，多行文本选 `TiInputText`，逐行标签数组选 `TiInputMultiLines`。使用时牢记三点：`focus`/`blur`/`click` 未实现发射；`trimed` 开关未接线；候选外初值只回退显示不自动纠正。

## 延伸阅读

- **源码入口**
  - `src/lib/input/box3/ti-input-box3-index.ts` —— 注册表信息与示例配置。
  - `src/lib/input/box3/ti-input-box3-types.ts` —— `InputBoxProps`、`InputBoxEmitter`。
  - `src/lib/input/box3/TiInputBox3.vue` —— 视图与状态接线。
  - `src/lib/input/box3/use-ti-input-box3-api.ts` —— 输入框内部计算与操作。
  - `src/lib/input/box3/_fea/` —— box 外观 / 选项 / 提示列表 / 值等特征类型与 hook。
- **相关文档**
  - 值处理管道：[use-value-pipe](../../40.features/value/use-value-pipe.md)。
  - 输入值候选与选项过滤：[use-dict](../../40.features/options/use-dict.md)、[use-options-filter](../../40.features/options/use-options-filter.md)、[options-cascade](../../40.features/options/options-cascade.md)。
  - 显示文本取值规则：[use-display-text](../../40.features/value/use-display-text.md)。
  - 字典模型总纲（字典注册与提示查询约定）：[06-dict-model.md](../../10.concepts/06-dict-model.md)。
  - 相邻组件：[ti-droplist](ti-droplist.md)（不可手输下拉）、[ti-input-code](ti-input-code.md)（编码 + 描述区，消费 `tail` 插槽）。
