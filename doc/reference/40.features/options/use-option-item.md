---
title: use-option-item 选项项抽取与查找
keywords: [hook, useOptionItem, use-option-item, OptionItem, toOptionItem, getText, getValue, lookupItem, 选项, 键盘导航, getOptionItemAt]
status: draft
---

# `use-option-item` 选项项抽取与查找

## 解决什么问题

字典里取回来的原始数据字段名五花八门，但渲染下拉列表需要统一成 `{ icon, text, tip,
value }` 四元组；键盘上下导航还要按索引循环取项、按值反查项、按输入提示模糊命中一项。
`useOptionItem` 把这层工具集中起来：声明 `getIcon/getText/getTip/getValue` 四条抽取规则后，
它同时给出原始项与标准项两套查找函数，并处理"第一项是清除项"这类列表偏移约定。

## 适用组件与调用链

- **`TiInputCombo`** —— `InputComboProps` 继承 `OptionItemProps<any>`（`src/lib/input/combo/input-combo-types.ts:33`），
  `src/lib/input/combo/use-input-combo-api.ts:52` **直接调用** `useOptionItem(props)`。组件文档见
  [ti-input-combo](../../30.components/input/ti-input-combo.md)。
- **box3 选项数据链（`TiInput` / `TiDroplist` 等间接消费）** —— `useBoxOptionsData` 在
  `src/lib/input/box3/_fea/use-box-options-data.ts:27` 内部调用 `useOptionItem(props)`，并用它的取值函数
  做 `optionKeepRaw` 转换和按值定位。box3 的 `InputBoxProps` 继承的是 `DictProps` 而不是 `OptionItemProps`，
  但两者字段名 `getIcon/getText/getTip/getValue` 相同（`DictProps.getValue` 类型兼容传入），所以 box3 链
  上这几个同名字段实际被 `useOptionItem` 读取；`useBoxOptionsData` 本身不直接出现在 `OptionItemProps` 组件声明里。

## 输入 Props

`OptionItemProps<T>`（声明于 `use-option-item.ts`），混入 `ItemLookupProps`（模糊匹配规则，
内部转交 `useItemLookup`）：

- **`lookup?: ItemLookupInput | ItemLookupInput[] | ItemMatcher`**（来自 `ItemLookupProps`）—— 供
  `lookupItem(list, hint)` 使用的匹配字段/规则；**未声明 `lookup` 时 `useItemLookup` 的匹配器列表为空，
  `lookupItem` 会找不到任何项而返回 `undefined`**。
- **`showCleanOption?: boolean`** —— 列表第一项是占位的"清除"选项：`getOptionItemIndex` 会跳过索引 0，
  找不到值时的默认索引也变为 `0`（否则为 `-1`）。
- **`getIcon?: string | Convertor<Vars, IconInput | undefined>`** —— 图标抽取路径或函数，缺省 `it.icon`。
- **`getText?: string | Convertor<Vars, string | undefined>`** —— 文本抽取，缺省 `it.text || it.title`。
- **`getTip?: string | Convertor<Vars, string | undefined>`** —— 提示抽取，缺省 `it.tip`。
- **`getValue?: string | Convertor<Vars, T>`** —— 值抽取，缺省按 `value → id → uniqKey → key` 顺序回退取第一个非空。

## 返回值 API

`useOptionItem(props)` 返回四个抽取器与一组查找函数：

- **`getIcon(vars) / getText(vars) / getTip(vars) / getValue(vars)`** —— 从原始项抽取对应字段（经 `Util.genGetter` 编译路径/函数）。
- **`toOptionItem(vars): OptionItem<T>`** —— 原始项转标准项；本身已是标准项（`isAnyOptionItem`）则原样返回。
- **`getOptionItemIndex(list, value): number`** —— 按值在列表里找索引；找不到返回 `-1`（若开了 `showCleanOption` 则返回 `0`）；匹配时按 `==` 宽松比较，已是标准项的直接取 `.value`。
- **`getRawItemAt(list, index, offset = 0)`** —— 按索引（可带 `offset` 循环偏移）取原始项。精确规则（`use-option-item.ts:108-136`，设 `N = list.length`）：
  - `list` 为空或空列表：返回 `undefined`；
  - `I = index` 越界（`I < 0 || I >= N`）：当 `offset < 0` 时取 `I = Num.scrollIndex(offset, N)`（即 **`offset` 本身对 `N` 取模回绕**，例如 `N=3` 时 `offset=-1` 取最后一项索引 `2`、越界的 `index` 本身被忽略），否则 `I = 0`；
  - `I` 在界内且 `offset != 0`：取 `I = Num.scrollIndex(index + offset, N)`（`index + offset` 对 `N` 回绕）。
- **`getRawItemByVal(list, value)`** —— 按值（`==`）取原始项；`value` 为 `null/undefined` 时返回 `undefined`。
- **`getOptionItemAt(list, index, offset = 0)`** —— 同 `getRawItemAt` 的定位规则，但非空结果经 `toOptionItem` 转成标准项。
- **`getOptionItemByVal(list, value)`** —— 按值（`==`）取标准项（标准项直接比 `.value`）。
- **`lookupItem(list, hint)`** —— 用 `useItemLookup(props).matchers` 逐条匹配器尝试，按「外层匹配器顺序 → 内层列表顺序」返回第一个命中的原始项；`hint` 为空、列表为空或无匹配器时返回 `undefined`。

## 配合使用

- **与字典数据**：输入列表通常来自 `dict.getData()` 的原始项；标准项再交给模板渲染。
- **与 `useOptionsFilter`**：先过过滤器拼出最终列表（含清除项/固定项），再用本 hook 做索引与值定位，见 [use-options-filter](./use-options-filter.md)。

完整可编译调用示例：

```ts
import { useOptionItem } from "@site0/tijs";

const props = { lookup: "*text" }; // "*text" 表示对 text 字段做 contains 匹配
const list = [
  { value: "a", text: "Alpha" },
  { value: "b", text: "Beta" },
  { value: "c", text: "Gamma" },
];
const currentIndex = 0;
const value = "b";
const hintText = "Gam";

const boxItem = useOptionItem<any>(props);

// 键盘下键：把高亮索引向下循环一格（0 + 1 → 1）
const next = boxItem.getRawItemAt(list, currentIndex, 1)?.value; // "b"

// 选中后按值反查标准项
const std = boxItem.getOptionItemByVal(list, value)?.text; // "Beta"

// 输入提示时按 lookup 配置的 text 字段命中一项
const hit = boxItem.lookupItem(list, hintText)?.value; // "c"

if (next !== "b" || std !== "Beta" || hit !== "c") {
  throw new Error("useOptionItem example assertion failed");
}
```

## 注意事项

- **宽松比较 `==`**：值 `1` 与字符串 `"1"` 视为同一项，需要严格相等时在外层先规整。
- **`getValue` 未声明时找不到字段会怎样**：默认回退链 `value/id/uniqKey/key` 全空时得到 `undefined`；自定义 `getValue` 无法推出值时会直接抛错。
- **本文件从 `@site0/tijs` 包出口导入** `useItemLookup`、`isAnyOptionItem` 等，理解实现时注意它消费的是包出口而非相对路径。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-option-item.ts` —— 本 hook 实现。
  - `src/lib/input/combo/use-input-combo-api.ts`、`src/lib/input/box3/_fea/use-box-options-data.ts` —— 消费方。
- **相关文档**
  - 选项列表的过滤与拼装：[use-options-filter](./use-options-filter.md)。
  - 字典标准项与字段映射：[字典模型](../../10.concepts/06-dict-model.md)。
  - 消费方 `TiInputCombo`：[ti-input-combo](../../30.components/input/ti-input-combo.md)。
