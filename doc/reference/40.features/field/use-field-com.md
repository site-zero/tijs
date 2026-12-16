---
title: use-field-com 字段控件选择
keywords: [hook, useFieldCom, use-field-com, comType, comConf, autoGetCom, dynamic, explainOptions, 字段控件, 级联, 动态选项, 选项联动]
status: draft
---

# `use-field-com` 字段控件选择

## 解决什么问题

一个字段在不同状态下常常要用不同控件：浏览态用只读标签，激活（编辑）态换成输入框，
表格单元格里只读时又是另一套紧凑配置。字段定义里因此同时存在 `comType / comConf`、
`readonlyComType / readonlyComConf`、`activatedComType / activatedComConf` 三对，外加
`dynamic` 动态解释、`autoValue` 自动注入当前值。

每处消费这些定义的地方都要重复写"按状态挑控件 + 克隆配置 + 动态解释 + 注入值"这套逻辑。
`useFieldCom` 把这套选择逻辑收敛成一组取值函数，供 `TiForm` 字段、表格单元格等统一调用。

## 适用组件

本 hook 服务「字段项 / 单元格」这类带 `FieldComProps` 的配置，不限于某一个组件：

- **`TiGridFields` / `TiForm` 字段项** —— `GridFieldsInput`、`AbstractFormItem`、`FormFieldItem`
  都包含 `FieldComProps`，`GFItField.vue` 调 `useFieldCom(props)`；字段配置里的 `comType` /
  `comConf`、`readonlyCom*`、`activatedCom*`、`dynamic`、`explainOptions`、`autoValue` 由此生效。
- **`TiTable` 单元格** —— `TableStrictColumn` / `TableCellProps` 带 `FieldComProps`，
  `TableCell.vue` 用本 hook 按只读 / 激活态选控件。
- **`TiTextSnippet` 自定义控件** —— `TextSnippetProps` 继承 `FieldComProps`，配置了 `comType`
  时走本 hook。
- **`TiActionBar` 自定义项** —— `ActionBarItem` 继承 `FieldComProps` 的大部分字段（`Omit` 掉
  `activatedComType` / `activatedComConf` / `autoValue` / `dynamic`），`ItemAsCustomized.vue`
  内部固定 `dynamic: true` 并用条目 `vars`（叠加 action bar 的 `vars`）解释控件。
- **只借用 `ComRef` 的调用** —— `TiBlock` 只用 `getComType()`；`TiToast` 通过 `autoGetCom`
  取 `comType` / `comConf`（并把 `content` 作为自动注入值）。两者的 Props 只声明 `ComRef`，
  没有完整 `FieldComProps`，不要按字段级 `dynamic` 配置去理解。

## 输入 Props

```ts
useFieldCom(props: FieldComProps, options?: FieldComOptions)
```

- **`props: FieldComProps`**（字段定义上的控件相关字段，`ComRef` 加动态 / 只读 / 激活配置）：
  - **`comType?: string` / `comConf?: Vars | ((context: Vars) => Vars)`** —— 默认控件与配置；
    `comConf` 为函数时先以 `context` 调用取回配置对象，再走 `dynamic` 解释。
  - **`readonlyComType?: string | null` / `readonlyComConf?: Vars | ((context) => Vars)`** ——
    只读态控件；未指定 `readonlyComType` 时回退 `defaultComType`。
  - **`activatedComType?: string | null` / `activatedComConf?: Vars | ((context) => Vars)`** ——
    激活（编辑）态控件；直接调 `getActivatedComType()` 且未指定时回退 `"TiInput"`。
  - **`dynamic?: boolean`** —— 为真时用 `Util.explainObj` 按上下文解释**整个 `comConf`**
    （只读 / 激活态分别解释 `readonlyComConf` / `activatedComConf`），不只是某个选项字段；
    字符串里的 `=字段`、`==` / `!=`、`->`、`=>` 等写法以及函数值都会被求值，详见「配合使用」。
  - **`explainOptions?: ExplainOptions`** —— `dynamic` 解释的附加选项，如 `{ evalFunc: false }`。
    目前只有 `getComConf` 会把它传给 `explainObj`；只读 / 激活态路径调用 `explainObj` 时未传。
  - **`autoValue?: string | null`** —— 自动注入当前值的属性名，缺省 `'value'`；设为 `null`
    则不注入。
- **`options: FieldComOptions`**：
  - **`defaultComType?: string`** —— 缺省控件类型，默认 `'TiLabel'`。
  - **`defaultComConf?: Vars`** —— 缺省配置，默认 `{}`。

## 返回值 API

```ts
const fc = useFieldCom(props, options);
```

返回 `FieldComFeature`，三组"取值 + 按状态自动选"函数：

- **`getComType()` / `getComConf(context, val?)`** —— 默认控件类型与配置；配置先取函数返回值或
  `jsonClone` 克隆，`dynamic` 时经 `explainObj(context, conf, explainOptions)` 解释，再按
  `autoValue` 自动补上当前值（仅当目标属性未声明时）。
- **`getReadonlyComType()` / `getReadonlyComConf(context, val?)`** —— 只读态；配置最后会被
  强制写上 `readonly = true`。
- **`getActivatedComType()` / `getActivatedComConf(context, val?)`** —— 激活态控件。
- **`autoGetComType(status)` / `autoGetComConf(status, context, val?)`** —— 按 `FieldMode`
  自动选择：`status = { readonly?, actived? }`。类型看 `readonlyComType` / `activatedComType`
  是否显式声明，配置看 `readonlyComConf` / `activatedComConf` 是否显式声明；缺省回退默认配置，
  只读回退分支会给默认配置补 `readonly = true`（只读优先于激活）。
- **`autoGetCom(status, context, val?)`** —— 一步到位返回 `{ rawCom, comType, comConf }`
  （`FieldCom`），可直接喂给动态渲染。

控件类型都经过 `tiCheckComponent` 校验，未注册的组件类型会在调用时抛出。

## 配合使用

- **与字段注册**：字段定义来自 [field 概述](./field-overview.md) 中 `useObjFields` /
  `init_ti_std_fields` 注册的标准字段，`comConf` 是其中的 `comConf / readonlyComConf / activatedComConf`。
- **与只读共享 Props**：本 hook 在只读配置上强制 `readonly = true`，与
  [共享 Props](../../10.concepts/02-common-props.md) 的只读口径一致。
- **与动态上下文（`dynamic: true`）**：开启后 `Util.explainObj` 会把整个 `comConf` 对象 /
  数组递归解释，不只是 `optionFilter` 一处。字符串里 `=字段` 从上下文路径取值
  （如 `comConf: { value: "=name" }`、`optionFilter: { type: "=cate0" }`），`=a.b` 取嵌套路径、
  缺失可用 `?default`，另有 `==` / `!=` 布尔、`->` 模板、`=>` 调用等前缀；完整语法见
  [Util 通用工具集](../../20.core-utils/130-util.md)。字段配置里 `dynamic`、`explainOptions`
  由 `TiGridFields` 的字段项透传到本 hook；上下文由调用方传入，表单字段的上下文是当前行数据
  加上 `$vars` / `$field`。
- **开启 `dynamic` 时函数值会被立即调用**：`explainObj` 的 `evalFunc` 缺省为 `true`，`comConf`
  里写成函数的属性会被以 `(context, options)` 立即调用并用返回值替换，而不是原样传给控件；
  要保留函数本身需传 `explainOptions: { evalFunc: false }`（仅默认 `comConf` 路径会透传，
  见「注意事项」）。字段配置里用函数型 `optionFilter` 时尤其要注意，完整选型与正确写法见
  [options-cascade](../options/options-cascade.md)。
- **与选项级联**：字段级「按父字段过滤子选项」的标准做法——`dynamic: true` +
  `optionFilter`（或动态字典）+ `linkFields` 清空子字段——见
  [options-cascade](../options/options-cascade.md)；`optionFilter` 机制见
  [use-options-filter](../options/use-options-filter.md)。

典型调用片段：

```ts
const fc = useFieldCom(field, { defaultComType: 'TiLabel' });

// 表格单元格：可编辑且激活时用输入框，否则用只读标签
const status = { readonly: !editable, actived: editing };
const { comType, comConf } = fc.autoGetCom(status, rowData, cellValue);
```

## 注意事项

- **`comConf` 不是函数时每次都被 `jsonClone` 克隆**；写成函数时直接调用取返回值，不保证克隆。
  不要在返回的配置上直接改对象再复用同一字段定义。
- **`readonlyComConf` 会被强制 `readonly = true`**，即便你在配置里显式写了别的值。
- **`autoValue` 只在目标属性未声明时写入**：`getComConf` / `getReadonlyComConf` 检查的是
  `autoValue` 指定属性（默认 `value`），`getActivatedComConf` 检查的是 `value` 属性；已显式
  给值属性的配置不会被覆盖。
- **`dynamic` 解释的是整个 `comConf`**：包括 `optionFilter`、`dictVars` 等嵌套结构；只想让
  某处表达式生效时，不要把无关的函数 / 表达式一起塞进配置，或用 `evalFunc: false` 控制函数值。
- **`comConf` 函数不受 `evalFunc` 约束**：`props.comConf` / `readonlyComConf` / `activatedComConf`
  本身是函数时，本 hook 会先直接调用它；`dynamic` 只解释调用结果里的内容，
  `explainOptions.evalFunc` 控制的是配置对象内部的函数值。
- **`explainOptions` 只在默认 `getComConf` 路径生效**：`getReadonlyComConf` /
  `getActivatedComConf` 调 `explainObj` 时没有传 `props.explainOptions`；依赖
  `evalFunc: false` 等选项时，目前只对默认 `comConf` 路径可靠。
- **`activatedComType` 的缺省值以源码为准**：类型注释写 `@default TiLabel`，实现里
  `getActivatedComType()` 回退的是 `"TiInput"`；`autoGetComType` 只在显式声明
  `activatedComType` 时才走激活态分支。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/field/use-field-com.ts` —— 本 hook 实现。
- **相关文档**
  - 字段定义从哪来：[field 概述](./field-overview.md)。
  - 字段值的序列化/反序列化：[use-field-serializer](./use-field-serializer.md)、
    [use-field-tranformer](./use-field-tranformer.md)。
  - 字段级动态选项与级联选型：[options-cascade](../options/options-cascade.md)。
  - 选项过滤机制：[use-options-filter](../options/use-options-filter.md)。
  - 按任务找入口：[任务索引](../../TASK-INDEX.md)。
