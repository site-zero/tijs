---
title: use-field-validate 校验规则编译
keywords: [buildFieldValidator, buildFieldValidatorGroup, addGlobalValidation, getGlobalValidation, removeGlobalValidation, FieldValidation, Match, 字典校验, 全局校验规则]
status: draft
---

# `use-field-validate` 校验规则编译

> 本文件虽以 `use-field-validate.ts` 命名，但**没有导出 `useFieldValidate` hook**；它导出的
> 是一组"把字段校验规则编译成校验函数"的纯函数与一个全局规则注册表。按模块组文档写。

## 解决什么问题

字段定义里的 `validation` 字段可以写得很灵活：正则、字符串、`#字典名`、`@全局规则名`、
对象 `{ test, not, message }` 或自定义函数。要能执行这些写法，需要一个编译器把它们统一
收敛成 `(value, field, data) => ValidateResult | Promise<ValidateResult>` 的校验函数；多个规则时再串成
一个"遇错即停"的异步校验器组。

另外业务侧常想共享一批通用规则（如手机号、邮箱），不必每个字段都重写——因此本模块还提供
一个按名字存取的全局规则注册表。

## 对外导出

- **`buildFieldValidator(validation?)`** —— 把单条规则编译成校验器函数，返回
  `AyncFieldValidator | FieldValidator | undefined`。规则形态与边界：
  - **入参 falsy**（`undefined`、`null`、`''`、`0`、`false`）：直接返回 `undefined`。
  - **`'#xxx'`（字典规则）**：编译时**立即调用 `Dicts.checkDict('xxx')`**——字典不存在时**同步
    抛出 `Error`**（不是执行校验时才失败）。编译出的异步函数按 `$dict.getItem(value)` 查项
    （默认 `dft_get_item` 在 `getData` 列表中按 `getItemValue` 与值匹配），有项返回 `{ type: 'OK' }`，
    否则返回 `{ type: 'VALUE_INVALID', message: 'Value <val> out of defination' }`（消息末尾的
    `defination` 是源码原拼写，断言时建议只断言 `type` 或包含 `'out of'`）。
  - **`'@xxx'`（全局规则）**：从全局注册表 `getGlobalValidation('xxx')` 取规则——**找到**则用该
    注册规则替换 `validation` 继续按下面的类型编译；**找不到不抛错**，原 `'@xxx'` 字符串继续落入
    下面的 `Match.parse` 分支（编译期不报错，执行时通常不匹配）。
  - **正则或字符串**：`Match.parse(validation)` 编译成匹配器，通过返回 `{ type: 'OK' }`，否则
    `{ type: 'VALUE_INVALID' }`（无 `message`）。
  - **函数**：原样返回（支持同步或异步函数 validator，由调用方或 `buildFieldValidatorGroup` 调用）。
  - **对象 `{ test, not?, message?, invalidChars? }`**：`test` 经 `Match.parse` 编译，`not`（默认
    `false`）为真时对匹配结果取反；通过返回 `{ type: 'OK' }`，失败返回 `{ type: 'VALUE_INVALID', message }`。
    `invalidChars` 只被 `buildFieldInvalidChars` 使用，**不参与** `validate` 的通过/失败。
- **`buildFieldValidatorGroup(validations?)`** —— 接收单条或数组规则，先 `_.concat([], validations)`
  扁平拼接，逐条 `buildFieldValidator` 编译并跳过 falsy 或编译不出函数的项，串成一个异步校验器：
  - 入参 `validations` 为 `undefined`/`null` 时返回 `undefined`（因此编译后字段的 `validate` 可不存在）；
    传空数组 `[]` 时会返回一个恒通过、返回 `{ type: 'OK' }` 的 async 函数。
  - 执行时顺序调用各规则（按 `isAsyncFunc` 决定 `await` 或直接同步调用）：任一规则返回**非空**
    且 `type != 'OK'` 的结果即立即返回该结果（遇错即停）；返回 `'OK'` 或返回 `undefined` 都视为
    通过并继续下一条，全部跑完后返回 `{ type: 'OK' }`。
- **`buildFieldInvalidChars(validations?)`** —— 从字段规则中提取可选的 `invalidChars` 方法：
  支持 `@全局规则名` 与对象规则上的 `invalidChars`，多条规则的结果取并集并去重；
  没有任何规则声明时返回 `undefined`。
- **`addGlobalValidation(name, validation)` / `getGlobalValidation(name)` / `removeGlobalValidation(name)`**
  —— 全局规则注册表（模块级 `Map`）的增删查；重名时 `add` 会 `console.warn` 并覆盖，`remove` 删除该键。

## 模块职责分组

```text
字段定义.validation
        │
        ▼
buildFieldValidator ──┬── '#dict'  → 编译期 Dicts.checkDict + 执行期查项
                      ├── '@name'  → 全局注册表（查不到则回落 Match.parse）
                      ├── RegExp/Str → Match.parse
                      ├── function   → 原样
                      └── object     → { test, not, message }
        │
        ▼
buildFieldValidatorGroup  → 遇错即停的 async 校验器组
        │
        ▼
两条链都会消费这份编译结果：
  · 字段编译链 buildGridFields → field.validate → useFieldChange 值变更时执行
  · 独立数据校验链 _build_validatable_field → field.validate → useDataValidate 执行
```

## 配合使用

- **被两条链的字段编译共用**：字段编译链 `buildGridFields` 与独立链 `_build_validatable_field`
  都用 `buildFieldValidatorGroup` 把 `validation` 编成 `field.validate`，同时用 `buildFieldInvalidChars`
  编译可选的 `invalidChars`。区别在执行时机：字段变更链在值变更时调 `field.validate`
  （见 [use-field-change](../field/use-field-change.md)），`useDataValidate` 在非空长度检查之后调
  `field.validate`（见 [use-data-validate](./use-data-validate.md)）。
- **`fld.validate` 什么时候存在**：只有 `validation` 能编译出至少一条规则（非空数组等）时，
  `buildFieldValidatorGroup` 才返回函数；`validation` 未给或全 falsy 时返回 `undefined`，
  `fld.validate` 就不存在（长度-only 通过因此不写 `okAs` 状态）。
- **业务共享规则**：在引导阶段 `addGlobalValidation('phone', /^1\d{10}$/)`，之后字段里
  写 `validation: '@phone'` 即可复用。

典型调用片段（H16 修正版：完整注册全局规则、命名远程/静态字典及其命中项，自包含 `field` 与
`data` 变量，示例末尾清理本次注册的全局规则）：

```ts
import {
  Dicts,
  addGlobalValidation,
  removeGlobalValidation,
  buildFieldValidatorGroup,
} from '@site0/tijs';
import type { AbstractField } from '@site0/tijs';

// 1) 注册全局规则（模块级 Map；重名 console.warn 后覆盖）
addGlobalValidation('email', { test: /^[^@]+@[^@]+[.][^@]+$/, message: '邮箱格式不正确' });

// 2) 注册字典及命中项：createDict 第 2 参传名称会写入全局字典表，供 #字典名 的 Dicts.checkDict 命中
Dicts.createDict(
  Dicts.makeDictOptions({
    data: [{ value: 'a@b.com', text: '用户 A' }],
    value: 'value',
    text: 'text',
  }),
  'user-dict',
);

// 3) 编译与执行：#user-dict 在编译时立即 checkDict；@email 此时查到已注册规则
const validate = buildFieldValidatorGroup(['@email', '#user-dict'])!;
const field: AbstractField = { uniqKey: 'email', name: 'email', type: 'String' };
const data = { email: 'a@b.com' };
const re = await validate('a@b.com', field, data); // => { type: 'OK' }

removeGlobalValidation('email'); // 示例收尾清理全局规则，避免跨页面泄漏
void re;
```

要点说明：

- `Dicts.createDict(options, 'user-dict')` 的第 2 个参数是字典名，会把字典写进全局字典表，供
  `'#user-dict'` 在编译时 `Dicts.checkDict` 命中；字典里的 `{ value: 'a@b.com', ... }` 项提供了
  让 `getItem('a@b.com')` 命中的数据。业务复用字典时，也可以在应用引导阶段一次性注册，不必重复建。
- 本例输入 `'a@b.com'` 同时满足 `@email` 正则与 `#user-dict` 字典命中，故 `re` 为 `{ type: 'OK' }`。
  若 `user-dict` 缺少 `'a@b.com'` 项（或值不在字典项的 `value` 中），`re` 会是 `VALUE_INVALID`
  而不是 `'OK'`。示例末尾的 `removeGlobalValidation('email')` 清理全局规则，避免跨页面泄漏。

## 注意事项

- **全局注册表是模块级单例**：`addGlobalValidation` 跨页面共享，重名 `console.warn` 后覆盖；
  测试或多租户切换规则时可用 `removeGlobalValidation` 清理，避免互相污染。
- **`#字典名` 与未注册 `@rule` 的失败时机完全不同**：
  - `'#字典名'` 在**编译时**调 `Dicts.checkDict`，字典未注册会**同步抛 `Error`**；字典已注册但值未
    命中字典项时，才在执行时返回 `type: 'VALUE_INVALID'`。
  - 未注册的 `'@rule'` **编译期不立即抛错**，原字符串交 `Match.parse` 编译，执行时通常不匹配并返回
    `{ type: 'VALUE_INVALID' }`（拼写错误会表现为运行期校验失败，而不是编译异常）。
- **本模块无 hook 形态、同步编译**：不读 Vue Props、不返回响应式 API，直接同步调用即可得到校验器
  函数；但编译出的校验器组本身是 `async` 函数，调用方需要 `await`（或 `.then`）其结果。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/validate/use-field-validate.ts` —— 本模块实现（无 hook）。
- **相关文档**
  - 校验执行入口：[use-data-validate](./use-data-validate.md)。
  - 字段编译流程：[validate 概述](./validate-overview.md)。
  - 字典模型：[字典模型](../../10.concepts/06-dict-model.md)。
  - 按任务找入口：[任务索引](../../TASK-INDEX.md)。
