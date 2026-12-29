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

`useOptions` 是这套构建逻辑的统一入口：吃 `OptionsProps`，吐一个 `{ dict }`。它是部分
选项/值特性链的地基——[use-value-input](../value/use-value-input.md)（当前无组件接入）在它之上
叠加值规整，若干列表/开关/传输控件也直接调用它。字典模型本身（静态/动态注册表、字典名解析）
在 [字典模型](../../10.concepts/06-dict-model.md) 讲透，本篇只讲控件侧的构建入口。

## 适用组件与调用方

按源码调用点核对，`useOptions` 的真实消费方如下（注意「调用 `useOptions`」不等于「支持它全部 Props」）：

- **`TiTransfer`** —— `TiTransfer.vue:30` 调 `useOptions(props)`，组件文档 [ti-transfer](../../30.components/input/ti-transfer.md)。
- **`TiCheckList`** —— `use-checklist.ts:7` 调 `useOptions(props)`，组件文档 [ti-check-list](../../30.components/input/ti-check-list.md)。
- **`TiRadioList`** —— `use-radio-list.ts:7` 调 `useOptions(props)`，组件文档 [ti-radio-list](../../30.components/input/ti-radio-list.md)。
- **`TiSwitcher`** —— `use-switcher.ts:39` 调 `useOptions` 时只传了受约束的字段（且 `SwitchProps` Omit 了
  `mustInOptions`），组件文档 [ti-switcher](../../30.components/input/ti-switcher.md)。
- **`TiSorter`** —— `use-sorter.ts:21` **只传了 `{ options: props.options }`**，因此 `dictVars`、`getOption*`
  都不会传给 `useOptions`；组件文档见 [ti-sorter](../../30.components/edit/ti-sorter.md)。
- **内部 hook 调用方**：`useValueInput`（`use-value-input.ts:200`）内部调用 `useOptions(props)` 建 `dict`
  （该链当前无组件消费）。

## 输入 Props

`OptionsProps`（声明于 `use-options.ts`）：

- **`options?: OptionsInput`** —— `string | DictName | DictSetup | Vars[]`，三种使用形态：
  - `Vars[]`：静态数组；
  - `DictSetup`：含 `data/query/item/value/text/icon/tip` 的配置对象；
  - `string | DictName`：字典名字符串（可带 `#`/`@Dict:` 前缀；恰好一个 `(=key)` 参数表示动态字典，
    普通 `(args)` 只被解析、当前不用于过滤）或已解析的 `DictName`。
- **`dictVars?: Vars`** —— 动态字典的上下文变量；动态写法的键从这里取。
- **`mustInOptions?: boolean`** —— **本 hook 不读取、也不消费它**：`__build_dict` 只解构 `options` 和
  `dictVars`（`use-options.ts:47`），返回 `{ dict }` 里也不含 `mustInOptions`。它不是「由 `useOptions` 透传」，
  而是原样留在调用方传入的 `props` 对象里，由上层（如 `useValueInput.tidyValue` 在 setup 时读
  `props.mustInOptions`）自己决定怎么用。各消费链差异统一见
  [字典模型 · 各链 `mustInOptions` 对照主表](../../10.concepts/06-dict-model.md)。
- **`getOptionIcon? / getOptionText? / getOptionTip? / getOptionValue?`** —— 字段路径或转换函数，
  **只在 `options` 为原始数组时生效**：数组分支把它们传给 `makeDictOptions` 的 `icon/text/tip/value`
  （`use-options.ts:50-58`）。当 `options` 是 `DictSetup` 对象时走 `makeDictOptions(options)`（`:62-65`），
  这四个 `getOption*` **被忽略**——`DictSetup` 的字段映射要写在 `DictSetup` 自身的 `icon/text/tip/value`
  里。`TiSorter` 只传 `{ options: props.options }`，所以即便它 Props 上有这些字段也不会在这里生效。

## 返回值 API

直接调用 `useOptions(props)` 返回 **`OptionsFeature = { dict?: TiDict }`**（普通对象属性 `dict` 本身
不是 `Ref`；外层需要响应式时包在 `computed` 里再读 `.value.dict`）：

- **`dict?: TiDict`** —— 构建出的字典实例；无 `options`、或动态字典缺上下文键时为 `undefined`。

构建分支（`__build_dict`，`use-options.ts:46-99`）：

1. 数组 → `Dicts.makeDictOptions({ data, icon, text, tip, value })` 后 `createDict`（不传 `name`）。
2. `DictSetup` 对象 → `makeDictOptions(options)` 后 `createDict`（不传 `name`）。
3. 字符串 → `dictReferName` 去 `#`/`@Dict:` 前缀、`explainDictName` 解析为 `DictName`；`DictName` 直接使用。
4. 动态字典（`dynamic` 为真）：缺 `dictKey` 抛 `Error`；从 `dictVars` 取到的键为假值（空串、`0`、`false`、
   `null`、`undefined`）则返回 `undefined`（不抛错）；否则 `checkDynamicDict(name, key, dictVars)`。
5. 静态字典：`checkDict(name)`，字典未注册抛 `Error("Dictionay<...> NOT Exists!!!")`。

## 配合使用

- **与 `useValueInput`**：`useValueInput` 内部调 `useOptions(props)` 并把 `dict` 放进返回值（该链当前无组件消费）。
- **与 `useDict`**：字段名为 `getIcon/getText/...` 的同类构建器，直接返回字典实例而非 `{ dict }` 包装，见 [use-dict](./use-dict.md)。
- **与字段动态配置**：在 `TiForm` / `TiGridFields` 字段配置里用动态字典时，`dictVars` 常写成
  `=字段`，需要字段开 `dynamic: true`，先由 `useFieldCom` 把整份 `comConf` 解释一遍；直接写组件时
  没有这层，`dictVars` 传实际响应式值。完整选型见 [options-cascade 方案 B](./options-cascade.md)。

完整可编译调用示例（含数组构建与动态字典注册前置）：

```ts
import { Dicts, useOptions } from "@site0/tijs";

// 动态字典演示工厂：按 key（如 'dog' / 'cat'）返回对应字典实例
Dicts.createDynamicDict(
  (_vars) =>
    Dicts.createDict(
      Dicts.makeDictOptions({
        data: [{ value: "d1", text: "Pet" }],
      }),
    ),
  "docPet",
);

async function main() {
  // 1. 静态数组：直接建独立字典实例
  const { dict } = useOptions({
    options: [
      { value: "a", text: "Alpha" },
      { value: "b", text: "Beta" },
    ],
  });
  const list = dict ? await dict.getData() : [];
  const firstText = list[0]?.text; // "Alpha"

  // 2. 动态字典：options = "docPet(=kind)"，从 dictVars.kind 取动态键
  const dynHit = useOptions({ options: "docPet(=kind)", dictVars: { kind: "dog" } });
  const dynEmpty = useOptions({ options: "docPet(=kind)", dictVars: { kind: "" } }); // 空串为 falsy → undefined

  if (firstText !== "Alpha" || !dynHit.dict || dynEmpty.dict !== undefined) {
    throw new Error("useOptions example assertion failed");
  }
}

void main();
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

`dynamic: true` 先让字段配置解释把 `dictVars.country` 从 `"=country"` 解析成表单当前值（如 `"AU"`），
box3 下拉链再用它取字典（box3 控件内部经 `useDict` 构建 `dict`）：

```xml
<TiDroplist options="#Provinces(=country)" :dict-vars="{ country: formData.country }" />
```

上面片段要能实际拿到字典，**前置条件**是业务已通过 `Dicts.createDynamicDict(creator, 'Provinces')` 注册了
`Provinces` 动态字典工厂，且 `formData.country` 有非空值。动态字典的注册、缺键行为、缓存与适用边界见
[动态选项与级联过滤 · 方案 B](./options-cascade.md)；同一份字典按父字段筛子集应优先用
`optionFilter`（[use-options-filter](./use-options-filter.md)），不必为每个父值复制字典。

## 注意事项

- **动态字典缺键不抛错、返回 `undefined`**：空串、`0`、`false` 等 falsy 键都视为缺键，上层需自行判空。
- **静态字典未注册会抛错**：`checkDict` 取不到直接抛 `Error`，与动态缺键返回 `undefined` 不同。
- **动态字典按 `name.key` 缓存**：`vars` 只是工厂入参、不参与缓存；`vars` 变了但 key 相同会复用旧实例，
  工厂依赖的上下文要体现在 key 里（或改用 `optionFilter`）。
- **数组 / `DictSetup` 每次新建独立实例**：这两个分支每次调用都执行 `Dicts.createDict` 且不传 `name`，
  因此**不会写入全局静态字典注册表**（`_DICTS` 只在 `name` 真值时写入，`dict-factory.ts:11-13`），多次调用
  得到不同实例且不互相污染全局静态缓存。字符串静态字典与动态字典分支走 `checkDict` / `checkDynamicDict`，
  取的是注册表中的实例。建议在 `computed` 中构建且不要在循环里重复调用。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-options.ts` —— 本 hook 实现。
- **相关文档**
  - 字典数据模型、`mustInOptions` 各链对照与字典名写法：[字典模型](../../10.concepts/06-dict-model.md)。
  - 动态字典与 `optionFilter`、`linkFields` 的任务选型与完整示例：[options-cascade](./options-cascade.md)。
  - 选项列表过滤与固定项：[use-options-filter](./use-options-filter.md)。
  - 在字典之上叠加值规整（当前无组件消费）：[use-value-input](../value/use-value-input.md)。
  - 直接返回实例的同类构建器：[use-dict](./use-dict.md)。
  - 按任务找入口：[任务索引](../../TASK-INDEX.md)。
  - 消费方组件：[ti-transfer](../../30.components/input/ti-transfer.md)、[ti-radio-list](../../30.components/input/ti-radio-list.md)、[ti-check-list](../../30.components/input/ti-check-list.md)、[ti-switcher](../../30.components/input/ti-switcher.md)、[ti-sorter](../../30.components/edit/ti-sorter.md)。
