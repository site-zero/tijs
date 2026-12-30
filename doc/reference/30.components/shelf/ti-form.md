---
title: TiForm 表单
keywords: [表单, form, TiForm, 字段录入, 记录编辑, SHELF, 级联, 联动, 动态选项, 选项过滤, optionFilter, optionKeepRaw]
status: done
---

# TiForm 表单

## 介绍

`TiForm` 是最常见的「编辑一条记录」的容器：顶部一个标题、中间一排字段、底部一行提示，
整体就是一块 `TiGridFields`。它把栅格字段组的默认值（差异通知、允许未定义字段、自动补
虚拟字段）调好，再加上粘性表头表尾的观感，让你用最少的配置拼出一个录入表单。

它本身不发明新能力：`FormProps` 就是 `GridFieldsProps`，字段怎么排布、怎么联动、怎么
校验，全部继承自 `TiGridFields`；本篇只标注差异，参数明细请回看那一篇。

使用时需要注意：

- 它是 `TiGridFields` 的薄封装，字段定义仍写在 `fields` 数组里，值仍从 `data` 取、经
  `change` 事件带出。
- 表头表尾是否粘性由外部 `className`（如 `title-sticky`）控制，组件本身只负责渲染。
- 字段较多、想分页签收纳时，改用 `TiTabsForm`。

源码目录：`src/lib/shelf/form/`（race：`SHELF`）。

## 例子

### JSON 配置

```json
{
  "data": {
    "species": "Tiger",
    "age": 5,
    "name": "Stripes"
  },
  "title": "Simple Form With Sticky Title",
  "className": "title-sticky",
  "fields": [
    {
      "title": "Species",
      "name": "species",
      "required": true,
      "comType": "TiInput"
    },
    {
      "title": "Age",
      "name": "age",
      "type": "Integer",
      "comType": "TiInput"
    },
    {
      "title": "Name",
      "name": "name",
      "comType": "TiInput"
    }
  ]
}
```

上面 JSON 是动态渲染 / schema 场景使用的 `comConf`（纯 Props 对象）。

### Vue 标签调用

```xml
<TiForm
  :data="{
  species: 'Tiger',
  age: 5,
  name: 'Stripes',
}"
  title="Simple Form With Sticky Title"
  class-name="title-sticky"
  :fields="[
  {
    title: 'Species',
    name: 'species',
    required: true,
    comType: 'TiInput',
  },
  {
    title: 'Age',
    name: 'age',
    type: 'Integer',
    comType: 'TiInput',
  },
  {
    title: 'Name',
    name: 'name',
    comType: 'TiInput',
  },
]"
  @change="onChange"
/>
```

两组写法中的 Props 名称与取值一一对应；Vue 标签上的 `@` 事件监听是外层宿主绑定，不属于 `comConf` Props（事件回写规则见[事件绑定](../../10.concepts/03-event-binding.md)）。

## 控件参数

### 数据

- 与 `TiGridFields` 完全一致：`data`、`fields`、`vars`、`fieldSetName`、`title`、`tip`、
  `emptyRoadblock` 等。字段定义写法见
  [TiGridFields 栅格字段组](./ti-grid-fields.md)。

### 行为

- **`changeMode`（`"diff" | "all"`，本组件默认 `"diff"`）**：本组件在此显式设为 `"diff"`，
  只向外抛差异。
- **`allowUndefinedFields`（`boolean`，`TiForm.vue:12` `withDefaults` 默认 `true`）** 与
  **`makeVirtualField`（`true | (change) => field`，`TiForm.vue:13` `withDefaults` 默认 `true`）**：
  这两个默认值在本组件确实存在（底层 `TiGridFields` 自身只默认 `allowUndefinedFields: true`），
  但**同样受 `tidyValueChange` 提前 return 限制**：子控件抛出的字段若在编译后字段表里查不到，
  会在 `use-field-change.ts:307-313` 直接发 `change-validate`（`FIELD_UNDEFINED`）并 return，
  不会走到后面的放行与虚拟字段构造分支（详见 `TiGridFields` 的「行为」）。不要依赖它们放行
  未声明的顶层字段改动。
- `change` 载荷为合并后的整条记录还是差异由 `changeMode` 决定（本组件默认 `"diff"`）。
- 其余行为开关（`blockInvalid`、`linkFields`、`ignoreActivedField` 等）同 `TiGridFields`；
  `linkFields` 清空子字段与 `optionFilter` 过滤候选是两件可组合的事，见「嵌套」与
  [options-cascade](../../40.features/options/options-cascade.md)。

### 外观

- 与 `TiGridFields` 一致：`bodyPartGap`、`bodyPartFontSize`、`bodyPartDense`、
  `fieldLayoutMode`、`maxFieldNameWidth`、`layoutHint` 等。

### 回调

- 与 `TiGridFields` 一致：`whenGrid`、`fieldStatus`、`fieldStatusIcons`。

### 嵌套

子控件由 `fields` 字段配置数组进入（每个 field 项用 `comType` + `comConf` 指定录入控件）：

- **字段项动态配置**：field 项可开启 `dynamic: true`，用当前表单数据解释 `comConf`——例如
  `comConf: { optionFilter: { type: "=cate0" }, optionKeepRaw: true }` 会按 `data.cate0` 过滤
  候选（上下文为 `{...data, $vars, $field}`）；过滤自定义字段需 `optionKeepRaw: true`。
- **`linkFields` 与 `optionFilter`**：`linkFields` 清空子字段与 `optionFilter` 过滤候选是两件
  可组合的事——前者在字段变更时改字段值，后者让子字段只看到当前父级下的候选。完整做法见
  [options-cascade](../../40.features/options/options-cascade.md)，联动规则见
  [use-field-change](../../40.features/field/use-field-change.md)，过滤规则见
  [use-options-filter](../../40.features/options/use-options-filter.md)。

并提供一个透传插槽：

- **`#head`**：`TiForm` 模板始终向 `TiGridFields` 提供一个 `#head` 插槽，内部渲染调用方的
  `<slot name="head">`；实测调用方不传 `#head` 时，`TiGridFields` 仍正常回退渲染 `title` 到 `.part-title`。
- 其余（`#head_ext` / `#foot_ext` / `#foot`）由 `TiGridFields` 提供，`TiForm` 未额外
  透传，需要时直接用 `TiGridFields`。

`className` / `style` 等通过 `v-bind="props"` 直接传给内层 `TiGridFields`（根节点即 `TiGridFields`）。
组件通过 `defineExpose` 暴露 `getUsedFields()`，返回编译后的平铺字段列表。

### 事件

`TiForm` 把 `TiGridFields` 的事件原样向外转发，载荷形态一致：

- **`change`**：载荷 `Vars`，改动并通过校验后触发。
- **`change-fields`**：载荷 `FieldChange[]`，本次改动涉及的字段列表。
- **`change-validate`**：载荷 `{name, uniqKey, type, text}`（如未定义字段时 `type` 为 `"error"`、
  `name` 为 `"-unknown-"`），字段校验失败时触发；本组件 5 个 `TiGridFields` 事件**全部转发**
  （含 `change-validate` 与 `dom-ready`，这一点与 `TiTabsForm` 不同）。
- **`name-change`**：载荷 `FieldChange`，字段标题可编辑时触发。
- **`dom-ready`**：载荷 `{el, main}`，挂载后触发一次。

> 本组件同时继承 `CommonProps`，共享 Props 见
> [共享 Props](../../10.concepts/02-common-props.md)；字段级参数明细见
> [TiGridFields 栅格字段组](./ti-grid-fields.md)，本篇不再罗列。

## 更多例子

下面覆盖 `TiForm` 的典型配置模式；`fields` 按演示目标保留最小完整字段集，`data` 同步只留保留字段的键。Vue 标签 Props 键与 JSON 一一对应（长结构 `fields` 也已内联为与 JSON 等价的字面量）。完整字段见各示例源码指针。

### 简单表单（`simple`）

**JSON 配置**

```json
{
  "changeMode": "diff",
  "data": {"species": "Tiger", "age": 5},
  "title": "Simple Form With Sticky Title",
  "className": "title-sticky",
  "fields": [
    {"title": "Species", "name": "species", "required": true, "comType": "TiInput"},
    {"title": "Age", "name": "age", "type": "Integer", "comType": "TiInput"}
  ]
}
```

**Vue 标签**

```xml
<TiForm
  change-mode="diff"
  :data="{species: 'Tiger', age: 5}"
  title="Simple Form With Sticky Title"
  class-name="title-sticky"
  :fields="[{title: 'Species', name: 'species', required: true, comType: 'TiInput'}, {title: 'Age', name: 'age', type: 'Integer', comType: 'TiInput'}]"
/>
```

> 文档为精简示意（fields 保留源例前 2 个字段）；完整配置与源配置见源码 `src/lib/shelf/form/example/ex-form-simple.ts`（exampleProps key：`simple`）。

### 动态字段标题（`dynamic_title`）

**JSON 配置**

```json
{
  "changeMode": "diff",
  "data": {"species": "fish", "age": 5, "name": "Stripes"},
  "title": "Simple Form With Sticky Title",
  "className": "title-sticky",
  "maxFieldNameWidth": 100,
  "fields": [
    {
      "title": "Species",
      "name": "species",
      "required": true,
      "comType": "TiDroplist",
      "comConf": {
        "prefixIconForClean": true,
        "options": [
          {"value": "otter", "text": "Otter", "icon": "fas-otter"},
          {"value": "fish", "text": "Fish", "icon": "fas-fish"},
          {"value": "dragon", "text": "Dragon", "icon": "fas-dragon"}
        ]
      }
    },
    {
      "title": [
        ["Fish Age", {"data.species": "fish"}],
        ["Dragon Age", {"data.species": "dragon"}],
        "Age"
      ],
      "name": "age",
      "type": "Integer",
      "comType": "TiInput"
    },
    {"title": "->${data.species<string:start>?} Name", "name": "name", "comType": "TiInput"}
  ]
}
```

**Vue 标签**

```xml
<TiForm
  change-mode="diff"
  :data="{species: 'fish', age: 5, name: 'Stripes'}"
  title="Simple Form With Sticky Title"
  class-name="title-sticky"
  :max-field-name-width="100"
  :fields="[{title: 'Species', name: 'species', required: true, comType: 'TiDroplist', comConf: {prefixIconForClean: true, options: [{value: 'otter', text: 'Otter', icon: 'fas-otter'}, {value: 'fish', text: 'Fish', icon: 'fas-fish'}, {value: 'dragon', text: 'Dragon', icon: 'fas-dragon'}]}}, {title: [['Fish Age', {'data.species': 'fish'}], ['Dragon Age', {'data.species': 'dragon'}], 'Age'], name: 'age', type: 'Integer', comType: 'TiInput'}, {title: '->${data.species<string:start>?} Name', name: 'name', comType: 'TiInput'}]"
/>
```

> 示例演示 `TextArm` 条件标题与 `Tmpl` 模板标题（均随 `data` 重算）。为让 `TextArm` 的 `fish` 与 `dragon`
> 两个分支都能在页面上选中，`options` 保留覆盖这两个分支的前 3 项，`fields` 只留 3 个动态标题字段。

> 文档为精简示意（options 保留覆盖两个动态标题分支的前 3 项，fields 保留 3 个动态标题字段）；完整配置与源配置见源码 `src/lib/shelf/form/example/ex-form-dynamic-title.ts`（exampleProps key：`dynamic_title`）。

## 总结

`TiForm` 适合单条记录的标准录入：一行标题、若干字段、一行提示，顶部底部可粘性。需要把
字段按业务分组收进多个页签时用 `TiTabsForm`；需要直接控制栅格轨道、字段组外观、插槽位置
时用底层的 `TiGridFields`；只读回显一条记录则不必用表单，`TiGridFields` 配合只读字段即可。

## 延伸阅读

- **源码入口**
  - `src/lib/shelf/form/ti-form-index.ts` —— 注册表信息与示例配置。
  - `src/lib/shelf/form/ti-form-types.ts` —— `FormProps`（即 `GridFieldsProps`）。
  - `src/lib/shelf/form/TiForm.vue` —— 对 `TiGridFields` 的封装与事件转发。
- **相关文档**
  - 全部字段 / 外观 / 事件参数明细：[TiGridFields 栅格字段组](./ti-grid-fields.md)。
  - 分页签收纳的表单：[TiTabsForm 标签表单](./ti-tabs-form.md)。
  - 字段级级联与动态选项：[options-cascade](../../40.features/options/options-cascade.md)。
  - 选项过滤流水线：[use-options-filter](../../40.features/options/use-options-filter.md)。
  - 联动清空子字段：[use-field-change](../../40.features/field/use-field-change.md)。
  - 共享 Props：[共享 Props](../../10.concepts/02-common-props.md)。
