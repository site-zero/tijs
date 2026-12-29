---
title: use-dict 字典实例构建器
keywords: [hook, useDict, use-dict, DictProps, dict, 字典, getText, getIcon, TiLabel, TiLabelTags, TiDropTag, TiMultiDroplist]
status: draft
---

# `use-dict` 字典实例构建器

## 解决什么问题

`useOptions` 面向"选项字典 + `mustInOptions` 入参约定"场景：字段名带 `getOption*`，返回 `{ dict }`
包装。但展示型与动作型组件——`TiLabel`、`TiLabelTags`、`TiDropTag`、`TiMultiDroplist`、box3 输入链——
只需要一个能查文本/图标的字典实例本身，字段映射也习惯用 `getText/getIcon` 这种更短的名字。

`useDict` 就是给这类场景用的精简构建器：吃 `DictProps`，**直接返回 `TiDict` 实例**（而不是
`{ dict }`）。三种 `options` 形态（静态数组、`DictSetup` 运行时配置、字典名）的解析分支与 `useOptions`
基本一致，但字段映射参数名不同。

## 适用组件

按源码调用点核对的真实消费方：

- **`TiLabel`** —— `TiLabel.vue:29` 调用 `useDict(props)`（`LabelProps` 继承 `DictProps`）。组件文档见 [ti-label](../../30.components/tile/ti-label.md)。
- **`TiLabelTags`** —— `TiLabelTags.vue:32` 调用 `useDict(props)`。组件文档见 [ti-label-tags](../../30.components/tile/ti-label-tags.md)。
- **`TiDropTag`** —— `use-drop-tag-api.ts:33` 调用 `useDict(props)`。组件文档见 [ti-drop-tag](../../30.components/action/ti-drop-tag.md)。
- **`TiMultiDroplist`** —— `use-multi-droplist-api.ts:42` 调用 `useDict(props)`。组件文档见 [ti-multi-droplist](../../30.components/input/ti-multi-droplist.md)。
- **box3 输入链（`TiInput` 等）** —— `use-ti-input-box3-api.ts:61` 调用 `useDict(props)`（`InputBoxProps`
  继承 `DictProps`）。组件文档见 [ti-input](../../30.components/input/ti-input.md)。

## 输入 Props

`DictProps`（声明于 `use-dict.ts`）：

- **`options?: DictInput`** —— 类型标注为 `string | DictName | Vars[]`；实现里同时支持 `DictSetup` 对象（见注意事项）。
- **`dictVars?: Vars`** —— 动态字典上下文变量。
- **`getIcon?: string | Convertor<Vars, IconInput | undefined>`** —— 图标抽取路径或函数。
- **`getText?: string | Convertor<Vars, string | undefined>`** —— 文本抽取规则。
- **`getTip?: string | Convertor<Vars, string | undefined>`** —— 提示抽取规则。
- **`getValue?: string | ((item: Vars, index: number) => any)`** —— 值抽取规则。

**字段映射覆盖范围**：`getIcon/getText/getTip/getValue` **只在 `options` 为原始数组分支生效**
（`use-dict.ts:46-55` 传给 `makeDictOptions` 的 `icon/text/tip/value`）；当 `options` 为 `DictSetup` 对象时走
`makeDictOptions(options)`（`:58-61`），以 `DictSetup` 自己的 `icon/text/tip/value` 为准，这四个 `get*` 字段被忽略。

## 返回值 API

`useDict(props)` 同步直接返回 **`TiDict | undefined`**：

- **`TiDict` 实例** —— 可直接调 `getData / getItem / getText / queryData / toStdItem` 等方法（接口见 [字典模型](../../10.concepts/06-dict-model.md)）。
  注意 `getText/getTip/getIcon` 是异步方法返回 `Promise<string>`，内部走 `checkItem`，**未命中会 reject 字符串**
  `'Item NoExists: ' + val`——所以调用 `getText` 必须 `await` 并做好未命中兜底（或先用 `getItem`/`getStdItem` 判空）。
- **`undefined`** —— 未声明 `options`（falsy），或动态字典从 `dictVars` 取不到上下文键时返回（不抛错）。

构建分支（`use-dict.ts:44-94`）：数组 → `makeDictOptions({...})` 后 `createDict`（匿名独立实例）；
`DictSetup` → `makeDictOptions(options)` 后 `createDict`；字符串/DictName → 去 `#`/`@Dict:` 前缀并
`explainDictName`；动态字典缺键（含空串、`0`、`false`）返回 `undefined`，静态字典走 `checkDict`（未注册抛 `Error`）。

## 配合使用

- **与 `useOptions` 的取舍**：要 `OptionsProps.getOption*` 字段名或 `{ dict }` 包装用 [use-options](./use-options.md)；
  要直接拿字典实例与 `getText/getIcon` 短字段名用本 hook。`mustInOptions` 两个构建器都不消费——其约束效果取决于
  上层消费链，对照见 [字典模型 · 各链 `mustInOptions` 对照主表](../../10.concepts/06-dict-model.md)。
- **与 `useValuePipe`（以 `TiLabel` 真实顺序为准）**：`TiLabel` 不是先 `dict.getText` 再过管道，而是先对
  `props.value` 过 `_pipe` 得 `v1`，再用 `v1` 调 `dict.getStdItem(v1)` 查字典，命中后用 `useDisplayText` 从
  `item.toOptionItem()` 挑显示文本（`src/lib/tile/label/use-label.ts:47-63`）。
- **与 `useValueTranslator`**：`#字典名` 形态的文本翻译器是另一类轻量门面，见 [use-value-translator](../value/use-value-translator.md)。

完整可编译示例（数组字典构建 + 异步 `getText`）：

```ts
import { useDict } from "@site0/tijs";

async function main() {
  const dict = useDict({
    options: [
      { id: "a", label: "Alpha" },
      { id: "b", label: "Beta" },
    ],
    getValue: "id",
    getText: "label",
  });

  const value = "b";
  const text = await dict?.getText(value); // "Beta"

  // 用 getStdItem 先做命中判空更稳妥（未命中返回 undefined，不 reject）
  const std = await dict?.getStdItem(value); // DictItem { value: "b", text: "Beta", ... }

  if (text !== "Beta" || std?.text !== "Beta") {
    throw new Error("useDict example assertion failed");
  }
}

void main();
```

## 注意事项

- **类型与实现的小出入**：`DictInput` 类型标注为 `string | DictName | Vars[]`，未列 `DictSetup`；但实现里
  `isDictSetup(options)` 分支真实存在，运行时传 `DictSetup` 对象可以工作。不过在 **strict TS** 下直接把
  `{ data: [...] }` 字面量赋给 `DictProps.options` 会报类型不匹配错误——因此业务代码（以及上面的可编译示例）
  建议传类型合法的**数组或字典名**；确需在 TS 中传 `DictSetup` 时，用 `useOptions`（其 `OptionsInput` 已显式
  包含 `DictSetup`）或在调用方自行处理类型断言。
- **动态字典缺键返回 `undefined`**，静态字典未注册则 `checkDict` 抛 `Error`——两种缺失行为不同，外层都建议判空。
- **没有 `mustInOptions`**：本 hook 不做值约束；未命中值在 `getItem`/`getStdItem` 下返回 `undefined`，在
  `getText` 下会 reject 字符串，由调用组件自行兜底。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-dict.ts` —— 本 hook 实现。
- **相关文档**
  - 字典数据模型与字典名写法：[字典模型](../../10.concepts/06-dict-model.md)。
  - 返回 `{ dict }` 包装与 `getOption*` 字段的构建器：[use-options](./use-options.md)。
  - 消费方组件：[ti-label](../../30.components/tile/ti-label.md)、[ti-label-tags](../../30.components/tile/ti-label-tags.md)、[ti-drop-tag](../../30.components/action/ti-drop-tag.md)、[ti-multi-droplist](../../30.components/input/ti-multi-droplist.md)、[ti-input](../../30.components/input/ti-input.md)。
