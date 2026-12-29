---
title: use-field-tranformer 字段值反序列化
keywords: [hook, useFieldTransformer, use-field-tranformer, getFieldValue, transformer, 字段读取, getFieldConvertor]
status: draft
---

# `use-field-tranformer` 字段值反序列化

> 文件名是 `use-field-tranformer.ts`（`tranformer` 少了一个 `r`），而导出的函数名是拼写完整的
> `useFieldTransformer`；barrel 按文件名 `./use-field-tranformer` 转发。字段 Props 名也是拼写完整的
> `transformer`，只有本文件名/文档文件名拼作 `tranformer`。

## 解决什么问题

与 [use-field-serializer](./use-field-serializer.md) 相反方向：把存储在整行数据里的原始值
"读出来"喂给字段。读的时候要分两种取法——单个字段按路径取值，对象型字段（如
`[start, end]`）要把整行里若干键挑成一个子对象——取到后还要按字段类型做反序列化，
再跑自定义 `transformer`。

`useFieldTransformer` 把"从 `data` 里取字段值并转换"这一步压成一个函数 `getFieldValue`。
**定位：这是一个独立低层 hook**；字段项（`TiForm` / `TiGridFields` / `TiTable`）上的 `transformer`
走的是字段编译链，规则与本独立 hook 不同（见下文对照）。

## 输入 Props

签名：`useFieldTransformer(props: FieldTransformerProps)`。

`FieldTransformerProps` 是 `Field` 的子集（`Pick<Field, 'name' | 'type' | 'transformer'>`）：

- **`name: FieldName`（TS 类型必填）** —— 字段名。为字符串时按路径 `_.get(data, name)` 取值；
  为数组时按 `_.pick(data, name)` 取子对象。
- **`type: FieldValueType`（TS 类型必填）** —— 字段类型。实现里用 `type || 'String'` 取内置转换器，
  运行期缺省会按 `'String'` 处理，但不能据此在 TS 里省略 `type`。
- **`transformer?: (val, data, name) => any`** —— 自定义反序列化函数，在内置 `transform` 之后执行
  （限**非 nil 输入值**走内置转换；自定义 `transformer` 本身**无论当前值是否 `nil` 都会调用**）。

## 返回值 API

签名：`const ft = useFieldTransformer(props)`，方法为 `ft.getFieldValue(data)`。

- **`getFieldValue(data)`** —— 固定顺序：
  1. 按 `name` 形态从 `data` 取值（字符串路径 `_.get` 或数组 `_.pick`）；
  2. 仅当取到的 `val` **非 nil** 时，按 `type || 'String'` 取 `getFieldConvertor` 的 `transform(val)`
     做反序列化（**此调用不传 `typeTransformOptions`**）；
  3. 若声明了 `transformer`，执行 `transformer(val, data, name)`（`val` 为 `nil` 时也调用）。

返回类型标注为 `Convertor<Vars, any>`，即一个接收 `Vars`、返回字段值的函数。下面示例里
`type: 'Object'` 的内置 `transform` 对普通对象原样返回，故 `range` 为 `{ from: 1, to: 10 }`：

```ts
import { useFieldTransformer } from '@site0/tijs';

// 对象型字段：把 [from, to] 两个键拼成一个区间对象读出来
const ft = useFieldTransformer({ name: ['from', 'to'], type: 'Object' });
const range = ft.getFieldValue({ from: 1, to: 10 }); // => { from: 1, to: 10 }
void range;
```

## 配合使用

- **与序列化成对出现**：`transformer` 负责读、`serializer` 负责写，常成对声明在同一个
  字段定义上（例如 `fldInputDateRange` 用 `str` 前缀往返转换）。
- **与字段注册**：字段定义来自 [field 概述](./field-overview.md) 的标准字段集。独立 hook 在
  业务代码里直接调用；把 `transformer` 写进表单/表格字段项时走下方字段编译链。

## 字段配置用法（字段编译链）

把 `transformer` 写在 `TiForm` / `TiGridFields` 的 `FieldRefer` 字段项（或 `TiTable` 列定义）上时，
`buildGridFields` / `build-table-column.ts` 通过 `parseFieldConverter` 编译它：

- **自定义替代内置（不是先内置再自定义）**：`parseFieldConverter` 遇到自定义 `transformer`
  就返回包装后的自定义函数，**直接替代**内置 `getFieldConvertor(type).transform`（自定义函数
  会收到 `(val, data, name)` 调用参数，配置里的 `transformArgs` / 部分参数选项参与包装调用）；
  只有未提供自定义 `transformer` 时才用内置转换器（可带 `typeTransformOptions`）。
- **渲染读取调用点**：字段项渲染在 `GFItField.vue` 中把当前值 `$field.value` 传给编译后的
  `props.transformer(val, ctx, props.name)`（`ctx` 为行数据上下文，`props.name` 为字段名）。

下面示例里自定义 `transformer` 把读出的值放大 100 倍（若是内置 Integer 转换后再自定义则结果会不同）：

```ts
import type { FieldRefer } from '@site0/tijs';

// TiForm / TiGridFields / TiTable 字段项：自定义 transformer 同样替代内置 transform
const formFields: FieldRefer[] = [
  {
    name: 'amount',
    title: '金额',
    type: 'Integer',
    transformer: (val: any) => (val == null ? null : Number(val) * 100),
  },
];
void formFields;
```

注意 `type` 字段在这类字段配置里主要用于「未写自定义 `transformer` 时选哪个内置转换器」以及字段
本身的类型声明；一旦给了自定义 `transformer`，内置转换即被替代。

## 注意事项

- **分链理解转换顺序，不要跨链推广**：
  - **本独立 hook 内**：非 nil 值先跑内置 `getFieldConvertor(type || 'String').transform(val)`
    （不传 `typeTransformOptions`），随后若声明了 `transformer` 再执行 `transformer(val, data, name)`；
    自定义函数在取到的值是 `nil`（未命中路径、字段缺失）时**也会收到调用**。
  - **字段编译链（`TiForm` / `TiGridFields` / `TiTable`）不同**：字段项的 `transformer` 经
    `parseFieldConverter` 编译——**提供自定义 `transformer` 时直接替代内置 `transform`**，未提供时
    才用内置 `getFieldConvertor(type).transform`（可带 `typeTransformOptions`）。内置与自定义
    `serializer` 的同样差异见 [use-field-serializer 与字段编译链的区别](./use-field-serializer.md)。
- **独立 hook 的输入参数 `data` 是整个行对象**：字符串 `name` 按路径 `_.get` 取值，因此测单值转换
  时要传 `{ 字段名: 值 }` 而不是裸值；`name` 为数组时返回的是 `_.pick` 挑出来的子对象，不是单值，
  对象型字段（如 `TiInputNumUnit`、区间）走这条分支。
- **`type` 与 `name` 在 TS 类型上均必填**：运行时 `type || 'String'` 回退不改变公开类型签名。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/field/use-field-tranformer.ts` —— 本 hook 实现（文件名照源码拼写）。
- **相关文档**
  - 写入方向的序列化（字段编译链差异见对方页对照小节）：[use-field-serializer](./use-field-serializer.md)。
  - 字段定义从哪来：[field 概述](./field-overview.md)。
  - 按任务找入口（字段值转换选型）：[任务索引](../../TASK-INDEX.md)。
