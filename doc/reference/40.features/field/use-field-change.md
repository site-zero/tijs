---
title: use-field-change 字段值变更处理
keywords: [hook, useFieldChange, use-field-change, linkFields, 字段变更, 字段联动, 级联, 联动, 清空子字段, 选项联动, changeMode, 必选校验]
status: draft
---

# `use-field-change` 字段值变更处理

## 解决什么问题

一条表单记录里某个字段的值变了，往往要连着做一串事：先把空值/无值规整成字段默认值，
再按字段定义做必选与格式校验，校验不过就发错误提示，过了还要按"字段联动"规则顺带改掉
关联字段，最后把改动按约定的口径（只给差异 / 给合并后整行数据）通知出去。

这件事如果散落在 `TiForm`、表格行编辑、过滤条等各处，每个地方都要重写一遍校验、联动、
通知逻辑。`useFieldChange` 把这条"值变更 → 规整 → 校验 → 联动 → 通知"的流水线固定下来，
`useFormFieldChange` 在它之上再叠加表单字段解析能力（见 [use-form-field-change](./use-form-field-change.md)）。
**注意：这条字段变更链只执行 `isRequired` 与 `field.validate`，不执行 `minLen/maxLen` 属性。**

## 适用组件

- **`TiGridFields`** —— `TiGridFields.vue` 直接调用 `useFieldChange(props, Grid.value.fieldItems)`；
  `linkFields`、`changeMode`、`allowUndefinedFields`、`blockInvalid`、`checkEquals` 等来自
  `GridFieldsProps`（继承 `FieldChangeProps`），组件 Props 的 `changeMode` 默认 `'diff'`。
- **`TiForm`** —— Props 即 `GridFieldsProps`，默认 `changeMode: 'diff'`、
  `allowUndefinedFields: true`、`makeVirtualField: true`，并向上转发
  `change` / `change-fields` / `change-validate` 事件。
- **`TiTable`** —— `TiTable.vue` 行编辑把 `changeMode`、`linkFields` 传给 `useFieldChange`
  （不传 `blockInvalid`），单元格变化时先 `emit('cell-change', changed)`，再调 `tidyValueChange`
  且不传 `notifyValidation` / `blockInvalid`（校验失败也仍会发 `row-change`）。
- **`use-form-field-change`** —— `FieldRefer` 字段配置先解析成字段树，再包一层本 hook；
  字段引用场景见 [use-form-field-change](./use-form-field-change.md)。

## 输入 Props

签名：`useFieldChange<T extends AbstractField>(props, fields?)`。

- **`props: FieldChangeProps<T>`**：
  - **`changeMode?: 'diff' | 'all'`** —— 通知口径。`'diff'` 只回传本次差异对象，`'all'` 把改动
    合并进原始数据后回传整行。组件 `TiGridFields` / `TiForm` 的 Props 默认 `'diff'`；但**直接调
    低层 `useFieldChange(props, ...)` 省略 `changeMode`** 时，`makeChangeData` 里 `'diff' == props.changeMode`
    判断为假，会落入「与传入 `data` 合并」分支。
  - **`allowUndefinedFields?: boolean`** —— 字段定义缺失时的放行开关：`verifyFieldChange`
    找不到字段时按校验通过处理（否则返回 `FIELD_UNDEFINED`）；`applyFieldChange` 里找不到
    定义的联动改动也只有在开启（或 `makeVirtualField` 补出虚拟字段）时才保留（见「注意事项」）。
  - **`blockInvalid?: boolean`** —— 校验失败时不再发 `change` 通知（`change-validate` 仍会发）。
  - **`makeVirtualField?: true | (change: FieldValueChange) => T`** —— `applyFieldChange` 找不到
    字段定义时的兜底：设为 `true` 会自动按值类型造一个虚拟字段，给函数则用它临时生成字段；
    `tidyValueChange` / `handleValueChange` 的主字段缺失时不会走到这里（见「注意事项」）。
  - **`linkFields?: Record<string, LinkFieldLoader<T>>`** —— 字段联动表，**键为主改动的 `uniqKey`**。
    取值是异步函数 `(value, data, field) => Promise<LinkFieldChange[] | undefined>`，返回
    非空数组表示还需联动修改的其他字段。
- **`fields?: T[]`** —— 受监控的字段定义列表；低层 `useFieldChange` 直接看字段对象上的
  `isRequired` 函数与 `validate` 函数（不会像 `buildGridFields` 那样把配置 `required` / `validation`
  编译成函数）。

## 返回值 API

调用形态为 `const change = useFieldChange(props, fields)`（返回对象方法见下）。

- **`fieldMapping: Map<string, T>`** —— `uniqKey → 字段定义` 映射表。
- **`getField(uniqKey)`** —— 按 `uniqKey` 取字段定义。
- **`verifyFieldChange(change, data)`** —— 异步校验**单次主改动**：
  - 先处理 `field` 未定义（`allowUndefinedFields` 为真返回 `{ type: 'OK' }`，否则 `{ type: 'FIELD_UNDEFINED' }`）。
  - 必填空值判定是 `_.isNil(value) || (_.isString(value) && !value)`，即**只有 `null`、`undefined`、
    `''` 三种值**算空：`[]`、`{}` 不进入此分支，不等同于 `_.isEmpty`。当 `field.isRequired(data)`
    为真且值属这三种空值时，返回 `{ type: 'VALUE_NIL' }` 并**直接结束本次校验**（不再调 `field.validate`）。
  - 未触发必选失败时，若字段声明了 `field.validate` 就会调用它（**包括值为 `nil` / 空串时也会调用**），
    规则返回非空且 `type != 'OK'` 则原样返回该结果，否则最终返回 `{ type: 'OK' }`。
- **`applyFieldChange(change, data)`** —— 异步应用改动，按 `change.uniqKey` 查找并执行
  `linkFields[uniqKey]` 联动，返回展开后的 `FieldChange[]`。
- **`makeChangeData(changes, data?)`** —— 按 `changeMode` 生成对外通知的数据对象（`'diff'`
  用 `mergeFieldChanges(changes, {})`，其余与 `data` 合并）。
- **`getDiffData(data, change)`** —— 计算改动数据与原始数据的差异。
- **`tidyValueChange(change, options, notifyChange, notifyValidation?)`** —— 完整流水线：
  **主字段规整（仅当 `field.serializer` 为真）→ 主字段校验（`verifyFieldChange`）→ 若失败且
  `blockInvalid` 为真则在此停止（已发校验失败通知）→ `applyFieldChange` 展开主改动与
  `linkFields` 联动改动 → 按 `changeMode` 生成数据 → 按 `checkEquals` 决定是否通知**。
  注意它会**原地修改传入的 `change.value`**（规整结果直接写回 `change.value`）。
- **`handleValueChange(change, { emit, data, checkEquals? })`** —— 对外主入口，内部走
  `tidyValueChange`，并通过 `emit` 发事件。
- **`getValidationErrorMessage(validation, change, data, field?)`** —— 把校验结果翻译成
  `{ name, uniqKey, type, text }` 形态的字段状态；`type === 'OK'` 时返回 `undefined`。

通过 `emit` 发出的事件（类型 `FieldChangeEmitter`）：

- **`change`** —— 载荷 `Vars`，按 `changeMode` 生成的数据（`tidyValueChange` 还会同时触发
  `change-fields`，见下）。
- **`change-fields`** —— 载荷 `FieldChange[]`，展开后的字段改动列表（含联动字段）；`handleValueChange`
  发 `change` 时会紧接着发一次 `change-fields`。
- **`change-validate`** —— 载荷 `FieldChangeValidateResult`（`type` 为 `'error'`），**仅在校验失败时发出**：
  `text` 优先取 `validation.message`，否则由 `I18n.textf` 按 `'i18n:e-field-undefined'` /
  `'i18n:e-val-nil'` / `'i18n:e-field-val-invalid'` 生成；通过时 `getValidationErrorMessage` 返回
  `undefined`，不发该事件。

## 配合使用

- **与字段值序列化 / 默认值规整（与独立 `useFieldSerializer` 口径不同）**：
  `tidyValueChange` **内联**实现了规整分支，并不是调用 `useFieldSerializer`：
  - **触发前提**：仅当 `field.serializer` 存在（为真）时才进规整块；`field.serializer` 不存在时，
    连 `defaultAs` / `emptyAs` 也完全不执行。
  - **块内顺序（三个互斥分支）**：① 若 `!_.isUndefined(field.defaultAs)` 且值为 nil
    （`null`/`undefined`）→ `change.value = defaultAs`（哨兵 `'~~undefined~~'` 转 `undefined`）；
    ② 否则若 `!_.isUndefined(field.emptyAs)` 且值**不是布尔/数字/日期/正则**且 Lodash `_.isEmpty(val)`
    为真 → `change.value = field.emptyAs`（**只取 `emptyAs`**，前提已要求它非 `undefined`，不回落
    `defaultAs`）；③ 否则 → `change.value = field.serializer(val, data, field.name)`。
  - **`defaultAs` / `emptyAs` 替换值不再过 `serializer`**（与 `else` 分支互斥）。经
    [use-form-field-change](./use-form-field-change.md) 的字段编译链（`buildGridFields`）编译后，
    `fld.serializer` 恒为函数（由 `parseFieldConverter` 编译，有自定义 `serializer` 就替代内置），
    `defaultAs` / `emptyAs` 会被补默认 `null`。
  - **与独立 hook 的对照表和示例**见 [use-field-serializer 与字段编译链的区别](./use-field-serializer.md)
    与 [任务索引 2.4](../../TASK-INDEX.md)。
- **与 `minLen/maxLen`（不在这条链执行）**：`verifyFieldChange` 只查 `field.isRequired` 与
  `field.validate`，从不读取 `minLen/maxLen`（字段配置类型 `GridFieldsInput` 也未声明它们）。
  需要长度约束时，只能 opt-in 写在 `validation` 自定义函数规则里，或另行调用提交前/独立校验链
  [use-data-validate](../validate/use-data-validate.md)，详见 [任务索引 3.5](../../TASK-INDEX.md)。
- **与表单字段解析**：直接监控原始字段列表时用本 hook；若字段来自 schema / `FieldRefer`
  配置，用 [use-form-field-change](./use-form-field-change.md) 包装一层。
- **与可见性/必选**：必选判断 `field.isRequired(data)` 接收当前整行数据，可结合
  [共享 Props](../../10.concepts/02-common-props.md) 中的条件匹配写法。
- **与选项候选过滤**：`linkFields` 只负责**字段值**的联动修改（例如父字段变了清空子字段），
  它返回的是「还要改哪些字段的值」，不会过滤或生成任何选项候选。候选过滤由选项控件的
  `optionFilter` / `optionFilterVars` 或动态字典负责；两者解决的问题不同，通常组合使用：
  `optionFilter` 让子字段只看到当前父级下的选项，`linkFields` 在父级变化时清空子字段的旧值。
  按任务选型与完整示例见 [options-cascade](../options/options-cascade.md)，`optionFilter`
  机制见 [use-options-filter](../options/use-options-filter.md)；不知道从哪查起可看
  [任务索引](../../TASK-INDEX.md)。

典型调用片段（联动按主改动 `uniqKey` 查 `linkFields` 键，因此改了 `province` 才触发 `province` 的 loader）：

```ts
import { useFieldChange } from '@site0/tijs';
import type { AbstractField, FieldChangeEmitter, Vars } from '@site0/tijs';

const fields: AbstractField[] = [
  { uniqKey: 'province', name: 'province', type: 'String' },
  { uniqKey: 'city', name: 'city', type: 'String' },
];
const rowData: Vars = { province: 'gd', city: 'sz', age: 38 };

const change = useFieldChange(
  {
    changeMode: 'all',
    blockInvalid: true,
    // 改了省份，清空已选的子级城市（只改字段值，不会生成或过滤城市候选）
    linkFields: {
      province: async (_v, _data, _field) => [{ name: 'city', value: null }],
    },
  },
  fields,
);

const events: Array<{ event: string; payload: unknown }> = [];
const emit: FieldChangeEmitter = (event, payload) => {
  events.push({ event, payload });
};

await change.handleValueChange(
  { uniqKey: 'province', value: 'js', oldVal: 'gd' },
  { emit, data: rowData, checkEquals: true },
);
void events;
```

上例执行后 `change` 事件载荷为 `{ province: 'js', city: null, age: 38 }`，`change-fields`
载荷数组长度为 2（主改动 + 联动 `city`），`change-validate` 发出 0 次。

## 注意事项

- **`changeMode: 'all'` 时通知的是合并后整行**，不是差异；做增量提交时选 `'diff'`。低层 hook
  省略 `changeMode` 也会走合并整行分支，见上文。
- **联动字段的解析规则**：`linkFields` 返回的改动按 `morUniqKey = more.uniqKey ?? getFieldUniqKey(more.name)`
  查 `fieldMapping`（`getFieldUniqKey` 对字符串 `name` 原样返回，数组 `name` 用 `-` 连接）。找不到
  字段定义时，只有开 `allowUndefinedFields: true` 才会保留；`makeVirtualField` 只负责临时补出
  字段形态，不能单独让联动改动通过；否则该改动被跳过（不影响主字段）。
- **主字段未定义时不会走到联动**：`tidyValueChange` / `handleValueChange` 找不到主字段定义会
  直接发 `FIELD_UNDEFINED`（经校验错误通知分支）并返回；单独调 `applyFieldChange` 时，主字段
  未定义且未开 `makeVirtualField` 会走内部报错提示并返回空数组。
- **联动改动不做校验、不序列化、不做默认值/空值规整**：`tidyValueChange` 只对主改动调用
  `field.serializer` 规整与 `verifyFieldChange` 校验，`linkFields` 返回的改动在 `applyFieldChange`
  里直接用原值 `more.value` 构造并入 `change-fields` 与合并后的 `change`，**既不触发子字段的
  `isRequired` 或 `field.validate`，也不走子字段的 `serializer` / `defaultAs` / `emptyAs`**。
- **校验错误文案来自 `validation.message` 或 `i18n:` 键**：国际化键为
  `i18n:e-field-undefined` / `i18n:e-val-nil` / `i18n:e-field-val-invalid`。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/field/use-field-change.ts` —— 本 hook 实现。
  - `src/lib/_features/field/use-form-field-change.ts` —— 叠加表单字段解析的封装。
- **相关文档**
  - 字段值的序列化/反序列化规则：[use-field-serializer](./use-field-serializer.md)、
    [use-field-tranformer](./use-field-tranformer.md)。
  - 字段到控件的选择：[use-field-com](./use-field-com.md)。
  - 校验结果的逐字段状态：[validate/use-data-validate](../validate/use-data-validate.md)。
  - 选项候选过滤与级联选型：[options-cascade](../options/options-cascade.md)、
    [use-options-filter](../options/use-options-filter.md)。
  - 按任务找入口：[任务索引](../../TASK-INDEX.md)。
