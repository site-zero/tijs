---
title: use-validate-results 校验结果按行存储
keywords: [hook, useValidateResults, use-validate-results, getVarifyResult, hasVarifyError, validateDelta, FieldValidateResult, 按行校验, 表格校验]
status: draft
---

# `use-validate-results` 校验结果按行存储

## 解决什么问题

表格、列表这类场景里，校验是按"每一行数据"独立进行的：第 1 行的名字错了、第 2 行的年龄
错了，错误要分别挂到各自行上，渲染时在对应行/单元格出红。提交前还要能快速判断"有没有
任何一行存在错误"。

[use-data-validate](./use-data-validate.md) 只负责算出某一行的状态表，`useValidateResults`
负责把它按行 `id` 存进一个响应式 `ref`，并提供取、判错、增删改结果的一整套方法。
**关于 `validateDelta` 最重要的一句话**：它有一个**默认关闭（`writeBack = false`）的第 4 个可选参数**，
用来区分「显式写回模式」（推荐，行编辑后立即驱动 `getVarifyResult` / `hasVarifyError`）与
「legacy 默认」（保持历史默认：只清旧行、返回结果但不写回存储），见下文详述。

## 输入 Props

签名：`useValidateResults(options: ValidateResultsOptions)`。

- **`options: ValidateResultsOptions`**：
  - **`getValidation: () => DataValidation | undefined`** —— 返回 [use-data-validate](./use-data-validate.md)
    编译好的校验器（每次校验时懒取，便于上层替换或延迟构建）。是否执行 `minLen/maxLen` 取决于
    这个 `DataValidation` 字段上是否带 `minLen/maxLen`（用 `useDataValidate` 编译元组覆盖或完整对象时即执行）。
  - **`getId: (item: Vars) => string | null | undefined`** —— 从一行数据取出主键 id；返回
    `null` / `undefined` 时该行不参与存储、校验也不处理（**注意空串 `''` 不是 nil**：在 `validate` /
    `validateDelta` 里 `_.isNil('')` 为 false，会继续按 `''` 键处理；但 `hasVarifyError('')` 用真值
    判断会走全表扫描分支，详见「注意事项」）。

## 返回值 API

调用形态为 `const vr = useValidateResults(options)`（`options` 如上）。

- **`_results: Ref<Record<string, FieldValidateResult>>`** —— 响应式结果表，键为行 id。
- **`getVarifyResult(id?)`** —— 取某行的字段状态表；`id` 为 `null`/`undefined`（`_.isNil`）时返回
  `{}`，否则返回 `_results.value[id] || {}`（`id === ''` 会读 `''` 键行）。
- **`hasVarifyError(id?)`** —— 判断是否有错，**用 `if (id)` 真值判断**：
  - `id` 为真值时检查该行 `getVarifyResult(id)` 中是否存在 `type !== 'ok'` 的条目；
  - `id` 为 falsy（含不传、`undefined`、`null`、**`''` 空串**）时遍历 `_results` 全部行，任一行
    有错即返回 `true`。
- **`validate(item?): Promise<void>`** —— 对整行数据做全量校验，**恒 resolve `undefined`**：
  - `item` 为空（falsy 或 `_.isEmpty(item)`）或 `getId(item)` 为 nil 时直接 return，不动存储；
  - 否则**先 `clearVarifyResult(id)` 清掉该行旧结果**，再取 `getValidation()`——若为空直接 return
    （此时行已被清空）；否则执行 `validateData(item, { checkRequired: true })` 并调
    `updateVarifyResult(id, result)` **写回存储**（`validateData` 不传 `okAs`，通过字段本来就不产键，
    所以写回的只有错误项）。
- **`validateDelta(item, delta, options?, writeBack?)`** —— 对改动做增量校验（内部调 `validateChange`，
  参数合并固定为 `{ checkRequired: true, okAs: 'null', ...options }`，返回类型均为
  `Promise<Record<string, FieldStatus | null>>`）。它**总是先执行前置守卫再清行**，而写回与否由
  第 4 参决定，两种模式精确对比如下：
  - **共同前置流程（两种模式逐字相同）**：
    1. `!item || _.isEmpty(item)`（含 `item = {}`）→ 直接返回 `{}`，**不清行**；
    2. `id = getId(item)` 为 nil（`null`/`undefined`）→ 直接返回 `{}`，**不清行**；
    3. 调 `clearVarifyResult(id)` **清空该行旧结果**；
    4. 取 `vali = getValidation()`，若为空（falsy）→ 返回 `{}`（此时旧行已被清掉）；
    5. 调 `vali.validateChange(delta, item, { checkRequired: true, okAs: 'null', ...options })`
       （`options` 在最后展开，可覆盖默认 `checkRequired` / `okAs`）。若它 reject，**Promise 以原
       异常值向外 reject**（不吞错不包错），行存储保持已清空状态，`updateVarifyResult` 不会执行。
  - **显式写回模式（推荐，第 4 参传 `true`）**：`validateChange` resolve 出 `result` 后追加一次
    `updateVarifyResult(id, result)` 把新状态写回行存储（`null` 值与 `'ok'` 类型键按存储规则剔除，
    只留错误），随后返回**同一个 `result` 对象引用**。适用于「行编辑后立即用 `getVarifyResult(rowId)` /
    `hasVarifyError(rowId)` 判断错误状态」的场景。新错误写入后旧/新错误状态一致，`hasVarifyError`
    与存储内容同步为真；后续通过时对应错误键被移除。
  - **legacy 默认（省略第 4 参或传 `false`，现有公开默认保持不变）**：同样先清空该行旧结果，
    **只返回 `validateChange` 的结果表，不调用 `updateVarifyResult` 写回 `_results`**（该行存储
    此刻为 `{}`）。兼容历史上自己接返回值处理的调用方；若使用 legacy 默认又希望存储同步更新，
    调用方须自己把返回值交给 `vr.updateVarifyResult(id, returned)`（见下方 B18 对照）。
- **结果表读写方法（删除/合并/覆盖语义各不相同）**：
  - **`setVarifyResult(id, result: Record<string, FieldStatus>)`** —— **整行替换**：直接把
    `_results.value[id]` 指向传入的 `result` 对象引用（不做 `null`/`'ok'` 过滤；TS 类型声明的
    `result` 值类型为 `FieldStatus` 不含 `null`）。
  - **`assignVarifyResult(id, result: Record<string, FieldStatus>)`** —— 先确保行存在再
    `_.assign(_results.value[id], result)` **合并**：不删除未提及的旧键，也**不处理** `null` 删除或
    `'ok'` 删除语义（原样合入）。
  - **`updateVarifyResult(id, result: Record<string, FieldStatus | null>, prefix?)`** —— 在
    `_results.value[id]`（不存在时先建 `{}`）上**逐键删/写**（不是整行替换引用）：
    - `!status`（如值为 `null`）时 `delete` 对应键；非空状态时交给 `setVarifyField`；
    - 目标键名为 `prefix ? \`${prefix}.${key}\` : key`；
    - **未在 `result` 里提及的该行其它已有键会保留**——所以只有先 `clearVarifyResult(id)` 再
      `updateVarifyResult(id, result)` 才等价于「整行替换为过滤后的新结果」（`validate` 与写回模式
      `validateDelta` 都是先清行再 `updateVarifyResult`）。
  - **`setVarifyField(id, name, status)`** —— 写单个字段：`status.type === 'ok'` 时删除该键，
    其它 `status.type` 直接赋值（`updateVarifyResult` 对非空状态最终也是调它）。
  - **`clearVarifyResult(id, name?)`** —— 清行：不传 `name` 时把 `_results.value[id]` 重置为 `{}`
    （行不存在则先建 `{}`）；传 `name`（字符串或字符串数组）时用 `_.omit` 移除指定字段键。

## 配合使用

- **与 `useDataValidate` 组合的典型行编辑流程（主推荐 opt-in 写回）**：
  - `getValidation: () => dv`（`dv` 由 `useDataValidate` 构建）与 `getId: row => row.id` 传入。
  - **行值变化时**：`await vr.validateDelta(row, delta, {}, true)`——第 4 参 `true` 确保新错误立即
    写回存储；随后渲染层直接读 `vr.getVarifyResult(row.id)[field]` 决定字段是否出红、读
    `vr.hasVarifyError(row.id)` 判断该行是否有错（不会出现 legacy 默认下「返回值有错但存储是空的」
    假阴性）。
  - **提交前**：逐行 `await vr.validate(row)`（`validate` 总是写回），再统一用 `vr.hasVarifyError()`
    （不传 `id` 遍历全表）判断整体是否可提交。
  - **`options` 覆盖默认项**：`validateDelta` 的第 3 参 `options` 会覆盖默认的 `checkRequired: true`
    与 `okAs: 'null'`，例如传 `{ checkRequired: false }` 可关闭这次增量的必填检查，传 `{ okAs: 'ok' }`
    会让返回值带上 `{ type: 'ok' }`（但存储仍会剔除 `'ok'` 键）。
- **与表单字段变更链的关系**：`useValidateResults` 不挂在 `TiForm` 的字段事件上自动执行；要在
  表格行内同时用 `TiForm` 字段变更事件驱动本存储，可在行编辑回调里拿到新值与 delta 后调上面的方法。
  校验链整体选型见 [任务索引 3.5](../../TASK-INDEX.md)。

## 典型调用片段

下面两节依次给出**推荐的显式写回模式**与**旧默认 legacy 对照**，两段字段定义相同，便于直接比较结果。

### 推荐：显式写回模式（writeBack = true）

完整字段对象（自带 `name/type/title`，无需 `setField` 注册）配 `minLen: 5`，行 `{ id: 'r1', age: 1 }`
的 `'1'` 长度 1 < 5 触发长度错误，第 4 参传 `true` 让错误同时进入存储与返回值：

```ts
import { useDataValidate, useValidateResults } from '@site0/tijs';

const dv = useDataValidate({
  fields: [{ name: 'age', type: 'Number', title: '年龄', minLen: 5 }],
});
const vr = useValidateResults({
  getValidation: () => dv,
  getId: (row) => row.id as string | undefined,
});

const row = { id: 'r1', age: 1 };
// 第 4 个参数 writeBack = true：先清空该行旧结果，再把新状态写回 _results，同时返回本次状态表
const returned = await vr.validateDelta(row, { age: 1 }, {}, true);
const hasErrorInStore = vr.hasVarifyError('r1'); // => true（age 长度 1 < 5，错误已写入行存储）
void returned;
void hasErrorInStore;
```

执行后 `returned.age.type === 'error'`，`hasErrorInStore`（`vr.hasVarifyError('r1')`）为 `true`，
`vr.getVarifyResult('r1').age` 同样为这条 error 状态。

### 旧默认 legacy 与手动写回对照

**旧默认行为没有改变**：省略第 4 参（或显式传 `false`）时，与改造前完全一样——清旧行、返回
`validateChange` 结果表、不写回 `_results`。

```ts
import { useDataValidate, useValidateResults } from '@site0/tijs';

const dv = useDataValidate({
  fields: [{ name: 'age', type: 'Number', title: '年龄', minLen: 5 }],
});
const vr = useValidateResults({
  getValidation: () => dv,
  getId: (row) => row.id as string | undefined,
});

const row = { id: 'r1', age: 1 };
// 旧默认（不传第 4 参，等价于 writeBack=false）：清空该行旧结果、返回新状态表、不写回 _results
const returned = await vr.validateDelta(row, { age: 1 });
const storedNow = vr.getVarifyResult('r1'); // => {}（旧错误已清，新错误未入表）
const hasErrBefore = vr.hasVarifyError('r1'); // => false（须立即断言，勿把 storedNow 引用留到后面再比）

// 调用方需要立即反映到存储与 hasVarifyError 时，显式把返回值交给 updateVarifyResult：
vr.updateVarifyResult('r1', returned);
const hasErrAfter = vr.hasVarifyError('r1');   // => true
void storedNow;
void hasErrBefore;
void hasErrAfter;
```

上例中紧接 `await validateDelta(...)` 立即读取的 `storedNow` 为 `{}`（旧错误已清，新错误未入表），
`hasErrBefore` 为 `false`；调用方手动执行 `vr.updateVarifyResult('r1', returned)` 后，`hasErrAfter`
才变为 `true`（存储与判错状态同步）。注意对 `storedNow` 要在 `updateVarifyResult` 之前立即断言或
做值快照：直接 `getVarifyResult` 返回的是行对象引用，后续写回操作可能原地修改同一引用对象。

## 注意事项

- **存储默认只留错误（但手动塞值有例外）**：`updateVarifyResult`（经 `setVarifyField`）与
  `setVarifyField` 会删除 `null` 与 `type === 'ok'` 的键；但直接调 `setVarifyResult` 或
  `assignVarifyResult` 塞入 `'ok'` 或其他自定义 `type` 时**会原样存入**行表。统一判错请用
  `hasVarifyError`（判的是 `type != 'ok'`），不要单靠数行表键数。
- **清行时机与写回条件的区别**：
  - `validate` 与 `validateDelta` 在非守卫提前返回的分支都会先 `clearVarifyResult(id)` 清行，但
    **只有 `validate` 总是写回新结果**；`validateDelta` 写回与否由第 4 参 `writeBack` 决定（默认
    `false` legacy 不写回，传 `true` 才写回）。
  - 空 `item`（`_.isEmpty(item)`，如 `{}`）或 `getId(item)` 返回 `null/undefined` 时，守卫在清行
    **之前**，因此直接返回 `{}` 且**旧行错误原样保留**（此时也不知道该行旧 id 是什么）；而
    `getValidation()` 为空是在清行**之后**才判断的，那种情况旧行已被清空。
  - 不要把 `assignVarifyResult` 说成 `validate` / `validateDelta` 的内置后续步骤：它们并不会自动调
    用 `assignVarifyResult` 合并（`validate` 与写回模式 `validateDelta` 是「先清行 + 再 `updateVarifyResult`」，
    这会剔除 `null`/`'ok'` 且删除被清掉的旧键；`assignVarifyResult` 只是手工合并工具，若调用方想自己
    合并返回表须自行调度，且它不会按 `null` 删键）。
- **`id` 为空串 `''` 的特殊边界**：`getId` 返回 `''` 时，`_.isNil('')` 为假，`validateDelta`（写回模式）
  会在 `_results['']` 下写入该行的错误，`getVarifyResult('')` 也能取到它；但 `hasVarifyError('')`
  因 `if (id)` 对空串为假而进入全表扫描——只要表里其它行有错仍返回 `true`，其它行全干净时才返回
  `false`。
- **返回值对象里的键与 `_results` 行表里的键可能不同**：
  - `okAs` 默认 `'null'` 时，写回模式 `validateDelta` 的返回值可能含 `{ key: null }`（带 `validation`
    字段通过时）或不包含仅长度通过字段的键，而存储里的行表会把 `null` 键删掉、只留错误；
  - 调用方传 `options.okAs: 'ok'` 时，返回值含 `{ key: { type: 'ok' } }`，而存储行表会把 `'ok'` 键删掉，
    行表仍为 `{}`。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/validate/use-validate-results.ts` —— 本 hook 实现。
- **相关文档**
  - 校验执行入口（`useDataValidate` 选项与 `okAs` 分支）：[use-data-validate](./use-data-validate.md)。
  - 错误结果类型与 `has_validate_error`：[validate 概述](./validate-overview.md)。
  - 按任务找入口（校验链与按行存储选型）：[任务索引](../../TASK-INDEX.md)。
