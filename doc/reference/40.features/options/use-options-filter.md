---
title: use-options-filter 选项列表过滤拼装
keywords: [useOptionsFilter, optionFilter, optionFilterVars, optionKeepRaw, 选项过滤, 级联, 联动, 依赖选项, 二级下拉, 条件选项, 动态选项, linkFields]
status: done
---

# `use-options-filter` 选项列表过滤拼装

## 解决什么问题

下拉面板里最终展示的候选，往往不是字典原样吐出的那一批：开头可能要插「清除」项、要置顶一批固定项
（推荐项 / 最近选择），还要按当前父字段的值只显示一个子集。`useOptionsFilter` 把
**「清除项 → 固定项 → 过滤后的字典项」** 这条流水线固定下来：

- 过滤条件可以是对象 / 数组（编译成 `Match`），可以是返回判定函数的工厂，也可以是 `lookup` 关键字规则；
- 过滤只决定「面板里能看到哪些候选」，**不会修改字段当前值**；父字段变了要清子字段旧值，用 `linkFields`。

如果你是想完成「选了大类再选明细」「国家 → 省/州」这类任务，先看按任务组织的
[动态选项与级联过滤](./options-cascade.md)：那里有选型决策表与方案 A/B/C/D 的完整示例；本篇讲这个
hook 本身的 API、组件入口与坑点。

## 适用组件

按各组件 `XxxProps` 的实际声明核对（详细继承关系与每组件差异见
[动态选项与级联过滤 · 谁支持 optionFilter](./options-cascade.md)）：

- **直接支持**：`TiInput`、`TiDroplist`、`TiInputCode`、`TiInputPicker`、`TiDropTag`、`TiMultiDroplist`。
  它们通过 `InputBoxProps` / `BoxOptionsDataProps` 声明了 `optionFilter`、`optionFilterVars`、
  `fixedOptions`、`showCleanOption`、`clearOptionItem*`、`optionKeepRaw` 等字段（具体子集以组件源码为准）。
  组件差异：`TiDropTag` 未继承 `lookup`，`optionFilter: "lookup"` 会退化为恒真；`TiMultiDroplist` 内部加载
  选项时没有向本 hook 提供 hint，`"lookup"` 拿到的是空串（默认规则 `*~value` / `*~text` 是 contains，
  空串会全部命中，等于不过滤）；`TiDroplist` 的 `lookup` 默认 `["=text", "=value"]`；`TiInputPicker`
  对对话框本地候选直接调用 `useOptionsFilter`（`optionFilter`/`optionFilterVars`/`fixedOptions` 生效，
  不拼 `showCleanOption` 清除行），同时把过滤与显示属性传给内部 `TiInput`。
- **嵌套配置可用**：`TiInputNumUnit` 的 `units`（`Omit<InputBoxProps, "value">`）会 `v-bind` 给内部
  `TiInput`，可在里面写 `optionFilter` 等；组件顶层不声明。
- **未接线，不要依赖**：`TiInputMultiLines` 的 `inputConfig` 类型上是 `Omit<InputBoxProps, "value">`，
  但当前视图渲染原生 `<input>`，`InputConfig` 尚未接入模板，写了不生效（见
  [TiInputMultiLines](../../30.components/input/ti-input-multi-lines.md)）。
- **内部调用但过滤 props 不生效**：`TiInputCombo` 内部确实调用了 `useOptionsFilter`，但 `InputComboProps`
  只声明了 `lookup`、`showCleanOption`（经 `OptionItemProps`）和 `optionKeepRaw`（经 `BoxDropListProps`），
  **没有声明 `optionFilter`、`optionFilterVars`、`fixedOptions`、`clearOptionItemIcon/Text/Style`**。
  在字段或标签里写 `optionFilter` 不会进入 `props`，过滤器恒为不过滤；`showCleanOption` 实际生效
  （只插清除项，文字 / 图标 / 样式不可定制），`optionKeepRaw` 只影响列表取字段、不参与过滤。
  需要按字段过滤候选请改用 `TiInput` / `TiDroplist`，或在 `loadOptions` 里自行处理。

## 在表单字段里用（字段级入口）

最常见的方式不是在组件里手写 `optionFilter` 对象，而是在 `TiForm` / `TiGridFields` 的字段配置里声明
候选如何随父字段变化。以「大类 → 明细」为例，字典 `#ProduceItems` 的原始行带自定义字段 `type`：

```ts
import { Dicts } from "@site0/tijs";

Dicts.createDict(
  Dicts.makeDictOptions({
    data: [
      { value: "APPLE", text: "Apple", type: "FRUIT" },
      { value: "BANANA", text: "Banana", type: "FRUIT" },
      { value: "CARROT", text: "Carrot", type: "VEG" },
      { value: "TOMATO", text: "Tomato", type: "VEG" },
    ],
  }),
  "ProduceItems"
);
```

字段配置（`TiForm` / `TiGridFields` 的 `fields` 项）：

```json
{
  "title": "明细",
  "name": "cate1",
  "dynamic": true,
  "comType": "TiDroplist",
  "comConf": {
    "options": "#ProduceItems",
    "optionKeepRaw": true,
    "optionFilter": { "type": "=cate0" }
  }
}
```

这里每个配置都有作用，缺一个就可能不工作：

- **`dynamic: true`**：`useFieldCom` 会先用 `Util.explainObj(context, comConf)` 解释**整份 `comConf`**；
  `"=cate0"` 才会被换成表单 `data.cate0` 的值（`optionFilter` 变成 `{ type: "FRUIT" }`）。不写它，
  `"=cate0"` 只是普通字符串。
- **`optionKeepRaw: true`**：`optionKeepRaw` 不是本 hook 的字段，而是 `BoxOptionsDataProps` 的字段，由
  `useBoxOptionsData` 在过滤前生效。默认 `false` 时，原始行先被
  `dict.toStdItem(it).toOptionItem()` 转成 `{ value, text, icon, tip }`，`type` 会被丢掉；
  打开后传给本 hook 的才是带 `type` 的原始行。
- **`optionFilter: { type: "=cate0" }`**：字段解释后成为 Match 映射；若用函数式过滤，字段里必须同时配
  `explainOptions: { evalFunc: false }`，否则 `explainObj` 会立即调用函数（见
  [options-cascade 方案 D](./options-cascade.md)）。

**直接写组件时没有字段的 `dynamic` 层**，要传响应式值：

```xml
<TiDroplist
  options="#ProduceItems"
  :option-keep-raw="true"
  :option-filter="{ type: formData.cate0 }"
  :value="formData.cate1"
  @change="onCate1Change"
/>
```

完整字典数据、`=cate0` 的动态解释范围、清旧值（`linkFields`）与动态字典方案，见
[动态选项与级联过滤](./options-cascade.md)。

## 输入 Props

`OptionsFilterProps`（声明于 `use-options-filter.ts`），同时混入 `ItemLookupProps`（`optionFilter: "lookup"`
时依赖其 `lookup` 规则）：

- **`optionFilter?: Record<string, any> | Record<string, any>[] | BoxOptionFilterMaker | "lookup"`** —— 过滤器：
  - **对象 / 数组**：先按需用 `optionFilterVars` 解释，再 `Match.parse`。对象内多键是 AND；数组是 OR
    （任一子条件命中）；值支持 `Match` 的字符串规则（`"^A"` 正则、`"!X"` 取反、`"[BLANK]"` 等，见
    [Match](../../20.core-utils/60-match.md)）。
  - **函数（`BoxOptionFilterMaker`）**：签名是 `(vars: Vars) => (item: Vars) => boolean`——它是「生成过滤器」
    的工厂，`vars` 就是 `optionFilterVars`；不是直接写 `(item) => boolean`。
  - **`"lookup"`**：用 `useItemLookup` 的 `matchAny(item, hint)` 按输入关键字匹配；`hint` 来自本 hook 的
    `getHint`（经 `__val_hint` 注入）；未声明 `lookup` 时退化为恒真，不过滤任何项。
- **`optionFilterVars?: Vars`** —— 过滤器上下文：
  - 函数形态：作为工厂的入参（每次 `createFilter` 时传入）。
  - 对象 / 数组形态：非空时先执行 `Util.explainObj(optionFilterVars, optionFilter)`，再编译 Match。
    所以 `optionFilter: { country: "=country" }` 配 `optionFilterVars: { country: "AU" }` 才有效；
    `"->${country}"` 模板写法同理。
- **`fixedOptions?: Vars[] | (() => Vars[])`** —— 置顶固定项（未设置不追加）；函数形态每次取列表时现算。
  不参与 `optionFilter` 过滤。
- **`showCleanOption?: boolean`** —— 是否在结果首部插入「清除」选项（未设置 / `false` 不插入）；不参与过滤。
- **`clearOptionItemIcon?: IconInput | null`** —— 清除项图标。**无默认值**（源码注释与实现不一致：注释写
  缺省 `zmdi-delete`，实现直接取 `props.clearOptionItemIcon`、没有回填；**实际需显式传入**），`null` 表示
  不显示图标。
- **`clearOptionItemText?: string`** —— 清除项文字，缺省 `"i18n:clear"`，经 `I18n.text` 翻译。
- **`clearOptionItemStyle?: Vars`** —— 清除项样式，缺省 `{ color: "var(--ti-color-secondary)" }`。

## 返回值 API

```ts
const filter = useOptionsFilter(props, { getHint: () => currentHint });
```

第二参数 `OptionsFilterSetup` 必传，类型为 `{ getHint?: () => string }`（没有 hint 需求时传 `{}` 或
`{ getHint: () => "" }`）。返回三个函数：

- **`getFixedOptions(): Vars[]`** —— 取当前固定项列表；`fixedOptions` 为函数时每次调用都重新执行。
- **`createFilter(): (item: Vars) => boolean`** —— 按当前 props 编译出单项判定函数（内部用 `computed`
  派生）。没有 `optionFilter` 时返回恒真函数；`"lookup"` 缺 `lookup` 时也返回恒真函数。
- **`filterOptionsData(list: Vars[]): Vars[]`** —— 主入口，顺序固定：
  1. `showCleanOption` 为真时先推入清除项 `{ icon, text, value: null, style }`（`value` 固定为 `null`）；
  2. 推入全部固定项；
  3. 逐项调用 `setBoxOptionItemHint(it, hint)` 注入当前 hint，再交给过滤器；命中则推入 `{ ...it }` 副本。

  注意：**本 hook 不负责把字典原始行转成标准项**，也不读取 `optionKeepRaw`；那一步发生在
  `useBoxOptionsData.reloadOptioinsData`。你传给 `list` 的是什么（原始行或 `{ value, text, icon, tip }`），
  过滤器看到的就是什么。直接调本 hook 时，自己保证传入形态与 `optionFilter` 的字段匹配。

## 正确用法示例

### 对象过滤器：用 `=country` 或 `->${country}` 接上下文

```ts
import { useOptionsFilter } from "@site0/tijs";

const currentCountry = "AU";
const rawDictData = [
  { value: "SYD", text: "Sydney", country: "AU" },
  { value: "AKL", text: "Auckland", country: "NZ" },
];

const filter = useOptionsFilter(
  {
    optionFilter: { country: "=country" },   // 从 optionFilterVars 取 country
    optionFilterVars: { country: currentCountry },
    showCleanOption: true,
  },
  { getHint: () => "" }
);

// 结果：清除项 + SYD
const panelList = filter.filterOptionsData(rawDictData);
```

常见的无效写法是 `optionFilter: { country: "${country}" }`：`${country}` 没有 `=` 或 `->` 前缀，
`explainObj` 不会替换它，过滤器会拿字面量 `"${country}"` 去比较，结果一行都匹配不到。三种写法的对比：

```ts
// ✗ 无效：字面量 "${country}"
optionFilter: { country: "${country}" }, optionFilterVars: { country: currentCountry }

// ✓ 取路径值：从 optionFilterVars 里取 country
optionFilter: { country: "=country" }, optionFilterVars: { country: currentCountry }

// ✓ 模板渲染：用 -> 前缀交给 Tmpl
optionFilter: { country: "->${country}" }, optionFilterVars: { country: currentCountry }
```

字段配置里如果已经写了 `dynamic: true`，`=cate0` 会先被字段解释成真实值，此时不需要再配
`optionFilterVars`（对象过滤）；但函数式过滤仍要靠 `optionFilterVars` 传参。

### 函数工厂：接收 `optionFilterVars`，返回判定函数

```ts
const currentCate0 = "FRUIT";

const filter = useOptionsFilter(
  {
    // 工厂：vars 是 optionFilterVars，返回 (item) => boolean
    optionFilter: (vars) => (item) => item.type === vars.cate0,
    optionFilterVars: { cate0: currentCate0 },
  },
  { getHint: () => "" }
);
```

写成直接谓词 `optionFilter: (item) => item.type === "FRUIT"` 是错的：hook 会把 `optionFilter` 当工厂调用，
拿到的却是布尔值，随后在 `filterOptionsData` 里按函数调用它而抛错（`... is not a function`）。

**字段配置里的函数过滤**：`dynamic: true` 下 `explainObj` 默认 `evalFunc: true`，会先把函数调用掉。
必须加 `explainOptions: { evalFunc: false }` 并配 `optionFilterVars`，完整示例与原因见
[options-cascade 方案 D](./options-cascade.md)。

### `lookup` 模式：按输入关键字过滤候选

```ts
const inputKeyword = "sy"; // 例如输入 "sy" 命中 Sydney

const filter = useOptionsFilter(
  {
    optionFilter: "lookup",
    lookup: ["^~text", "^~value"], // 文本/值前缀匹配，忽略大小写
  },
  { getHint: () => inputKeyword } // 当前输入框内容作为 hint
);
```

`lookup` 的写法见源码 `src/lib/input/box3/_fea/types-item-lookup.ts` 与 `use-item-lookup.ts`；不配
`lookup` 时过滤器恒为真，等于不过滤。`optionFilterVars` 只对对象和函数形态有意义，`"lookup"` 模式不使用它。

### 固定项与清除项

固定项（置顶）和清除项用字段配置或组件 props 声明即可，不需要写在 `optionFilter` 里：

```json
{
  "options": "#ProduceItems",
  "optionKeepRaw": true,
  "optionFilter": { "type": "=cate0" },
  "fixedOptions": [
    { "value": "ALL", "text": "All" },
    { "value": "OTHER", "text": "Other" }
  ],
  "showCleanOption": true,
  "clearOptionItemIcon": "zmdi-delete",
  "clearOptionItemText": "i18n:clear",
  "clearOptionItemStyle": { "color": "var(--ti-color-secondary)" }
}
```

`filterOptionsData` 的顺序是「清除项 → 固定项 → 过滤后的字典项」；`optionFilter` 只作用于最后一段，
前两段不会被筛掉。清除项固定为 `{ value: null, ... }`，选中它即清空；`clearOptionItemIcon` **无默认值**，
示例里显式写了 `zmdi-delete`，传 `null` 表示不显示图标。

## 配合使用

- **与 `useBoxOptionsData`**：box3 下拉体系的完整链路是
  `useDict` 取字典 → `reloadOptioinsData` 加载并按 `optionKeepRaw` 决定原始行 / 标准项 →
  `filterOptionsData` 由本 hook 过滤拼装。`TiInput`、`TiDroplist`、`TiInputCode` 走这条链路；
  `TiInputPicker` 的对话框本地候选直接调用 `useOptionsFilter.createFilter()` 过滤原始行（不走 box3
  异步字典装载）；`TiDropTag`、`TiMultiDroplist` 也用 `useBoxOptionsData`。见源码
  `src/lib/input/box3/_fea/use-box-options-data.ts`。
- **与 `useOptionItem`**：[use-option-item](./use-option-item.md) 在拼装后的列表上做索引、查找与
  `toOptionItem` 转换；`showCleanOption` 占首位时它的默认索引是 0。
- **与 `useOptionsReloading`**：[use-options-reloading](./use-options-reloading.md) 负责按 hint 异步重载候选，
  重载回来的数据再交给本 hook 过滤；当前消费方是 `TiInputCombo`（注意它未声明 `optionFilter`，见上）。
- **与字段动态解释**：字段 `dynamic: true` + `optionKeepRaw: true` + `optionFilter: { type: "=cate0" }` 是
  字段级级联的标准组合；函数过滤还要 `explainOptions: { evalFunc: false }`。见
  [use-field-com](../field/use-field-com.md)。
- **与 `linkFields`**：本 hook 只过滤候选，不修改值；父字段变化后清空 / 修正子字段旧值由容器
  `linkFields` 负责，两者组合的完整示例见 [options-cascade 方案 C](./options-cascade.md) 与
  [use-field-change](../field/use-field-change.md)。
- **与 `useOptions` / `useDict`**：本 hook 消费的是已加载的选项列表，不负责构建字典；字典构建见
  [use-options](./use-options.md)、[use-dict](./use-dict.md) 与 [字典模型](../../10.concepts/06-dict-model.md)。

## 注意事项

- **`optionKeepRaw` 的坑（按自定义字段过滤必看）**：默认 `false` 时，`useBoxOptionsData` 在调用本 hook 前
  已把原始行转成 `{ value, text, icon, tip }`；`optionFilter: { type: "=cate0" }` 看不到 `type`，匹配结果为空。
  按自定义字段过滤要设 `optionKeepRaw: true`；如果原始行连 `value/text` 都不叫这个名字，还要配
  `getValue/getText`。
- **`Match` 等值比较是宽松相等 `==`**：源码 `gen_by_stict_eq` 比较的是 `src == input`，不是 `===`。
  父字段与字典字段尽量保持同一类型（都字符串或都数字）；字符串值还会按 Match 规则解释（`^` 正则、`!` 取反、
  `[` `(` 区间、`*` 通配、`[BLANK]`、`[EXISTS]` 等），父值可能长这样时改用函数式过滤。
- **`RegExp` 不要放进会被 `explainObj` 解释的对象过滤里**：字段 `dynamic: true` 或对象 `optionFilter` 配
  非空 `optionFilterVars` 时，`RegExp` 会被当普通对象解释成 `{}`，过滤结果失真；正则改用 Match 字符串写法
  （`{ "!value": "^A" }`），或改用函数式 `optionFilter` 把 RegExp 放进闭包。
- **父字段为空不等于绝对零候选**：`{ type: "=cate0" }` 在 `cate0` 为空时变成 `{ type: undefined }`（或
  `null`），`Match` 只命中 `type` 也为 `null/undefined` 的行。字典行都带 `type` 时结果为空；若某些行没有
  `type`，它们反而会被命中。空串父值同理（命中 `type` 为空 / 缺失的行）。需要严格空值语义时用函数式过滤。
- **`fixedOptions` / `showCleanOption` 不参与过滤**：它们在循环过滤前就加入结果；`optionFilter` 不会看到
  它们，也不会把它们筛掉。清除项 `value` 固定为 `null`。想过滤固定项要自己先处理 `fixedOptions`。
- **`clearOptionItemIcon` 无默认值**：源码注释与实现不一致（注释写缺省 `zmdi-delete`，实现直接取
  `props.clearOptionItemIcon`、未回填）；实际需显式传入，`null` 表示不显示。
- **`"lookup"` 未配 `lookup` 时恒真**：排查“为什么没过滤”时先看规则是否漏配；不同组件对 `lookup` 的支持
  不同（`TiDropTag` 未继承 `lookup`；`TiMultiDroplist` 不传 hint，空串会让 `*~` 的 contains 全部命中；
  `TiInputCombo` 未声明 `optionFilter`）。
- **动态项是副本**：字典项命中后推入的是 `{ ...it }` 浅拷贝；过滤时临时注入的 `__val_hint` 不在结果里。
  固定项 / 清除项是按原对象 / 新建对象推入，不经过这层拷贝。
- **过滤不影响已选值的合法性判断**：`mustInOptions` 只在改动值时检查字典项；旧值若还在完整字典里，
  即使不在当前候选面板中也能正常回显。清不清旧值由业务与 `linkFields` 决定。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-options-filter.ts` —— 本 hook 实现。
  - `src/lib/input/box3/_fea/use-box-options-data.ts` —— `optionKeepRaw`、过滤前转换与消费方式。
  - `src/lib/input/box3/_fea/types-box-options-data.ts` —— `BoxOptionFilter`、`BoxOptionFilterMaker`、`BoxOptionsDataProps`。
  - `src/lib/input/box3/_fea/use-item-lookup.ts` —— `"lookup"` 模式的匹配实现。
  - `src/lib/input/combo/use-input-combo-api.ts` —— 内部调用本 hook 但未声明过滤 props 的例子。
- **相关文档**
  - 按任务选型与方案 A/B/C/D：[动态选项与级联过滤](./options-cascade.md)。
  - 字典模型与动态字典：[字典模型](../../10.concepts/06-dict-model.md)。
  - 选项字典构建：[use-options](./use-options.md)、[use-dict](./use-dict.md)。
  - 选项项抽取与定位：[use-option-item](./use-option-item.md)。
  - 异步重载：[use-options-reloading](./use-options-reloading.md)。
  - 字段动态解释：[use-field-com](../field/use-field-com.md)；字段值联动：[use-field-change](../field/use-field-change.md)。
  - 消费方组件：[TiInput](../../30.components/input/ti-input.md)、[TiDroplist](../../30.components/input/ti-droplist.md)、
    [TiInputCode](../../30.components/input/ti-input-code.md)、[TiInputPicker](../../30.components/input/ti-input-picker.md)、
    [TiMultiDroplist](../../30.components/input/ti-multi-droplist.md)、[TiDropTag](../../30.components/action/ti-drop-tag.md)。
  - 按任务找入口：[任务索引](../../TASK-INDEX.md)。
