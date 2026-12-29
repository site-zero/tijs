---
title: validate 字段编译与类型
keywords: [validate, DataValidatableField, ValidatableFieldRefer, _build_validatable_field, has_validate_error, FieldValidateResult, 校验类型]
status: draft
---

# `validate/` 字段编译与类型

## 解决什么问题

[use-data-validate](./use-data-validate.md)、[use-validate-results](./use-validate-results.md)
与 [use-field-validate](./use-field-validate.md) 三者配合工作，但它们之间要共享一组类型
定义和一道"把 `ValidatableFieldRefer` 编译成可校验字段"的工序。本目录的另外三个文件就负责
这两件事：类型集中放在 `data-validate-types.ts`，编译工序放在 `build-validation.ts`，
`index.ts` 是统一 barrel。

## 先分清两条校验链（与表单字段变更链的分工）

- **字段变更链（`TiForm` / `TiGridFields` / `TiTable` 行编辑）**：字段项写 `required` 与 `validation`，
  由 `buildGridFields` 编译、在 `useFieldChange` 里随值变更执行；**不执行 `minLen/maxLen`**，
  字段项类型也未声明这两个属性（见 [use-field-change](../field/use-field-change.md) 与
  [任务索引 3.5](../../TASK-INDEX.md)）。
- **本目录的独立数据校验链**：`useDataValidate` 编译 `ValidatableField` 的 `required`、`minLen/maxLen`、
  `validation` 并返回状态表；`useValidateResults` 在其上做按行存储。`minLen/maxLen` 只在
  这条链执行，且本链不会被 `TiForm` 自动调用。

## 对外导出

本目录 barrel `validate/index.ts` 只 `export *` 四个模块：`data-validate-types`、
`use-data-validate`、`use-field-validate`、`use-validate-results`。**注意：`_build_validatable_field`
虽然在 `build-validation.ts` 里以 `export function` 导出，但未进入 barrel 与包根 `'@site0/tijs'`
导出**——外部业务代码请通过 `useDataValidate` 间接使用它，不要从 `'@site0/tijs'` 导入该函数。

- **`_build_validatable_field(fieldSet, fld_ref): DataValidatableField`**
  （`build-validation.ts` 的模块级导出，但带下划线前缀、**未进 barrel / 根导出**）——把一个字段
  引用编译成可校验字段：
  - 字符串键 → `fieldSet.getField(key)` 取字段后转 `ValidatableField`；元组 `[键, 覆盖/转换函数]` →
    同样取字段转换后再覆盖或经函数改造；完整对象 → 直接 `{ ...fld }` 展开（三种形态对
    `minLen/maxLen` 的保留不同，见下节）。
  - 用 `useVisibility(field, uniqKey)` 计算可见/禁用；`field.readonly` 时强制 `isDisabled`
    返回真。
  - 把 `field.required`（布尔或 `Match` 描述）编译成 `isRequired(data)`（`required: false` 不生成）。
  - 用 [use-field-validate](./use-field-validate.md) 的 `buildFieldValidatorGroup` 编译
    `field.validation`（存为 `validate`，`validation` 为 `undefined`/`null` 时 `validate` 不存在），
    并把原始配置存到 `srcValidation` 以便动态展示规则；同时用 `buildFieldInvalidChars` 编译
    `invalidChars`（供导入纠错等按字段取非法字符）。
- **`data-validate-types.ts`** 导出（均经 barrel 与根导出）：
  - **`DataValidationProps`** —— `{ fields?: ValidatableFieldRefer[] }`。
  - **`ValidatableField`** —— `VisibilityProps & ReadonlyProps` 加
    `uniqKey?/name/type/title/required?/validation?/minLen?/maxLen?`；其中 **`name`、`type`、`title`
    在 TS 类型中为必填**，`uniqKey` 可选。
  - **`ValidatableFieldInfo`** —— 元组形态 `[键, 覆盖对象 | (field) => field]`。
  - **`ValidatableFieldRefer`** —— 完整 `ValidatableField`、元组 `ValidatableFieldInfo` 或字符串的联合类型。
  - **`DataValidatableField`** —— 编译后的字段（`AbstractField & ReadonlyProps &
    VisibilityFeature` + `title/srcValidation/minLen/maxLen/invalidChars`）。
  - **`FieldValidateResult`** —— `Record<string, FieldStatus>`。
  - **`has_validate_error(result?)`** —— 任一状态 `re.type != 'ok'`（小写）即判有错。

## 三种 `ValidatableFieldRefer` 形态对 `minLen/maxLen` 的保留差异

字符串与元组引用都会先经过 `_to_validatable_field`，而它**只挑固定字段**（`title`、`name`、`type`、
`validation`、`required`、`readonly`、`visible`、`hidden`、`disabled`、`enabled`），**不复制
`minLen/maxLen`**。因此注册字段上即使运行时挂了长度约束，字符串/元组引用默认也会丢掉它：

| 引用形态 | 是否查字段集 | 注册字段 `minLen/maxLen` | 示例 `minLen` 结果 |
| --- | --- | --- | --- |
| 字符串 `'key'` | 是 | 丢失（不复制） | `undefined` |
| 元组覆盖对象 | 是 | 默认丢失，可用覆盖对象补回 | `3` |
| 完整对象 | 否（直接展开） | 原样保留自身属性 | `4` |

要点补充：

- **字符串 `'key'`**：经 `fieldSet.getField(key)` + `_to_validatable_field` 转换，`minLen/maxLen`
  不复制，最终编译后字段的 `minLen/maxLen` 为 `undefined`。
- **元组 `[key, 覆盖对象 | 函数]`**：同样先经 `_to_validatable_field` 得到 `f1`（注册字段上的
  长度约束在这里已丢）；若第二项是覆盖对象，通过 `_.assign(f1, info)` 合入——所以**在元组覆盖
  对象里显式写 `minLen` / `maxLen` 就能生效**。若第二项是函数，调用 `info(f1)` 后其返回值若非空
  则直接采用（返回对象由调用方控制，自带属性可保留），**返回 `undefined`/falsy 时回落到 `f1`**。
- **完整对象**：`{ name, type, title, ... }` **不走 `fieldSet.getField`、不做 `_to_validatable_field`
  挑选**，直接 `{ ...fld }` 展开——既保留自身 `minLen/maxLen`，也不受字段集注册前置约束（无需
  预先 `setField`）。`name`、`type`、`title` 在 `ValidatableField` 类型中必填，`uniqKey` 可选。
- **`FormField` 类型本身未声明 `minLen/maxLen`**（`GridFieldsInput` 同样没有）：业务若要在注册
  字段上挂运行时 `minLen`，TS 字面量需用交叉类型或额外类型承载才能通过编译，且即便如此字符串/
  元组路径仍会把它丢掉。因此需要长度校验时，推荐用**元组显式带 `minLen/maxLen`** 或直接写**完整
  `ValidatableField` 对象**。

下面示例用 `'tf_s'`、`'tf_t'` 两个不同注册键加完整对象 `'tf_o'` 演示三种形态（不同 `uniqKey` 避免
同键在 `_field_map` 中互相覆盖）：

```ts
import { useObjFields, useDataValidate } from '@site0/tijs';
import type { FormField, ValidatableFieldRefer } from '@site0/tijs';

// 前置：useDataValidate 固定使用默认字段集 useObjFields()；字符串/元组引用前必须先注册。
// FormField 类型本身未声明 minLen，这里仅演示运行时挂载后各引用形态的保留差异。
const ofs = useObjFields();
const regStr: FormField & { minLen?: number } = { name: 'tf_s', title: '字符串引用', type: 'Number', minLen: 2 };
const regTuple: FormField & { minLen?: number } = { name: 'tf_t', title: '元组引用', type: 'Number', minLen: 2 };
ofs.setField('tf_s', regStr);
ofs.setField('tf_t', regTuple);

const refs: ValidatableFieldRefer[] = [
  'tf_s',                                            // 字符串：_to_validatable_field 不复制 minLen -> undefined
  ['tf_t', { minLen: 3 }],                           // 元组：覆盖对象里显式给 minLen -> 3
  { name: 'tf_o', title: '完整对象', type: 'Number', minLen: 4 }, // 完整对象：直接展开保留 -> 4
];
const dv = useDataValidate({ fields: refs });
const sMin = dv.getField('tf_s')?.minLen; // undefined
const tMin = dv.getField('tf_t')?.minLen; // 3
const oMin = dv.getField('tf_o')?.minLen; // 4
void sMin;
void tMin;
void oMin;
```

## 模块职责分组

```text
ValidatableFieldRefer (字符串键/元组/完整对象)
        │
        ▼
_build_validatable_field（build-validation.ts）
   ├─ useVisibility → isDisabled / isHidden（readonly 强制 isDisabled）
   ├─ required (bool | Match) → isRequired(data)
   ├─ buildFieldValidatorGroup → field.validate（可选）
   └─ buildFieldInvalidChars → field.invalidChars（可选）
        │
        ▼
DataValidatableField ──▶ useDataValidate 执行 ──▶ FieldValidateResult
                                              ──▶ useValidateResults 按行存储
```

`useDataValidate` 编译时把字段列表同时存入 `_field_list`（顺序数组）与 `_field_map`（以 `uniqKey`
为键的 `Map`，同键后写覆盖 map 条目，但 `_field_list` 里两条都保留），详见
[use-data-validate](./use-data-validate.md)。

## 配合使用

- **被 [use-data-validate](./use-data-validate.md) 调用**：它在内部循环里逐条调用
  `_build_validatable_field`（字段集固定传默认集 `useObjFields()`）。
- **被 [use-validate-results](./use-validate-results.md) 使用**：结果表类型
  `FieldValidateResult` 与判错函数 `has_validate_error` 来自本模块；`hasVarifyError` 判的是
  存储条目的 `type !== 'ok'`。
- **与字段集**：字符串/元组引用的编译依赖字段集（在 `useDataValidate` 中固定为默认集
  `useObjFields()`），见 [field 概述](../field/field-overview.md)。

## 注意事项

- **`_build_validatable_field` 未进 barrel / 根导出**：不要从包根或 `field/`、`validate/` 的
  barrel 导入它，外部通过 `useDataValidate` 使用。
- **`readonly` 字段会被强制视为禁用**：编译期把 `isDisabled` 置为恒真，校验时默认跳过（除非显式
  `checkDisabled: true`）。
- **`srcValidation` 保留原始校验配置**：供 UI 动态展示规则文案用，不参与执行；`invalidChars`
  由 `buildFieldInvalidChars` 单独编译，与 `validate` 的通过/失败无关。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/validate/build-validation.ts` —— 字段编译工序。
  - `src/lib/_features/validate/data-validate-types.ts` —— 类型与判错函数。
  - `src/lib/_features/validate/index.ts` —— barrel。
- **相关文档**
  - 校验执行：[use-data-validate](./use-data-validate.md)。
  - 规则编译：[use-field-validate](./use-field-validate.md)。
  - 结果存储：[use-validate-results](./use-validate-results.md)。
  - 按任务找入口：[任务索引](../../TASK-INDEX.md)。
