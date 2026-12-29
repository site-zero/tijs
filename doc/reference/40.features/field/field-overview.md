---
title: field 字段集与标准字段
keywords: [field, useObjFields, useObjColumns, init_ti_std_fields, init_ti_std_columns, 标准字段, 标准列, FormField, TableInputColumn, FieldRefer, ColumnRefer, 字段注册表]
status: draft
---

# `field/` 字段集与标准字段

## 解决什么问题

`TiForm` 的表单字段、`TiTable` 的表格列都用同一种"字段定义"描述：叫什么、标题是什么、
用哪个控件渲染、激活/只读时分别用什么控件、占几列……如果每个业务页面都要从零写这些定义，
会大量重复。TiJS 因此在库内置了两份全局注册表：

- **字段集（obj-fields）**：按名字（如 `#INPUT`、`obj.title`）登记一批标准表单字段定义，
  供 `TiForm` 的 `fields: FieldRefer[]` 直接引用。
- **列集（obj-columns）**：按名字登记一批标准表格列定义，供 `TiTable` 的列配置引用。

`main.ts` 引导时调用的 `init_ti_std_fields()` / `init_ti_std_columns()` 就是往这两份
注册表里填预置定义（见 [快速上手](../../00.start-here/01-getting-started.md) 第二步）。

## 对外导出

`field/index.ts` 统一再导出下列模块（源码 `src/lib/_features/field/`）：

- **`init_ti_std_fields()`** —— 把一批通用字段（`###` 分隔符、`#ID`、`#INPUT`、`#TEXT`、
  `#INPUT-I/INT/F2/F3/F6`、`#TOGGLE`、`#CHECK`、`#BOOL`、`#INPUT-DATE/DATETIME`、
  `#DROPLIST`）与标准对象字段（`obj.id/pid/title/nm/race/d0/d1/c/m/g/md/tp/mime/len/sha1/ct/lm/expi`）
  注册进默认字段集。
- **`init_ti_std_columns()`** —— 把对应的标准列（含 `ct/lm/ct-txt/lm-txt` 时间列、
  `obj.*` 对象列）注册进默认列集。
- **`useObjFields(name = '_DEFAULT_FIELD_SET'): ObjFieldsApi`** —— 按名字取/建字段集单例，
  返回增删改查 API（见下文）。
- **`useObjColumns(name = '_DEFAULT_COLUMN_SET'): ObjColumnsApi`** —— 按名字取/建列集单例。
- 一批**列构造助手函数**（`use-obj-columns.ts`）：`colID / colLabel / colLabelI /
  colLabelF2~F6 / colLabelDate / colLabelDT / colDroplist / colDroplistVT / colInput /
  colInputUpper / colInputText / colInputI / colInputF2~F6 / colToggle / colCheck / colBool /
  colInputDate / colInputDateTime` —— 各返回一份预置好只读/激活控件的 `TableInputColumn`。
- 一批**字段构造助手函数**（`use-obj-fields.ts`）：`fldID / fldLabel / fldLabelPfxCp /
  fldLabelI / fldLabelF2~F6 / fldLabelDate / fldLabelDT / fldSwitcher / fldMultiSwitcher /
  fldDroplist / fldDroplistVT / fldMultiDroplist / fldMultiDroplistAsStr / fldRadioList /
  fldChecklist / fldInputStrTags / fldInput / fldInputX / fldInputUpper / fldInputText /
  fldInputMultiLineText / fldInputI / fldInputF2~F6 / fldInputNumUnit / fldToggle / fldCheck /
  fldCheckStr / fldBool / fldInputDate / fldInputDateTime / fldInputCode / fldFilterID /
  fldFilterInput / fldFilterInputUpper / fldInputDateRange / fldInputDateRangeUTC /
  fldInputNumRange` —— 各返回一份预置 `FormField`。
- **`parseNameForObjField(key)`** —— 把字段简写键解析成字段信息（内部字段集 `getField`
  也用同一解析器）；`~` 等符号含义见下方「字段简写」。

  表格列键解析用的 `parseNameColumn` 是 `use-obj-columns.ts` 的**非导出内部函数**
  （不从 `field/index.ts` 或包根导出，外部不可 `import`）；列配置通过
  `useObjColumns().getColumn(uniqKey, editable?, column?)` / `getColumnBy` 消费简写键。
- 本目录另有 5 个 hook 单独成篇：
  [use-field-change](./use-field-change.md)、[use-field-com](./use-field-com.md)、
  [use-field-serializer](./use-field-serializer.md)、[use-field-tranformer](./use-field-tranformer.md)、
  [use-form-field-change](./use-form-field-change.md)。

## 模块职责分组

```text
字段集（use-obj-fields.ts）            列集（use-obj-columns.ts）
  useObjFields() 单例                     useObjColumns() 单例
  addField / setField                     addColumn / addColumnIfNoExists
  getField / getFieldBy / getFieldList    getColumn / getColumnBy / getColumnList
  getFieldGroup                           colXxx 列构造助手
  fldXxx 字段构造助手
        │                                       │
        ▼                                       ▼
  init_ti_std_fields.ts  ── 注册预置字段 ──┐
  init_ti_std_columns.ts ── 注册预置列 ──┴── main.ts 引导第二步调用
```

- **`useObjFields` 返回的 `ObjFieldsApi`**：`getName`、`getField(uniqKey, field?)`、
  `getFieldBy(fld, field?)`（支持字符串键 / `[键,覆盖]` / 完整自定义）、`getFieldList(keys)`、
  `getFieldGroup(title, keys, setup?)`、`setField`（即 `addField`）、`addFieldIfNoExists`、
  `addFieldSetIfNoExists`、`setDateTimeLabelField`。同名键重复 `setField` 会 `console.warn`。
- **`useObjColumns` 返回的 `ObjColumnsApi`**：`getName`、`getColumn(uniqKey, editable?, column?)`、
  `getColumnBy(col, editable?, column?)`、`getColumnList(cols, editable?, column?)`、
  `addColumn`、`addColumnIfNoExists`。列在只读/不可编辑时会自动去掉激活控件定义；
  表格内 `TiLabel` 默认 `boxRadius: 'none'`，输入类默认 `boxRadius: 'none' + hideBorder: true`。

### 字段简写（FieldRefer 键）

字段简写由 `parseNameForObjField`（`use-obj-fields.ts`）解析，并被 `getField` /
`getFieldBy` 消费。格式为 `[!*~前缀]<注册键>[=字段名/标题>提示][:列段][:行段]`：

- **前缀符号**：开头一个或多个 `[!*~]` 字符——`!` 只读（`readonly: true`，`getField`
  时同步置 `comConf.readonly: true` 并清掉 `activatedComType/Conf`）、`*` 必选（`required: true`）、
  `~` **禁用**（`disabled: true`，如 `'~type'` 或组合 `'~!type'`）。解析后先按 `_key`
  （前缀之后、冒号或 `=` 之前的部分）查字段集注册表，**未注册会直接抛错**。
- **`=` 右侧是 `字段名/标题>提示`**（顺序是 **name 在前、title 在后**，`>` 后是 tip）：
  - `'name=/姓名>提示'`：名字段留空（`name` 为 `undefined`，不覆盖注册字段名）而
    `title: '姓名'`、`tip: '提示'`。
  - `'name=real_name/登录名:1/2'`：`_key` 为 `'name'`、`name` 为 `'real_name'`、`title` 为 `'登录名'`。
  - **注意 `'key=名称'` 的坑**：只写 `'='` 加一段文字会把 `name` 改成 `'名称'`（`_key` 才是 `'key'`），
    而不是改 `title`。只想改标题、保留原字段名时应写 `'key=/名称'`。
  - 字符串 `name` 支持 `.` 路径与 `,` 多字段拆分（如 `'key=a,b/标题'` 中 `name` 会拆成数组）。
- **冒号分段的栅格信息**：第 1 个冒号段按 `起/跨` 解析为 `colStart/colSpan`（如 `:1/2`）；
  第 2 个冒号段同样按 `起/跨` 解析为 `rowStart/rowSpan`。
- **分隔字段键**：`=`、`#`、`.`、`-` 中同类字符连续 3 个及以上（正则 `/^[=#.-]{3,}/`，
  如 `'###'`、`'==='`、`'---'`）时 `_key` 归为 `'-SEP-'`，`getField` 对未注册的 `'###'` 会兜底
  给出 `{ colStart: 1, colSpan: 100 }` 的分隔布局信息。

### 表格列简写（ColumnRefer 键）

列简写由内部 `parseNameColumn` 解析、由 `getColumn` / `getColumnBy` 消费，规则与字段简写
**不同**，不要互相套用。格式为 `[~]<列注册键>[=<列名>[/<标题>[>提示]]][:状态段][:宽度]`：

- **开头 `~` 是 `candidate: true`**（候选列），**不是禁用**；前缀 `!`、`*` 在列简写里**没有**
  只读/必选语义（如 `'*type'` 会把 `_key` 解析成 `'*type'` 导致查不到列）。同样要求 `_key`
  已在对应列集注册（先用 `init_ti_std_columns` 或 `addColumn` 注册），否则 `getColumn` 抛错。
- **`=` 右侧同样是 `name` 在前、`title` 在后**：`'type=Hello'` 得 `_key: 'type', name: 'Hello'`；
  `'type=hello/Hello'` 得 `name: 'hello', title: 'Hello'`。列未显式给出 `name` 时，`getColumn`
  回退 `col_info.name ?? 注册列.name ?? col_info._key`。
- **第 1 个 `:` 后的状态段按子串包含判断**：`indexOf('read') >= 0` 置 `readonly: true`、
  `indexOf('disable') >= 0` 置 `disabled: true`。推荐写 `':read'`、`':disable'` 或 `':!read'`
  （`!` 本身不特殊，只是 `'!read'` 含子串 `'read'`），不要指望叠写第二段冒号放多个状态——
  状态只看 `parts[1]`。第 2 个 `:` 段 `parts[2]` 经 `parseInt` 转成 `width`（示例写纯数字如
  `:120`，非数字会得到 `NaN`）。
- **默认宽度与激活控件**：`getColumn` 在 `width` 为 nil 时默认补 `100`；当 `readonly: true`
  或 `editable: false` 时去掉激活控件。例：注册 `'type'` 列后，`getColumn('~type:!read')`
  得到 `candidate: true`、`readonly: true`、`disabled: false`、`width: 100` 且去掉激活控件，
  即“候选列 + 状态段含 `read` 所以只读”。

## 配合使用

- **被引导流程调用**：`init_ti_std_fields()` / `init_ti_std_columns()` 在 [快速上手](../../00.start-here/01-getting-started.md)
  的 `main.ts` 第二步执行，必须在 `installTiComponents(app)` 之前完成。
- **被表单/表格引用**：`TiForm` 的 `fields: FieldRefer[]`、`TiTable` 的列配置直接写标准键
  （`'#INPUT'`、`'obj.title'`），运行时由 `useObjFields().getField(...)` 取出完整定义。
- **被变更/校验 hook 消费**：[use-form-field-change](./use-form-field-change.md) 通过字段集
  解析表单字段；[validate/use-data-validate](../validate/use-data-validate.md) 固定用默认
  字段集 `useObjFields()` 解析其中的字符串/元组引用（两者字段集参数支持不同，见各自篇目）。

典型调用片段：

```ts
import { useObjFields, colInputF2 } from '@site0/tijs';

// 业务自定义字段集：独立命名空间，不污染默认集
const ofs = useObjFields('MY_FORM');
ofs.setField('#INPUT', { name: 'code', comType: 'TiInput', comConf: { trimed: true } });

const fld = ofs.getField('#INPUT');
const col = colInputF2('amount', '金额');
void fld;
void col;
```

## 注意事项

- **两份注册表都是按名字缓存的单例**：`useObjFields()` / `useObjColumns()` 不传名字时取
  默认集，二次调用返回同一实例，对它 `setField` 会全局生效。
- **`setField` 同名覆盖会先警告**：重复注册同名键会 `console.warn` 后覆盖旧定义，业务自定义
  字段建议用专属键名或独立命名字段集。
- **`#INPUT-DATETIME` 的 `valuePiping` 写法**：`init_ti_std_columns` 中 `#INPUT-DATETIME`
  写的是 `comConf.valuePiping: "DATETIME"`（`valuePiping` 的值是 `"DATETIME"`，不是把
  `comConf` 写成字符串 `'DATETIME'`，见 `init-ti-std-columns.ts`）；其他列的 `valuePiping`
  值以各自注册项为准（如 `$DT`、`$DATE`、`BOOL` 等）。
- **字段链不执行 `minLen/maxLen`**：把带 `minLen` 的对象注册进字段集不会让 `TiForm` 字段链
  执行长度检查；长度校验只在 `useDataValidate` 链执行，见
  [任务索引 3.5](../../TASK-INDEX.md) 与 [use-data-validate](../validate/use-data-validate.md)。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/field/use-obj-fields.ts` —— 字段集单例与 `fldXxx` 助手。
  - `src/lib/_features/field/use-obj-columns.ts` —— 列集单例与 `colXxx` 助手。
  - `src/lib/_features/field/init-ti-std-fields.ts`、`init-ti-std-columns.ts` —— 预置注册。
  - `src/lib/_features/field/index.ts` —— 统一导出。
- **相关文档**
  - 引导调用点：[快速上手](../../00.start-here/01-getting-started.md)。
  - 字段变更流水线：[use-form-field-change](./use-form-field-change.md)。
  - 字段到控件的选择：[use-field-com](./use-field-com.md)。
  - 按任务找入口：[任务索引](../../TASK-INDEX.md)。
