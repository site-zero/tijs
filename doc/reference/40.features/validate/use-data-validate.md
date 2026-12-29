---
title: use-data-validate 整行数据校验
keywords: [hook, useDataValidate, use-data-validate, validateChange, validateData, ValidateOptions, okAs, minLen, maxLen, required]
status: draft
---

# `use-data-validate` 整行数据校验

## 解决什么问题

提交一个表单对象前，要逐字段检查：必选是不是空、长度是否在 `minLen/maxLen` 内、自定义
校验规则过不过；并且要支持两种时机——只校验本次改动的几个键（输入过程中），或一次性校验
整行（提交前）。校验通过时怎么记结果也有讲究：增量场景下错误修好后要把旧错误抹掉，全量
场景下又不想给每个字段都写一条 `ok`。

`useDataValidate` 把"字段引用列表 → 编译成可校验字段 → 按改动/按整行执行校验"固定下来，
输出一个 `{ [uniqKey]: FieldStatus | null }` 的状态表。**本 hook 只做无状态状态表计算，不自己
存行错误**；按行存错误交给 [use-validate-results](./use-validate-results.md)。它是独立数据校验链，
`TiForm` 字段变更时不会自动调用它。

## 输入 Props

签名：`useDataValidate(props: DataValidationProps)`。

- **`props: DataValidationProps`**：
  - **`fields?: ValidatableFieldRefer[]`** —— 待校验字段引用列表；元素可为字符串键、
    `[键, 覆盖 | 转换函数]` 元组或完整 `ValidatableField` 对象。两个必要前置：
    1. **字符串/元组引用固定从默认字段集 `useObjFields()` 解析**（`useDataValidate` 不支持传
       `fieldSetName` 自定义集名参数）。若字段尚未注册到默认集，`getField` 会**同步抛错**——
       需先用 `useObjFields().setField(key, fieldDef)` 注册到默认集（用带业务命名空间的键名，避免
       重复注册 warn），或者直接写自带 `name/type/title` 的**完整字段对象**（不查字段集）。
    2. **`minLen/maxLen` 的保留差异**：`minLen/maxLen` 是 `ValidatableField` 的属性，但字符串/元组
       引用要经过 `_to_validatable_field`（只挑固定字段，不复制长度约束），会丢掉注册字段上的
       `minLen/maxLen`。想带长度约束请在**元组覆盖对象里显式给 `minLen/maxLen`**（或函数返回值里给），
       或写**完整字段对象**。三形态对照见 [validate 概述](./validate-overview.md)。

校验执行时的选项 `ValidateOptions`（调用 `validateChange / validateData` 时传）：

- **`checkRequired?: boolean`** —— 默认不传（falsy）。**只作用于 nil/空串（`null`、`undefined`、
  `''`）分支**：为真时才检查 `fld.isRequired`（若字段非必填则走 `__set_ok`）；**为 falsy 时
  空值字段直接 `return`，既不查长度也不写任何 `okAs` 状态**。非空字段不查必填（即使 `required: true`
  且 `checkRequired: true` 也只在空值分支查必填）。
- **`okAs?: 'null' | 'ignore' | 'ok'`** —— 默认未传（不写通过状态，效果同 `'ignore'` 不产出键）。
  `__set_ok` **只在两处「通过」分支被调用**：
  1. 空值（nil/`''`）分支里 `checkRequired` 为真且字段**非必填**时；
  2. 存在 `fld.validate`（由 `validation` 规则编译出）且校验结果 `type` 为 `'OK'` 时（含自定义
     validator 返回 `undefined` 被 `?? { type: 'OK' }` 视作 OK 的情况）。

  `'null'` 写 `status[key] = null`，`'ok'` 写 `status[key] = { type: 'ok' }`，`'ignore'`/未传不写。
  **明确：仅长度约束通过（有 `minLen/maxLen` 但没有 `validation` 规则，即 `field.validate` 为
  `undefined`）不产出任何条目**——所以 `{ age: 40 }` 配 `minLen: 1` 时返回 `{}`，不会写
  `{ age: null }` 或 `{ age: { type: 'ok' } }`。
- **`checkHidden?: boolean`** —— 隐藏字段是否也校验，默认 `false`（`false` 时隐藏字段直接跳过、不产键）。
- **`checkDisabled?: boolean`** —— 禁用字段是否也校验，默认 `false`。**`readonly` 字段在编译期已被
  强制 `isDisabled = () => true`**，因此默认同样跳过 `readonly` 字段（除非传 `checkDisabled: true`）。

## 返回值 API

返回 `DataValidation` 对象，含下列属性与方法（`DataValidation = ReturnType<typeof useDataValidate>`）：

- **`getField(key: string): DataValidatableField | undefined`** —— 按字段 `uniqKey` 取编译后的
  字段；找不到返回 `undefined`。字段上可有 `validate`（当 `validation` 非空编译得出）与
  `invalidChars?: (value) => string[]`（当规则声明了非法字符提取器时存在）。
- **`_field_list: DataValidatableField[]`** / **`_field_map: Map<string, DataValidatableField>`** ——
  内部字段列表与映射。`_field_map` 的键是 `uniqKey`（由 `makeFieldUniqKey([], field.name, field.uniqKey)`
  得出：显式 `uniqKey` 优先，否则取 `name`），**同 `uniqKey` 后写覆盖 map 条目，但 `_field_list`
  仍保留全部条目**；外部查询建议用 `getField`。
- **`validateChange(delta, data, options?): Promise<Record<string, FieldStatus | null>>`** ——
  遍历 `Object.keys(delta)`（`_.keys(delta)`），用**该 delta 键**去 `_field_map` 查字段、值取
  `delta[key]`（不走 `getFieldValue` 路径）：所以 **delta 的键必须等于编译后的 `uniqKey`**，字段名
  或嵌套路径字段若 `uniqKey` 与 `name` 不同，按 `name` 传 delta 键会匹配不到而直接跳过。键不在
  `_field_map` 中时也直接跳过。
- **`validateData(data, options?): Promise<Record<string, FieldStatus | null>>`** —— 遍历全部
  `_field_list`（同 `uniqKey` 的多条都会跑并写同一结果键），用 `getFieldValue(fld.name, data)`
  按字段 `name` 取值，以 `fld.uniqKey` 写结果键；返回与 `validateChange` 相同形态的状态表。
- **`toCSV(): string`** —— 把字段名/标题/原始校验配置（`srcValidation`）导成 CSV 文本，便于调试。

状态值的类型为 `FieldStatus | null`：失败写 `{ type: 'error', text: ... }`（`type` 是小写/标准
`'error'` 字面量），`okAs: 'ok'` 通过写 `{ type: 'ok' }`（小写 `'ok'`），`okAs: 'null'` 通过写 `null`。

## 校验规则执行顺序

`validateChange` 与 `validateData` 对每个字段调用同一套内部流程，按源码顺序精确如下：

1. **可见/禁用过滤**：`!options.checkDisabled && fld.isDisabled(data)` 为真直接 return（不产键）；
   `!options.checkHidden && fld.isHidden(data)` 为真直接 return（不产键）。
2. **空值分支（`_.isNil(val) || val === ''`，即 `null`、`undefined`、`''`）**：
   - 若 `!options.checkRequired`（falsy）→ 立即 return，既不查长度/自定义规则也不写 `okAs`；
   - 若 `fld.isRequired && fld.isRequired(data)` 为真 → 写 `{ type: 'error', text: \`Field '\${title}' is required\` }`；
   - 否则（字段非必填）→ 调 `__set_ok()`（按 `okAs` 写 `null` / `{ type: 'ok' }` 或不写），然后 return。
   空值字段在这里就结束，**不进入后面的长度与自定义校验**。
3. **长度检查（仅非空值）**：若 `fld.minLen || fld.maxLen` 为真（**`0` 是假值会跳过长度检查**），
   令 `s = \`${val}\``（模板字符串字符串化）测 `s.length`：
   - 若 `fld.minLen`（真值）且 `s.length < fld.minLen` → 写
     `{ type: 'error', text: "Field '<title>' value too short, it should be at least N characters" }` 并 return；
   - 若 `fld.maxLen`（真值）且 `s.length > fld.maxLen` → 写
     `{ type: 'error', text: "Field '<title>' value too long, it should be at most N characters" }` 并 return。
4. **自定义校验（仅 `fld.validate` 存在时）**：`re = (await fld.validate(val, fld, data)) ?? { type: 'OK' }`。
   - `re.type === 'OK'` → 调 `__set_ok()`（仅长度约束通过而无 `fld.validate` 时不会走到这里，故不产条目）；
   - 否则 → 写 `{ type: 'error', text: [\`Field '\${title}' Invalid\`, re.message].join(': ') }`
     （当 `re.message` 缺省时，`.join(': ')` 会拼出带尾随 `': '` 的文案）。

`title` 取 `Util.selectValue(data, fld.title)`。无 `fld.validate` 时第 4 步直接结束、不产状态键。

## 配合使用

- **按任务选链（不要与 `TiForm` 字段项混用）**：如果要在 `TiForm` 字段值变更时校验，或只用字段项
  的 `required` / `validation` 规则，先看 [任务索引 3.5](../../TASK-INDEX.md) 区分「字段变更时校验
  （`TiForm`/`TiGridFields` 字段链）」与本「`useDataValidate` 独立链」。**本 hook 不会在 `TiForm`
  字段项里自动执行**；`TiForm` 字段项也不会执行 `minLen/maxLen` 属性（字段链若确需变更时查长度，
  只能 opt-in 写进 `validation` 自定义函数规则）。
- **与字段集**：字符串/元组引用固定通过默认集 `useObjFields()` 取定义（须先 `setField`），见
  [field 概述](../field/field-overview.md)。
- **与校验器编译**：`field.validate` 由 [use-field-validate](./use-field-validate.md) 的
  `buildFieldValidatorGroup` 生成（支持正则/字符串、`#字典名`、`@全局规则名`、函数、对象）。
- **与结果收集**：[use-validate-results](./use-validate-results.md) 按数据行 `id` 存放本
  hook 产出的状态表（`validate` 恒传 `{ checkRequired: true }`；`validateDelta` 默认传
  `{ checkRequired: true, okAs: 'null', ...options }`）。

典型调用片段（H16 修正版：先 `setField` 注册到默认集，元组覆盖里带 `minLen` 与 `validation`）：

```ts
import { useObjFields, useDataValidate } from '@site0/tijs';

// 前置：useDataValidate 内部固定 useObjFields()（默认字段集）。
// 默认标准字段没有 name / age，先用 setField 注册到默认集（同名会 warn 并覆盖，按业务命名空间取名）。
const ofs = useObjFields();
ofs.setField('demo_name', { name: 'demo_name', title: '姓名', type: 'String', required: true });
ofs.setField('demo_age', { name: 'demo_age', title: '年龄', type: 'Number' });

const dv = useDataValidate({
  fields: [
    '*demo_name',
    ['demo_age', { minLen: 1, validation: /^[0-9]+$/ }], // 元组覆盖可带 minLen/maxLen；带 validation 才会走 field.validate
  ],
});
const rowData = { demo_name: 'Tom', demo_age: 40 };

// 输入过程中：只校验 delta 里出现的键（键须等于编译后 uniqKey）；有 validation 且通过时 okAs:'null' 写 { demo_age: null }
const st = await dv.validateChange({ demo_age: 40 }, rowData, { checkRequired: true, okAs: 'null' });
// st => { demo_age: null }（若该字段只有 minLen 而无 validation，长度通过则返回 {}）

// 提交前：整行全量校验
const all = await dv.validateData(rowData, { checkRequired: true });
void st;
void all;
```

上例中 `demo_age: 40` 字符串化为 `'40'`（长度 2 ≥ `minLen: 1`）且匹配 `/^[0-9]+$/`，规则返回 OK，
因此 `st` 在 `okAs: 'null'` 下为 `{ demo_age: null }`（调用方可据此抹掉 `demo_age` 的旧错误）；而
`demo_name: 'Tom'` 虽有 `required: true` 但非空，`validateData` 未传 `okAs`（且不写 `okAs` 默认行为），
非空字段也不触发必填分支，最终 `all` 为 `{}`。

### okAs 分支对照

下面并排对照「仅 `minLen` 无规则」与「`minLen` + `validation` 规则」两个字段，以及 `checkRequired: false`
时的空值分支：

```ts
import { useDataValidate } from '@site0/tijs';

// 完整字段对象无需注册字段集；type 与 title 在 ValidatableField 类型中为必填
const dv = useDataValidate({
  fields: [
    { name: 'lenOnly', type: 'String', title: '仅长度', minLen: 2 },
    { name: 'withRule', type: 'String', title: '带规则', minLen: 2, validation: /^[a-z]+$/ },
  ],
});
const row = { lenOnly: 'abcd', withRule: 'abcd' };

const r1 = await dv.validateChange(row, row, { checkRequired: true, okAs: 'ok' });
// r1 => { withRule: { type: 'ok' } }：lenOnly 仅长度通过不写状态
const r2 = await dv.validateChange({ lenOnly: '', withRule: '' }, row, { checkRequired: false, okAs: 'ok' });
// r2 => {}：checkRequired 不为真时，空值字段直接跳过
void r1;
void r2;
```

`r1` 精确为 `{ withRule: { type: 'ok' } }`（`lenOnly` 仅长度通过不写状态），`r2` 精确为 `{}`
（`checkRequired: false` 时两个空值字段直接 return）。

## 注意事项

- **隐藏/禁用/`readonly` 字段默认跳过**：要校验它们必须显式传 `checkHidden` / `checkDisabled`
  （`readonly` 字段由 `checkDisabled` 控制，因为编译期被转成了 `isDisabled`）。
- **`okAs` 只对 `__set_ok` 覆盖的两个通过分支生效**：默认不传 `okAs` 时通过的字段不写状态；
  不要假设返回值表里每个字段都有条目，也不要把长度-only 通过当作会写 `null`。
- **错误文案当前是英文模板**，以 `Util.selectValue` 解析出的 `field.title` 插值（自定义规则失败
  时拼入 `re.message`）；多语言化需要上层自行处理。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/validate/use-data-validate.ts` —— 本 hook 实现。
- **相关文档**
  - 校验规则编译与全局规则注册：[use-field-validate](./use-field-validate.md)。
  - 按行收集校验结果：[use-validate-results](./use-validate-results.md)。
  - 字段引用如何编译（三形态保留差异）：[validate 概述](./validate-overview.md)。
  - 按任务找入口（校验链选型）：[任务索引](../../TASK-INDEX.md)。
