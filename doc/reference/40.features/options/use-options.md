---
title: use-options 选项字典构建
keywords: [hook, useOptions, use-options, OptionsProps, options, dict, 静态字典, 动态字典, DictSetup, dictVars, mustInOptions, 级联]
status: draft
---

# `use-options` 选项字典构建

## 解决什么问题

带选项的控件（下拉、单选列表、传输框、开关组……）第一步永远是同一个问题：**根据
`options` 配置拿到一个能查项、能查询、能翻译的字典实例**。`options` 又有三种形态：
静态数组、`DictSetup` 加载配置、已注册字典的名字；动态字典还要从 `dictVars` 取上下文键。

`useOptions` 是这套构建逻辑的统一入口：吃 `OptionsProps`，吐一个 `{ dict }`。它是整个
选项/值特性链的地基——[use-value-input](../value/use-value-input.md) 在它之上叠加值规整与翻译，
`TiTransfer`、`TiCheckList`、`TiRadioList`、`TiSwitcher`、`TiSorter` 等控件直接用它。
字典模型本身（静态/动态注册表、字典名解析）在
[字典模型](../../10.concepts/06-dict-model.md) 讲透，本篇只讲控件侧的构建入口。

## 输入 Props

`OptionsProps`（声明于 `use-options.ts`）：

- **`options?: OptionsInput`** —— 选项来源，三选一：
  - `Vars[]`：静态数组；
  - `DictSetup`：含 `data/query/item/value/text/icon/tip` 的加载配置；
  - `string | DictName`：字典名字符串（可带 `#`/`@Dict:` 前缀；恰好一个 `(=key)` 参数表示动态字典，
    普通 `(args)` 只被解析、当前不用于过滤）或已解析的 `DictName`。
- **`dictVars?: Vars`** —— 动态字典的上下文变量；动态写法的键从这里取。
- **`mustInOptions?: boolean`** —— 值必须来自字典；本 hook 只透传，由上层（`useValueInput`）据此约束。
- **`getOptionIcon? / getOptionText? / getOptionTip? / getOptionValue?`** —— 字段路径或转换函数，覆盖静态数组/`DictSetup` 的 `icon/text/tip/value` 抽取规则。

## 返回值 API

```ts
const { dict } = useOptions(props);
```

返回 **`OptionsFeature = { dict?: Dicts.TiDict }`**：

- **`dict?: TiDict`** —— 构建出的字典实例；无 `options`、或动态字典缺上下文键时为 `undefined`。

构建分支（`__build_dict`）：

1. 数组 → `Dicts.makeDictOptions({ data, icon, text, tip, value })` 后 `createDict`。
2. `DictSetup` 对象 → `makeDictOptions(options)` 后 `createDict`。
3. 字符串 → `dictReferName` 去前缀、`explainDictName` 解析为 `DictName`；`DictName` 直接使用。
4. 动态字典：缺 `dictKey` 抛错；从 `dictVars` 取到的键为假值（空串、`0`、`false`、`null`、`undefined`）
   则返回 `undefined`（不抛错）；否则 `checkDynamicDict(name, key, dictVars)`。
5. 静态字典：`checkDict(name)`，字典未注册抛错。

## 配合使用

- **与 `useValueInput`**：输入类控件通常不再自己调 `useOptions`——`useValueInput` 内部已经调用并把 `dict` 透传出来。
- **与 `useDict`**：字段名为 `getIcon/getText/...` 的同类构建器，直接返回字典实例而非 `{ dict }` 包装，见 [use-dict](./use-dict.md)。
- **与字典模型**：`DictSetup`、字典名写法、动态缓存键见 [字典模型](../../10.concepts/06-dict-model.md)。
- **与字段动态配置**：在 `TiForm` / `TiGridFields` 字段配置里用动态字典时，`dictVars` 常写成
  `=字段`，需要字段开 `dynamic: true`，先由 `useFieldCom` 把整份 `comConf` 解释一遍；直接写组件时
  没有这层，`dictVars` 传实际响应式值。见下文示例与
  [options-cascade 方案 B](./options-cascade.md)。

典型调用片段（`use-radio-list.ts` 风格）：

```ts
// 建议放 computed 以跟随 props 重建
const { dict } = computed(() => useOptions(props)).value;

// 有字典就加载全部选项渲染，没有就走空态
const data = dict ? await dict.getData() : [];
```

```ts
// 动态字典：props.options = "pet(=catType)"，dictVars 提供 catType
useOptions({ options: 'pet(=catType)', dictVars: { catType: 'dog' } });
```

### 在表单字段里用动态字典

字段配置（`TiForm` / `TiGridFields` 的 field 项）：

```json
{
  "title": "省/州",
  "name": "state",
  "dynamic": true,
  "comType": "TiDroplist",
  "comConf": {
    "options": "#Provinces(=country)",
    "dictVars": { "country": "=country" }
  }
}
```

`dynamic: true` 先让 `explainObj` 把 `dictVars.country` 从 `"=country"` 解释成表单当前值（如 `"AU"`），
`useDict` 再用它取 `Provinces.AU` 这份动态字典；不写 `dynamic: true` 时 key 会是字面量 `"=country"`，
切换国家也不会换字典。直接写组件时不用 `dynamic`，传真实值即可：

```xml
<TiDroplist options="#Provinces(=country)" :dict-vars="{ country: formData.country }" />
```

动态字典的注册（`Dicts.createDynamicDict`）、缺键行为、缓存与适用边界见
[动态选项与级联过滤 · 方案 B](./options-cascade.md)；同一份字典按父字段筛子集应优先用
`optionFilter`（[use-options-filter](./use-options-filter.md)），不必为每个父值复制字典。

## 注意事项

- **动态字典缺键不抛错、返回 `undefined`**：避免表单上下文还没就绪时整树崩溃；上层需自行判空。
- **静态字典未注册会抛错**：`checkDict` 取不到直接异常，与动态缺键的行为不同。
- **动态字典按 `name.key` 缓存**：`vars` 只是工厂入参、不参与缓存；`vars` 变了但 key 相同会复用旧实例，
  工厂依赖的上下文要体现在 key 里（或改用 `optionFilter`）。
- **每次调用都重新构建**：数组 / `DictSetup` 分支每次都会 `createDict` 一个新实例（不注册进静态缓存）；
  字符串静态字典与动态字典分支走 `checkDict` / `checkDynamicDict`，取的是全局缓存实例。建议放
  `computed` 且不要在循环里重复调用。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-options.ts` —— 本 hook 实现。
- **相关文档**
  - 字典数据模型与字典名写法：[字典模型](../../10.concepts/06-dict-model.md)。
  - 动态字典与 `optionFilter`、`linkFields` 的任务选型与完整示例：[options-cascade](./options-cascade.md)。
  - 选项列表过滤与固定项：[use-options-filter](./use-options-filter.md)。
  - 在字典之上叠加值规整：[use-value-input](../value/use-value-input.md)。
  - 直接返回实例的同类构建器：[use-dict](./use-dict.md)。
  - 按任务找入口：[任务索引](../../TASK-INDEX.md)。
  - 消费方 `TiTransfer`：[ti-transfer](../../30.components/input/ti-transfer.md)；`TiRadioList`：[ti-radio-list](../../30.components/input/ti-radio-list.md)；`TiCheckList`：[ti-check-list](../../30.components/input/ti-check-list.md)；`TiSwitcher`：[ti-switcher](../../30.components/input/ti-switcher.md)。
