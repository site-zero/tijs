---
title: use-form-field-change 表单字段变更处理
keywords: [hook, useFormFieldChange, use-form-field-change, buildGridFields, FieldRefer, buildErrorMessageAsHtml, getWatchedFields, 表单校验]
status: draft
---

# `use-form-field-change` 表单字段变更处理

## 解决什么问题

[use-field-change](./use-field-change.md) 直接接收"已经解析好的字段对象列表"；但 `TiForm`、
表格行编辑拿到的往往是一份 `FieldRefer` 配置（字符串键、`[键, 覆盖]` 元组或完整自定义对象），
还要递归展开字段组、从标准字段集里取出真正的字段定义。

`useFormFieldChange` 在 `useFieldChange` 之上包了一层：先用 `useObjFields(fieldSetName)`
取字段集、用 `buildGridFields` 把 `FieldRefer[]` 编译成表单字段树，递归收集其中 `race === 'field'`
的真实字段（跳过 `group`），再交给 `useFieldChange` 跑变更流水线，并额外提供"把错误列表
拼成 HTML"的工具。

## 输入 Props

签名：`useFormFieldChange(props, fields, fieldSetName?)`。

- **`props: FieldChangeProps<FormFieldItem>`** —— 与 [use-field-change](./use-field-change.md)
  相同的变更配置（`changeMode`、`allowUndefinedFields`、`blockInvalid`、`makeVirtualField`、
  `linkFields`）。
- **`fields: FieldRefer[]`** —— 受监控的字段引用列表，元素可为字符串键、`[键, 覆盖]` 元组
  或完整字段对象。**注册前置**：字符串与元组引用最终经 `fieldSet.getFieldBy(...)` → `getField`
  查字段集，若对应 `_key` 未在 `useObjFields(fieldSetName)` 中注册会**直接抛错**（默认字段集不会
  凭空有 `'name'`、`'age'`）。先用 `useObjFields(fieldSetName).setField(key, def)` 注册再引用；
  `setField` 同名键重复写会 `console.warn` 并覆盖。完整字段对象则自带定义不查字符串键。
- **`fieldSetName?: string`** —— 指定取哪一份标准字段集（传给 `useObjFields(name)`），
  缺省为默认集（集名 `'_DEFAULT_FIELD_SET'`）。

## 返回值 API

调用形态为 `const fc = useFormFieldChange(props, fields, fieldSetName)`。

返回类型 `FormFieldChangeApi`：**`useFieldChange` 的全部 API**（`getField`、
`applyFieldChange`、`verifyFieldChange`、`makeChangeData`、`getDiffData`、`tidyValueChange`、
`handleValueChange`、`getValidationErrorMessage`）外加两个方法：

- **`getWatchedFields()`** —— 返回当前真正监控的字段列表（已递归展开字段组后的
  `FormFieldItem[]`）。
- **`buildErrorMessageAsHtml(errors, data?, vars?)`** —— 把校验错误列表拼成一段 `<ol>`
  HTML 字符串：
  - 每条错误先用内部 `changeApi.getField(err.uniqKey)` 找监控字段，**找不到就跳过该条**。
  - 标题经 `getFieldTextInfo(fld, ctx)` 解析（`ctx` 由 `vars` 与 `data` 合成）：仅当
    `titleType === 'html'` 时原样输出标题 HTML，否则包 `<strong>`；注意必选标记可能让标题带
    HTML（见「注意事项」）。
  - 若当前字段值是数字、布尔、日期或非空非 nil 文本，输出 ` : <code>值</code>`，随后统一拼
    ` : <em>${err.text}</em>`，最后以 `</li></ol>` 收尾。

## 配合使用

- **与标准字段集**：`FieldRefer` 字符串键对应 [field 概述](./field-overview.md) 中
  `init_ti_std_fields` 注册的字段（如 `#INPUT`、`obj.title`），或业务先用 `setField` 注册的键。
- **与字段组**：`buildGridFields` 产出的树里 `race === 'group'` 的节点会被递归展开，
  只有 `race === 'field'` 的叶子进入监控列表。
- **与错误展示**：`buildErrorMessageAsHtml` 的产出可直接喂给对话框/提示区做汇总报错。

典型调用片段（先注册到独立命名字段集，再用第 3 参指定集名编译；`blockInvalid: true` 使必选
失败时只发 `change-validate` 不发 `change`）：

```ts
import { useObjFields, useFormFieldChange } from '@site0/tijs';
import type { FieldChangeValidateResult } from '@site0/tijs';

// 前置：字符串键与元组键先从字段集取定义；未注册会直接抛错。
// useFormFieldChange 第 3 参指定字段集名称；默认集名是 '_DEFAULT_FIELD_SET'。
const ofs = useObjFields('FORM_CHANGE_DEMO');
ofs.setField('name', { name: 'name', title: '姓名', type: 'String', comType: 'TiInput' });
ofs.setField('age', { name: 'age', title: '年龄', type: 'Integer', comType: 'TiInputNum' });

const fc = useFormFieldChange(
  { changeMode: 'all', blockInvalid: true },
  ['*name', ['age', { required: true }]],
  'FORM_CHANGE_DEMO',
);

const rowData = { name: '', age: 20 };
const errors: FieldChangeValidateResult[] = [];
await fc.handleValueChange(
  { uniqKey: 'name', value: '', oldVal: 'Tom' },
  {
    data: rowData,
    emit: (event, payload) => {
      if (event === 'change-validate') {
        errors.push(payload as FieldChangeValidateResult);
      }
    },
  },
);

const html = fc.buildErrorMessageAsHtml(errors, rowData);
void html;
```

本例中 `name` 为必填而输入 `''`，触发必选失败，`errors` 长度为 1、`errors[0].uniqKey === 'name'`、
`type === 'error'`；`html` 以 `<ol>` 开头、以 `</ol>` 结尾，包含 `姓名` 与 `<em>` 错误文案标签。

## 注意事项

- **字段组会被递归展开**：声明在 `group` 下的字段也会被监控，不止顶层 `field`。
- **`buildErrorMessageAsHtml` 的标题与文案细节**：找不到字段的错误项会被跳过；必选字段标题可能
  被 `getFieldTextInfo` 加上 `<b class="required-mark">*</b>` 标记（此时走 `titleType === 'html'`
  原样输出，而不是 `<strong>` 包裹），所以读者不要硬编码期待标题一定被 `<strong>` 包住；
  `<em>` 内的错误文案随当前 i18n 语言而变。
- **本 hook 是同步构建的**：`FieldRefer` 列表在调用时一次性编译，运行期增删字段或重新 `setField`
  后需重新调用 hook 才会生效。
- **不执行 `minLen/maxLen`**：本 hook 最终委托 `useFieldChange`，字段项类型 `GridFieldsInput`
  也未声明 `minLen/maxLen`，写进字段项不会生效。校验选型（字段变更链 vs 提交前/独立数据校验链）
  见 [任务索引 3.5](../../TASK-INDEX.md)。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/field/use-form-field-change.ts` —— 本 hook 实现。
  - `src/lib/_features/field/use-field-change.ts` —— 被包装的底层变更流水线。
- **相关文档**
  - 标准字段注册：[field 概述](./field-overview.md)。
  - 整行数据校验：[validate/use-data-validate](../validate/use-data-validate.md)。
  - 按任务找入口：[任务索引](../../TASK-INDEX.md)。
