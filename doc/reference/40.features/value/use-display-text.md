---
title: use-display-text 显示文本取值
keywords: [hook, useDisplayText, use-display-text, getDisplayText, useRawValue, displayText, 选项文本, PickDisplayText, text|value]
status: draft
---

# `use-display-text` 显示文本取值

## 解决什么问题

字典翻译出来的标准项里同时有 `text`、`value`、`tip` 好几个字段：显示时用哪个？
默认是 `text`，拿不到再退到 `value`；但有些场景想优先显示 `tip`，或者反过来直接显示值。
这个"按优先级从选项对象里挑一个字段当显示文本"的小决定，被抽成了 `useDisplayText`：
它读取 `getDisplayText` / `useRawValue` 两个 Props，编译出一个 `(item) => string` 取值函数。

## 适用组件

按 Props 声明与实际接线分别核对，三者情况并不相同：

- **`TiInput`（box3）等 box3 输入控件** —— `InputBoxProps` 继承 `DisplayTextProps`；box3 API 在
  `src/lib/input/box3/use-ti-input-box3-api.ts:59` 把 `props` 传给 `useDisplayText(props)`，
  `getDisplayText` 与 `useRawValue` 均参与展示计算（展示辅助在 `box3/_fea/get-box-display-text.ts`，
  命中 `boxItem` 时调用 `pickDisplayText(boxItem)`，空 `boxItem` 回退原始输入字符串）。组件文档见
  [ti-input](../../30.components/input/ti-input.md)。
- **`TiInputCombo`** —— `InputComboProps` 继承 `DisplayTextProps`（`src/lib/input/combo/input-combo-types.ts`），
  `use-input-combo-api.ts:50` 把 `props` 传给 `useDisplayText(props)`，`getDisplayText` 与 `useRawValue` 均消费。
  组件文档见 [ti-input-combo](../../30.components/input/ti-input-combo.md)。
- **`TiLabel`** —— 类型上 `LabelProps` 继承 `DisplayTextProps`（`src/lib/tile/label/ti-label-types.ts:66`），
  **但运行时未完整接线**：`src/lib/tile/label/use-label.ts:20-24` 只把 `{ getDisplayText: props.getDisplayText }`
  传给本 hook，**没有传 `useRawValue`**——所以在 `TiLabel` 上配 `useRawValue` 不会改变本 hook 行为
  （类型继承 ≠ 运行时接线）。`TiLabel` 的有字典链路是先对 `props.value` 过值管道得 `v1`，再查
  `getStdItem(v1)`，命中后把 `item.toOptionItem()` 传给本 hook 挑 `getDisplayText` 字段，未命中/无字典显示
  `Str.anyToStr(v1)`（`use-label.ts:47-68`）。`ti-label.md` 中对应 `useRawValue`/`getDisplayText` 描述的修正
  已列入 T-DICT 的组件页移交清单（由 T-TILE 承接），不在本页直接修改组件参考页。组件文档见
  [ti-label](../../30.components/tile/ti-label.md)。

## 输入 Props

`DisplayTextProps`（声明于 `use-display-text.ts`）：

- **`getDisplayText?: string`** —— 取值优先级串，用 `|` 分隔字段名，如 `"text|value"`、`"tip|value|text"`。
- **`useRawValue?: boolean`** —— 为 `true` 且 `getDisplayText` 未声明/为空串时，把优先级串设为 `"value"`。

解析规则（`use-display-text.ts:26-33`）：**`getDisplayText` 非空（真值）时优先于 `useRawValue`**；只有
`getDisplayText` 未声明或为空串 `""` 时，才按 `useRawValue` 决定默认优先级串（`true` → `"value"`，否则
`"text|value"`）。这与 [use-value-box](./use-value-box.md) 里 `useRawValue` 优先的顺序**正好相反**。

## 返回值 API

返回 **`PickDisplayText = (item: Vars) => string`**（`use-display-text.ts:35-47`）：

- 先把优先级串用 `Str.splitIgnoreBlank(getDisplayText, "|")` 拆成非空键数组；对每个 `item` 按键顺序取
  `item[key]`，遇到第一个 `!_.isNil(v)`（即不为 `null` 也不为 `undefined`）的字段就**原样返回该值**——
  虽然 TS 返回类型标的是 `string`，运行时不做字符串转换：若字段值是数字或对象会原样返回它；空字符串 `""`、
  数字 `0`、布尔 `false` 都算有效值直接返回。
- 所有键对应值都为 `null`/`undefined` 时返回空字符串 `""`。

取值函数在 hook 调用时一次性编译好键数组；Props 变化后需重新调用 hook（消费方都放在 `computed` 里）。

## 配合使用

- **与字典翻译结果**：输入通常是 `item.toOptionItem()` 后的普通对象，`text/value/tip/icon` 字段齐备，
  见 [字典模型](../../10.concepts/06-dict-model.md)。
- **与 `useValuePipe` 的搭配顺序**：`useDisplayText` 只负责从对象挑字段；若要再过管道，应在挑字段之后
  对挑出的值调管道函数（注意 `TiLabel` 组件内部实际顺序是管道 → 查字典 → `useDisplayText`，见上节与
  [use-value-pipe](./use-value-pipe.md)）。

独立可运行的典型调用示例：

```ts
import { useDisplayText } from "@site0/tijs";

// 1. 默认 "text|value"
const pickDefault = useDisplayText({});
const t1 = pickDefault({ text: "文本", value: "v1" }); // "文本"
const t2 = pickDefault({ text: "", value: "v1" }); // ""（空串非 nil，原样返回）

// 2. 未声明 getDisplayText 时 useRawValue 生效
const pickRaw = useDisplayText({ useRawValue: true });
const t3 = pickRaw({ text: "文本", value: "v1" }); // "v1"

// 3. 自定义优先级：tip 为空(null)回退 value
const pickPriority = useDisplayText({ getDisplayText: "tip|value|text" });
const t4 = pickPriority({ tip: null, text: "文本", value: "v1" }); // "v1"

// 4. getDisplayText 非空时优先于 useRawValue
const pickBoth = useDisplayText({ getDisplayText: "text", useRawValue: true });
const t5 = pickBoth({ text: "文本", value: "v1" }); // "文本"

if (t1 !== "文本" || t2 !== "" || t3 !== "v1" || t4 !== "v1" || t5 !== "文本") {
  throw new Error("useDisplayText example assertion failed");
}
```

## 注意事项

- **判空用 `_.isNil`**：空字符串 `""` 会被当作有效值返回，不会继续往下一个键回退；而 ValueBox 的
  `getOrPick` 判据是 `!_.isUndefined`（`null` 也不回退），两处回退条件不同。
- **只接受字符串优先级串**：与 `use-value-box` 同名 Props（`string | 函数`）不同，本 hook 不能传函数；
  运行时返回值也不强制转字符串。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-display-text.ts` —— 本 hook 实现。
  - `src/lib/input/combo/use-input-combo-api.ts`、`src/lib/input/box3/use-ti-input-box3-api.ts`、`src/lib/tile/label/use-label.ts` —— 消费方。
- **相关文档**
  - ValueBox 层的同名 Props（`useRawValue` 优先、`getOrPick` 判据）：[use-value-box](./use-value-box.md)。
  - 展示前文本加工：[use-value-pipe](./use-value-pipe.md)。
  - 消费方组件：[ti-input](../../30.components/input/ti-input.md)、[ti-input-combo](../../30.components/input/ti-input-combo.md)、[ti-label](../../30.components/tile/ti-label.md)。
