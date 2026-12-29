---
title: TiBatchForm 批量表单
keywords: [批量表单, batch form, TiBatchForm, 批量修改, 字段勾选, 部分更新, EDIT]
status: done
---

# TiBatchForm 批量表单

## 介绍

`TiBatchForm` 是编辑类（`EDIT`）的批量修改表单：它在普通表单的每个字段标题前加一个勾选框，
只有勾中的字段才会被编辑、才会出现在回传的数据里。这是「批量更新多条记录时只改指定字段」
的经典交互——比如批量改用户，只想改「部门」就勾「部门」，没勾的字段保持原值不动。

它本质是对 `TiForm` 的封装：除了 `defaultFieldTitleBy` 被接管用于渲染勾选标题外，表单的
`data`、`fields`、`layoutHint`、`changeMode` 等都按 `TiForm` 的方式配置。

使用时需要注意：

- 未勾选的字段会被禁用（`disabled` / `readonly`），编辑不了。
- 回传的 `change` 载荷只包含勾中的字段；如果一个字段都没勾、且原 `data` 非空，会抛一个空
  对象表示「不做任何更新」。
- 字段可写显式 `{ name, title, comType }` 对象；也可用 `"#INPUT=name/姓名"` 快速语法，
  但后者要求宿主事先执行过 `init_ti_std_fields()`（从 `@site0/tijs` 根导出）。

源码目录：`src/lib/edit/batch-form/`。

## 例子

### JSON 配置

```json
{
  "data": {
    "age": 23,
    "name": "xiaobai",
    "is_admin": false
  },
  "fields": [
    {
      "name": "name",
      "title": "Name",
      "comType": "TiInput"
    },
    {
      "name": "age",
      "title": "Age",
      "comType": "TiInputNum"
    },
    {
      "name": "is_admin",
      "title": "Is Admin",
      "comType": "TiToggle"
    }
  ]
}
```

上面 JSON 是动态渲染 / schema 场景使用的 `comConf`（纯 Props 对象）。

### Vue 标签调用

```xml
<TiBatchForm
  :data="{
  age: 23,
  name: 'xiaobai',
  is_admin: false,
}"
  :fields="[
  {
    name: 'name',
    title: 'Name',
    comType: 'TiInput',
  },
  {
    name: 'age',
    title: 'Age',
    comType: 'TiInputNum',
  },
  {
    name: 'is_admin',
    title: 'Is Admin',
    comType: 'TiToggle',
  },
]"
  @change="onChange"
/>
```

两组写法中的 Props 名称与取值一一对应；Vue 标签上的 `@` 事件监听是外层宿主绑定，不属于 `comConf` Props（事件回写规则见[事件绑定](../../10.concepts/03-event-binding.md)）。
最小例使用显式字段对象（自带 `comType`），不依赖 `#INPUT` 等预置字段快捷语法；若使用 `#INPUT=...` 快捷字符串，宿主须先调用根导出的 `init_ti_std_fields()` 初始化标准字段集，否则挂载会抛 `Fail to found field ['#INPUT=...']`（实测未初始化时 htmlLen 仅 7、报错抛出）。

## 控件参数

`BatchFormProps` 是 `Omit<FormProps, "defaultFieldTitleBy">`，除下述接管点外，所有
`TiForm` 的参数（`data`、`fields`、`layoutHint`、`changeMode`、`style` 等）都可直接用。

### 数据

- **`data`（`Vars`，无默认值）**：表单初始数据；与 `TiForm` 的 `data` 同义。
- **`fields`（表单字段定义，无默认值）**：字段列表，支持 `"#类型=字段名/标题"` 快速语法；
  字段的勾选状态由本控件在标题渲染时附加，不需要单独配置。

### 行为

- **`changeMode`（`DataChangeMode`，本组件 `withDefaults` 默认 `"all"`）**：控制对外
  `change` 载荷形态，但底层内嵌 `TiForm` 固定收到 `changeMode: "diff"`（`TiBatchForm.vue:15-20`
  先 `omit` 外层 `changeMode` 再写死 `"diff"`）。`use-ti-batch-form-api.ts` 在收到 diff 后：
  - 外层为 `all`：克隆 `props.data` 并合并本次差异得到完整对象，再按已勾选字段键 `pickBy`；
  - 外层为 `diff`：只对本次差异 `pickBy` 已勾选键；
  - 过滤结果为空且 `props.data` 非空时发一次 `{}`（表示本次无勾选字段更新；`props.data` 本身为空
    时不发）；非空结果经 `!_.isEqual(props.data || {}, d2)` 判等后才发 `change`。
- **勾选与禁用**：勾选表变化走 `onNameChange` 更新内部勾选表后调用 `onFormChange({})` 重算
  并尝试发出 `change`（受上面判等约束）；视图层 `overrideVisibility` 设为 `"assign"`，未勾选
  字段的 `disabled` 与 `readonly` 都是基于勾选态的函数。

### 外观

- **`style`、`layoutHint`、`maxFieldNameWidth` 等布局属性**：透传给底层 `TiForm`，用法与
  普通表单一致。

### 回调

本组件 `BatchFormProps` 不声明回调函数 Props；字段标题勾选组件 `BatchFormName` 的 `name-change` 由内部 `onNameChange` 消费，不直接向外转发为 `name-change`。

### 嵌套

- 内部渲染单个 `TiForm`，把 `props`（去掉 `defaultFieldTitleBy` 与外层 `changeMode`）
  连同固定 `changeMode: "diff"`、`disabled` / `readonly` 判定函数和 `defaultFieldTitleBy`
  （`comType: "BatchFormName"`，`dynamic: true`）一起传入。
- 内部只监听 `TiForm` 的 `name-change`（勾选变化）与 `change`（表单值变化）；不对外暴露插槽。
- 组件根节点即内层 `TiForm`，`CommonProps` 的 `style` / `className` 作为 `FormProps` 透传给
  表单使用（源例 `style.width: "300px"` 生效）。

### 事件

- **`change`**：载荷为仅含勾中字段的数据对象（`Vars`）；字段值变化或勾选状态变化时触发。
  无勾中字段且原 `data` 非空时抛空对象 `{}`。

> 本组件同时继承 `CommonProps`，并复用 `TiForm` 的共享字段配置机制，含义见
> [共享 Props](../../10.concepts/02-common-props.md) 与
> [组件模型](../../10.concepts/01-component-model.md)。

## 更多例子

以下 JSON 配置与注册表 `exampleProps` 一一对应（源例未改的 `comConf` 原样保留）；下方 Vue 标签已把 JSON 字段内联展开为字面量 Props，与 JSON 逐项相等（`@` 事件监听为外层宿主绑定除外）。

### 批量修改表单（`simple`）

> **前置**：本例字段使用 `"#INPUT=..."` / `"#INPUT-INT=..."` / `"#TOGGLE=..."`
> 快捷语法，宿主须先执行 `init_ti_std_fields()`（`import { init_ti_std_fields } from '@site0/tijs'`）
> 再挂载；已实测先调用 `init_ti_std_fields()` 后本例挂载成功（htmlLen 4699、0 错误）。

**JSON 配置**

```json
{
  "data": { "age": 23, "name": "xiaobai" },
  "style": { "width": "300px" },
  "layoutHint": 1,
  "changeMode": "all",
  "maxFieldNameWidth": "120px",
  "fields": [
    "#INPUT=name/Name is for very long text",
    "#INPUT-INT=age/Age",
    "#TOGGLE=is_admin/Is Admin"
  ]
}
```

**Vue 标签**

```xml
<TiBatchForm
  :data="{ age: 23, name: 'xiaobai' }"
  style="width: 300px"
  :layout-hint="1"
  change-mode="all"
  max-field-name-width="120px"
  :fields="[
    '#INPUT=name/Name is for very long text',
    '#INPUT-INT=age/Age',
    '#TOGGLE=is_admin/Is Admin'
  ]"
/>
```

## 总结

`TiBatchForm` 适合「批量更新、只改指定字段」的场景：勾选框决定哪些字段参与更新，回传载荷
天然就是一份「部分更新」对象。普通单条记录编辑用 `TiForm`；需要编辑结构动态的对象用
`TiEditPairs`。它只是 `TiForm` 的一层勾选过滤封装，表单能力以 `TiForm` 为准。

## 延伸阅读

- **源码入口**
  - `src/lib/edit/batch-form/ti-batch-form-index.ts` —— 注册表信息与示例配置。
  - `src/lib/edit/batch-form/ti-batch-form-types.ts` —— `BatchFormProps`、
    `BatchFormEmitter`。
  - `src/lib/edit/batch-form/TiBatchForm.vue` —— 视图，接管字段标题为勾选框并组装表单。
  - `src/lib/edit/batch-form/use-ti-batch-form-api.ts` —— 勾选状态、字段过滤与回写。
  - `src/lib/edit/batch-form/name/` —— `BatchFormName` 勾选标题渲染组件。
- **相关文档**
  - 普通表单：[TiForm 表单](../shelf/ti-form.md)。
  - 事件回写规则：[事件绑定](../../10.concepts/03-event-binding.md)。
