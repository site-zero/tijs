---
title: use-field-serializer 字段值序列化
keywords: [hook, useFieldSerializer, use-field-serializer, prepareFieldValue, serializer, defaultAs, emptyAs, getFieldConvertor]
status: draft
---

# `use-field-serializer` 字段值序列化

## 解决什么问题

字段值从"控件里输入的形态"落到"要存进数据模型的形态"，中间常要过几道转换：空字符串要
落成 `null`，无值要给默认值，数字字段要按精度规整，最后再跑一段自定义序列化函数。

每个字段都写一遍"无值/空值兜底 + 类型转换 + 自定义函数"会重复，`useFieldSerializer`
把它压成一个函数 `prepareFieldValue`。**定位：这是一个独立低层 hook，由调用方逐值调用**。
`useFieldChange` 在发通知前也会做字段值规整，但它内联了自己的分支逻辑，**并不是调用本 hook**，
两者规则有差异（见下文「与字段编译链的区别」）。

## 输入 Props

签名：`useFieldSerializer(props: FieldSerializerProps)`。

`FieldSerializerProps` 是 `Field` 的子集（`Pick<Field, 'name' | 'type' | 'defaultAs' | 'emptyAs' | 'serializer'>`）：

- **`name: FieldName`（TS 类型必填）** —— 字段名，作为自定义 `serializer` 的第三个参数传入。
- **`type: FieldValueType`（TS 类型必填）** —— 字段类型，用于取内置转换器。运行时实现里写了
  `type || 'String'`，运行期缺省会按 `'String'` 容错，但公开类型签名中 `type` 必填，TS 调用不可省略。
- **`defaultAs?: any`** —— 值为 `nil`（`undefined / null`）时的兜底值；哨兵 `'~~undefined~~'`
  会先被翻译成真正的 `undefined`。
- **`emptyAs?: any`** —— 值"空"（值为非 nil 且 Lodash `_.isEmpty(val)` 为真：`''`、`[]`、`{}`
  以及 `false`、`0`、`Date`、正则 `/re/` 都会被 `_.isEmpty` 判为真，**不做类型排除**）时的兜底值；
  同样支持 `'~~undefined~~'` 哨兵。非 nil 空值取 `emptyAs ?? defaultAs`。
- **`serializer?: FuncA2`** —— 自定义序列化函数 `(val, data, name) => any`，在内置类型
  `serialize` 之后执行；只要函数存在就会被调用（**即使传入它的 `val` 已是 `undefined`/`null` 也会调用**）。

## 返回值 API

签名：`const fs = useFieldSerializer(props)`，方法为 `fs.prepareFieldValue(val, data)`。

- **`prepareFieldValue(val, data)`** —— 按固定顺序加工：
  1. 先把 `defaultAs` / `emptyAs` 中的 `'~~undefined~~'` 转成真正的 `undefined`；
  2. `_.isNil(val)`（`null`/`undefined`）→ `val = defaultAs`；否则 `_.isEmpty(val)` →
     `val = emptyAs ?? defaultAs`；
  3. 若此时 `val` **非 nil**（含兜底替换出来的非 nil 值）→ 执行
     `getFieldConvertor(type || 'String').serialize(val)`；
  4. 若声明了 `serializer` → 执行 `serializer(val, data, name)`（**第 3 步后 `val` 是
     `undefined`/`null` 时也会执行这一步**）。

## 配合使用

- **逐值独立转换**：适合在业务代码里单独把某个值按字段转换规则处理，不需要挂进表单流水线。
- **与 `useFieldChange` / 字段编译链**：`useFieldChange` 的规整是它的内联实现（只在 `field.serializer`
  存在时触发、排除布尔/数字/日期/正则的 `emptyAs`、替换值不再过 `serializer`），二者口径**不同**，
  详见下方对照小节与 [use-field-change](./use-field-change.md)。
- **与反序列化**：[use-field-tranformer](./use-field-tranformer.md) 负责把存储值读出来，
  本 hook 负责把输入值写进去，二者共用 `getFieldConvertor`。

典型调用片段（`emptyAs: '~~undefined~~'` 哨兵让空数组落成 `undefined`）：

```ts
import { useFieldSerializer } from '@site0/tijs';

const fs = useFieldSerializer({
  name: 'tags',
  type: 'Array',
  emptyAs: '~~undefined~~', // 空数组落成 undefined
});

const rowData = { tags: [] as string[] };
const stored = fs.prepareFieldValue([], rowData); // => undefined
void stored;
```

## 与字段编译链的区别

字段值转换在 TiJS 里有三条路径，选型时先看你在哪一层工作（选型入口见
[任务索引 2.4](../../TASK-INDEX.md)）：

- **触发门槛**：
  - 本独立 hook：调用 `prepareFieldValue` 就执行转换。
  - 低层 `useFieldChange`（直接传原始字段对象）：**仅当 `field.serializer` 存在时**才进规整块，
    `field.serializer` 不存在时 `defaultAs` / `emptyAs` 也不执行。
  - 字段编译链（`TiForm` / `TiGridFields` 的 `buildGridFields` 与 `TiTable` 的 `build-table-column.ts`）：
    `fld.serializer` 由 `parseFieldConverter` 编译，**恒为函数**（有自定义用自定义，否则用内置
    `serialize`），因此字段链里 `if (field.serializer)` 恒进；主字段规整由 `use-field-change.ts`
    内联实现，由 `parseFieldConverter` 把 `serializer` 编译成包装后的函数。
- **`defaultAs` 与 `emptyAs` 的取值差异**：
  - 本独立 hook：nil 取 `defaultAs`（未给则 `undefined`）；非 nil 且 `_.isEmpty(val)` 为真（含
    `false`/`0`/日期/正则）取 `emptyAs ?? defaultAs`。
  - 字段变更内联规整：nil 且 `defaultAs` 非 `undefined` 时取 `defaultAs`；非 nil 空值还要求**排除
    布尔/数字/日期/正则**且 `emptyAs` 非 `undefined` 时取 `field.emptyAs`（不回落 `defaultAs`）。
    字段编译链会把 `defaultAs ?? null` / `emptyAs ?? null` 写进字段，因此编译后两者恒非 `undefined`。
- **替换值是否再过序列化**：本独立 hook **会**——非 nil 的 default/empty 兜底值继续过内置
  `serialize`，再过自定义 `serializer`；字段链（内联三分支 `if / else if / else`）**不会**——
  default / empty 分支与 `else { field.serializer(...) }` 互斥，替换值直接保留。
- **内置与自定义 converter 的关系（`parseFieldConverter`）**：字段编译链和读取链的 `transformer`
  都由 `parseFieldConverter`（`lib-type-fields`）编译——**提供自定义 `serializer` / `transformer`
  时直接替代内置转换器，不是先内置再自定义**（自定义函数经包装后以 `(val, data, name)` 调用）；
  只有未提供自定义函数时才用内置 `getFieldConvertor(type).serialize/transform`（此时可带
  `typeSerializeOptions` / `typeTransformOptions`）。而本独立 serializer hook 是「内置后自定义」。
- **联动字段完全不经过**：`linkFields` 返回的联动改动在 `applyFieldChange` 里直接采用原值，
  既不校验，也不走 `serializer`、`defaultAs` 或 `emptyAs`（见
  [use-field-change](./use-field-change.md) 与 [use-field-tranformer 字段链对照](./use-field-tranformer.md)）。

字段项 `FieldRefer` 配置示例（`TiForm` / `TiGridFields` 的 `fields` 接收，自定义 `serializer` 替代内置）：

```ts
import type { FieldRefer } from '@site0/tijs';

// TiForm / TiGridFields 字段项：serializer 走 parseFieldConverter，
// 一旦提供自定义 serializer 就替代内置序列化器（不是先内置再自定义）。
const formFields: FieldRefer[] = [
  {
    name: 'amount',
    title: '金额',
    type: 'Integer',
    defaultAs: 0,
    emptyAs: null,
    serializer: (val: any) => (val === '' || val == null ? 0 : Math.round(Number(val))),
  },
];
void formFields;
```

## 注意事项

- **重要行为警告：`_.isEmpty` 会把 `false` 和 `0` 当空**：在本独立 hook 中，如果不提供 `emptyAs` /
  `defaultAs`，传 `false` 或 `0` 会因 `_.isEmpty` 为真而被兜底成 `undefined`（`prepareFieldValue(false, {})`
  与 `prepareFieldValue(0, {})` 均返回 `undefined`；`new Date()` 配 `emptyAs: 'E'` 会返回 `'E'`）。
  若希望布尔/数字原样保留，不要在无对应空值语义的场景误用本 hook 处理它们，或给合适的 `emptyAs` /
  `serializer` 自行处理。
- **`'~~undefined~~'` 是库内约定的哨兵串**，不是普通字符串；想真的存这个串要绕开。配合字段链
  或独立 hook 时，`'~~undefined~~'` 同样先被转成真正的 `undefined`（字段链内联分支也会转换它）。
- **内置类型转换来自 `getFieldConvertor`**，具体每种 `FieldValueType` 的 `serialize` 行为
  以源码 `lib-type-fields` 为准；`name`、`type` 在 TS 类型上必填，不要因运行时有 `'String'` 回退而省略。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/field/use-field-serializer.ts` —— 本 hook 实现。
- **相关文档**
  - 读取方向的反序列化（字段编译链差异见对方页对照小节）：[use-field-tranformer](./use-field-tranformer.md)。
  - 字段变更链的内联规整：[use-field-change](./use-field-change.md)。
  - 按任务找入口（字段值转换选型）：[任务索引](../../TASK-INDEX.md)。
