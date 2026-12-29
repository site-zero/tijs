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
- 建议列表只能由 `loadOptions` 按当前输入文本异步加载（`loadOptions` 虽为可选类型，但不提供它时组件就是纯自由文本框：内部 `hasOptionsData` 恒为假，不会发起建议加载）。本组件未声明静态 `options` 候选来源。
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

- **`value`（`any`，无默认值）**：控件值（来自 `BoxValueProps`）；输入框展示什么由 `DisplayTextProps` 等决定，向外回写什么由 `valueType` 决定。
- **`valueType`（`"raw-item" | "std-item" | "val"`，组件默认 `"raw-item"`）**：`TiInputCombo.vue` 的 `withDefaults` 显式给组件默认 `"raw-item"`（独立 `useBoxValue` 内部兜底才是 `'val'`，勿混淆）。三种模式在 `tryNotifyChange` 中的输出：
  - `"raw-item"`（默认）：命中建议时深克隆原始 `currentItem`（保留自定义字段，返回新引用）；没有 `currentItem` 的自由输入回写输入值本身。
  - `"std-item"`：命中建议时转成标准项 `{ value, text, icon, tip }`（丢弃自定义扩展字段；原始项无备注时 `tip` 键存在且值为 `undefined`）；自由输入时回写 `{ value: 输入值 }`。
  - `"val"`：直接回写标量值（选中建议时为选项值，自由输入时为输入串）。
  - 三种模式对 `null` / `undefined` 统一回写为 `null`；结果与 `props.value` 按 `_.isEqual` 相等时不回调也不 emit。
- **显示文本**：`DisplayTextProps` 决定输入框里显示哪一段文字；聚焦时是否切回原始值由
  `useTextWhenFocus` 控制。
- **值管道**：`valueCase`、`trimed`、`valuePiping`、`pipeContext`、`pipeProcessers`
  属于同步值处理管道（`ValuePipeProps`），字段含义见
  [use-value-pipe](../../40.features/value/use-value-pipe.md)。
- **建议列表**：数据只来自 `loadOptions`（见「回调」），没有静态 `options` 候选配置；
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

- **`autoSelect`（`boolean`，无默认值）**：聚焦输入框时是否自动全选已有文本（在聚焦逻辑内生效；不等于自动聚焦）。
- **`autoFocus`（`boolean`，无默认值）**：**已声明但当前未接线**。`onMounted` 只调用 `ShowBoxSize.updateBoxSize()`，实测挂载后 `document.activeElement` 不是内部 `input`，传 `autoFocus: true` 不会自动聚焦。
- **`useTextWhenFocus`（`boolean`，无默认值）**：默认聚焦且可编辑时输入框会切回显示
  原始值；开启后即使聚焦也保持显示翻译后的文本，避免展示 UUID 之类不友好的原始主键。
- **`tipShowDelay`（`number`，无默认值）**：输入停止后多少毫秒才查询 / 过滤建议列表；只有
  大于 `0` 时才做 debounce，未设置或 `<= 0` 时输入即查询（类型注释里的 `500ms` 不是运行默认值；debounce 在创建时捕获该毫秒数）。
- **`showDebugInfo`（`boolean`，无默认值）**：是否在控件下方展开内部状态调试表。
- **只读**：`readonly` 来自共享只读配置，只读时输入框不可编辑、不弹建议；只读下调用内部重载会把候选清空并置为隐藏，不调用 `loadOptions`。

### 外观

- **`BoxAspectProps`**：状态色、字号、内边距、圆角、宽度等外观通道，变量来源见
  [样式系统](../../10.concepts/05-style-system.md)。
- **尺寸提示**：`ShowBoxSizeProps`（`showSizeWhen`、`showSizeAt`、`forceShowSizeWhen`、
  `maxSize` 等）控制是否在输入框角落显示当前文本长度 / 容量提示。
- **前后缀图标**：`BoxPrefixSuffixProps` 配置前缀 / 后缀图标及其悬浮态、清除行为。

### 回调

- **`loadOptions`（`(query?: string | null | undefined) => Promise<Vars[]>`，无默认值）**：按当前输入文本异步加载建议选项列表，返回项为 `Vars[]`：
  - 传给 `loadOptions` 的 `query` 先经过 `ValuePipe` 处理（默认含 `$TRIM`，例如 `'  ab  '` 实际收到 `'ab'`）。
  - 若用远程字典查询，在 `loadOptions` 内写 `dict.queryData(hint ?? '')`（传字符串入参；空串 `''` 因字典内 `_.isEmpty` 回退全量 `getData`）。字典查询机制见 [字典模型](../../10.concepts/06-dict-model.md)，`useOptionsReloading` 的只读守卫、hint 去重与重载语义见 [use-options-reloading](../../40.features/options/use-options-reloading.md)（只服务 `TiInputCombo`），本页不复制第二套定义。
  - `hasOptionsData` 表示「是否配置了 `loadOptions`」，不是「候选列表非空」。
  - `loadOptions` 在组件创建（setup）时被一次性捕获：挂载后再把响应式 `props.loadOptions` 从 `undefined` 改成函数，`reloadOptionsData` 与 `tryReloadOptionsData` 都不会调用它（实测 0 次调用）。需要动态更换 loader 时用 `:key` 重建组件。
  - `useOptionsReloading` 只对相同 hint 做 pending 去重，跨 hint 并发慢响应的覆盖边界见上述 feature 页。
- **`onValueChange`（`Callback1<any>`，来自 `BoxValueProps`，无默认值）**：值变化时先于 `change` 事件同步调用的函数回调，参数与随后 `change` 载荷相同。

### 嵌套

- **`head`**：主输入区头部内容插槽，渲染在文本框上层。
- **`tail`**：主输入区尾部内容插槽，渲染在文本框下层。

### 事件

- **`change`**：载荷类型为 `any`（实际形态由 `valueType` 决定）；选中建议项、失焦提交输入串等引起值变化且与 `props.value` 深比较不等时触发。每次触发前若提供了 `onValueChange` 会先同步调用一次 `onValueChange(newVal)`，再 `emit('change', newVal)`（实测调用顺序严格为 `onValueChange` → `change`）。
- **`click:prefix-icon` / `click:suffix-icon`**：仅当 `prefixIconFor` / `suffixIconFor` 为 `'click'` 时点击对应图标触发，**无载荷参数**（回调实收 0 个参数）；`readonly` 下 `iconFor: 'click'` 的图标点击仍会发出；`'clear'` 等其他 `iconFor` 形态不触发这两个事件。
- **`focus` / `blur` / `click`（仅类型声明，当前不发出）**：虽在 `InputComboEmitter` 中声明，但全目录代码从不 `emit` 它们；又因已声明进 `defineEmits`，也不会落入 `$attrs` 透传，**外部监听它们无效**（输入框原生 focus/blur 监听带 `.stop`，只更新内部状态）。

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

## 模式对照

**异步建议最小接法（自动补全必要前置）**

下面的 `json` 只包含可序列化静态字段；`loadOptions` 是函数，不能伪造在 JSON 中，需按 `ts` 块在程序里注入。把 `ts` 块中的函数放进 `<script setup>`，配合 `xml` 标签即可跑通「输入触发建议 → 选中回写 `valueType: "val"` 标量值」的最小闭环：

```json
{
  "value": "",
  "valueType": "val"
}
```

```xml
<TiInputCombo value="" value-type="val" :load-options="loadOptions" @change="onChange" />
```

```ts
import type { Vars } from '@site0/tijs';

export const allRows: Vars[] = [
  { value: 'CN', text: 'China' },
  { value: 'US', text: 'USA' },
  { value: 'UK', text: 'United Kingdom' },
];

export async function loadOptions(query?: string | null | undefined): Promise<Vars[]> {
  const q = (query ?? '').toLowerCase();
  return allRows.filter((it) => String(it.text).toLowerCase().includes(q));
}

export function onChange(value: any) {
  console.log('combo change', value);
}
```

**`valueType` 对照**：若省略 `valueType`（默认 `"raw-item"`），选中 `{ value: 'CN', text: 'China' }` 建议时 `change` 载荷是原始项的深克隆对象；改为 `"val"` 后载荷为 `'CN'`（选中建议走选项值；自由输入 `'free-text'` 时 `"std-item"` 输出 `{ value: 'free-text' }`、`"val"` 输出 `'free-text'`）。

## 总结

`TiInputCombo` 适合「自由输入为主、历史选项为辅」的字段；必须强制从给定枚举里选一个时
改用 `TiDroplist` / `TiMultiDroplist`；只需要纯文本录入、不需要建议列表时改用
`TiInputText`。它的建议数据只能通过 `loadOptions` 异步加载（没有静态 `options`），默认回写 `raw-item` 原始项克隆、回写标量值请显式传 `valueType: "val"`；`autoFocus` 与 `focus`/`blur`/`click` 当前未接线，`loadOptions` 动态替换需用 `:key` 重建。

## 延伸阅读

- **源码入口**
  - `src/lib/input/combo/ti-input-combo-index.ts` —— 注册表信息与示例配置。
  - `src/lib/input/combo/input-combo-types.ts` —— `InputComboProps`、`InputComboEmitter`。
  - `src/lib/input/combo/TiInputCombo.vue` —— 视图、输入区与建议浮层接线。
  - `src/lib/input/combo/use-input-combo-api.ts` —— 值、建议与焦点状态。
  - `src/lib/input/combo/support/` —— 输入变化、选项选择、遮罩点击等交互细分逻辑。
- **相关文档**
  - 值处理管道：[use-value-pipe](../../40.features/value/use-value-pipe.md)。
  - 异步选项重载与 hint 去重：[use-options-reloading](../../40.features/options/use-options-reloading.md)。
  - 选项过滤与固定项：[use-options-filter](../../40.features/options/use-options-filter.md)。
  - 字段级级联（动态选项 / 清空子字段）：[options-cascade](../../40.features/options/options-cascade.md)。
  - 共享 Props 与只读 / 占位字段：[共享 Props](../../10.concepts/02-common-props.md)。
  - 事件回写规则：[事件绑定](../../10.concepts/03-event-binding.md)。
