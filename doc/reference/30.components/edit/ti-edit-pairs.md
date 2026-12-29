---
title: TiEditPairs 名值对编辑
keywords: [名值对编辑, EditPairs, TiEditPairs, 对象表单, JSON 编辑, 分组表单, tabs 表单, EDIT]
status: done
---

# TiEditPairs 名值对编辑

## 介绍

`TiEditPairs` 是编辑类（`EDIT`）控件，用来把一个普通 JavaScript 对象直接变成一张可编辑的
表单：传入 `value` 对象，它自动遍历对象的键，按值的类型挑合适的输入控件（布尔用开关、
数字用数字框、字符串用输入框、对象内嵌代码编辑器），不需要你手写一份字段定义。

它适合「拿到一个结构未知 / 多变的配置对象，先让用户改起来」的场景：环境变量、接口配置、
对象属性面板。需要按业务精细控制每个字段时，再改用 `TiForm` 手工排字段。

使用时需要注意：

- `value` 传字符串时会用 JSON5 解析成对象；传对象则直接使用。
- 嵌套对象默认一路递归展开成点路径字段（如 `general.name`），用 `fieldDepth` 控制递归
  层数。
- `formMode` 为 `"tabs"` 时必须配 `groups` 分组，否则没有可见的表单页。

源码目录：`src/lib/edit/pair/`。

## 例子

### JSON 配置

```json
{
  "value": {
    "name": "xiaobai",
    "age": 12,
    "actived": true
  }
}
```

上面 JSON 是动态渲染 / schema 场景使用的 `comConf`（纯 Props 对象）。

### Vue 标签调用

```xml
<TiEditPairs
  :value="{
  name: 'xiaobai',
  age: 12,
  actived: true,
}"
  @change="onChange"
/>
```

两组写法中的 Props 名称与取值一一对应；Vue 标签上的 `@` 事件监听是外层宿主绑定，不属于 `comConf` Props（事件回写规则见[事件绑定](../../10.concepts/03-event-binding.md)）。

## 控件参数

### 数据

- **`value`（`Vars | string`，无默认值）**：要编辑的对象；为字符串一律经 `JSON5.parse` 解析
  （`use-edit-pairs-api.ts:25-32`），传对象直接用，`null`/`undefined` 按 `{}` 处理。
- **`valueType`（`"obj" | "str" | "auto"`，默认 `"auto"`）**：仅用于算出内部计算属性
  `api.ValueType`（`"auto"` 时按 `value` 是否为字符串给出 `str`/`obj`），**当前版本没有任何
  消费方**：`change` 始终抛出底层表单回传的 `data` 对象（`Vars`），不会因为 `value` 是字符串
  就回传字符串——实测 `valueType: 'obj'` 配字符串 `'{"a":1}'` 仍解析为 `{a:1}` 按对象编辑。
- **`fieldDepth`（`number`，默认 `0`）**：递归展开普通对象（`_.isPlainObject`）的深度上限，
  条件是 `maxDepth <= 0 || depth < maxDepth`，其中 `depth = path.length`（`build-obj-form-fields.ts:24-32`）：
  - `0` 或负数：不限深度，全部非叶子对象递归成点路径字段；
  - `1`：`depth` 为 0 的顶层普通对象值仍会递归一次，到 `depth` 为 1 的子字段才停止——所以
    `general` 这个嵌套对象本身**不会**整体成字段。实测 `{ general: { name: 'a', phone: { work: '1', mobile: '2' } }, flag: true }`
    在 `fieldDepth: 0` 和 `2` 下都得到 `general.name`、`general.phone.work`、`general.phone.mobile`、`flag`；
    在 `fieldDepth: 1` 下得到 `general.name`、`general.phone`（对象，走 `TiCodeEditor`）、`flag`。
- **`fields`（`Record<string, FieldRefer>`，无默认值）**：按**完整点路径精确键**查
  `fields[kpath] || dft_fld`（`gen-obj-form-field.ts:50`），**没有前缀回退**：实测只配
  `fields: { general: { comType: 'TiLabel' } }` 时，`general.name` 仍是默认 `TiInput`，只有键名恰好
  为 `general` 的字段才会命中。值可为字段定义字符串快捷引用或字段对象（经 `useObjFields().getFieldBy` 解析）。
  另外生成字段时标题最终写为 `titles[kpath] || key`（末级键名），会覆盖 `fields[kpath]` 自带的
  `title`（见下条）。
- **`defaultFields`（`Partial<Record<FieldValueType, FieldRefer>>`，无默认值）**：按值类型覆盖默认
  控件映射。内置映射（`dft-obj-fields.ts`）为：`Boolean`→`TiToggle`、`Number`/`Integer`/`Float`→
  `TiInputNum`（其 `type` 统一为 `"Number"`）、`String`→`TiInput`、`Array`→`TiInputMultiLines`、
  `AMS`/`Timestamp`→`TiInputDateTime`、`Object`→`TiCodeEditor`（`comConf: { type: "json" }`）、
  `Raw`→`TiInput`。
- **`groups`（`EditPairsGroup[]`，无默认值）**：字段分组定义。每组形如 `{ text, value, fields }`，
  `fields` 是字段名列表，支持 `*` 通配、`^` 正则、`---` 分隔标签（由 `group_obj_fields` 处理）。
  在 `formMode: "form"` 时作为 `FormConfig.fields` 传给 `TiForm`（嵌套分组字段组）；`formMode`
  为 `"tabs"` 时建议配 `{ text: "Other", value: "o", fields: ["*"] }` 兜底未分组字段。
- **`titles` / `icons` / `tips`（`Record<string, ...>`，无默认值）**：同样按**完整点路径精确键**
  取值（无前缀回退）。`titles[kpath]` 或末级键名（二者都非空时）覆盖 `fld.title`；`icons[kpath]`
  非空时覆盖 `titleIcon`；`tips[kpath]` 非空时覆盖 `tip`（未给出 `icons`/`tips` 键时保留 `fields[kpath]`
  自带的 `titleIcon`/`tip`）。

### 行为

- **`readonly`（`boolean`，无默认值）**：若放在 `formConf.readonly` 中传给底层表单生效；
  `EditPairsProps` 顶层类型声明的 `readonly` **不会自动合并进 `FormConfig`**（`gui-edit-pairs-form.ts`
  只合并默认配置、`props.formConf` 与 `props.tabsConf`），顶层传 `readonly` 不会下发给表单。
- **`formMode`（`"tabs" | "form"`，默认 `"form"`）**：`"tabs"` 渲染 `TiTabsForm`，否则渲染 `TiForm`
  （`api.FormMode` 缺省回退 `"simple"`，模板走 `v-else` 的 `TiForm` 分支）。
- **`nameEditable`（`boolean`，无默认值）**：类型已声明，当前版本视图与字段构建均未接线
  （代码中无读取点），不支持编辑字段名，调用方不要依赖。
- **`newButton`（`ButtonProps`，无默认值）**：类型已声明，当前版本视图未接线（无读取点），
  不提供「新增键值对」按钮，调用方不要依赖。

### 外观

- **`formConf`（`Omit<FormProps, "data" | "fields">`，无默认值）**：底层 `TiForm` / `TiTabsForm`
  的补充配置，覆盖内置默认项。默认项实测为：`layoutHint: 1`、`maxFieldNameWidth: 80`、
  `bodyPartGap: "s"`、`style: { padding: "var(--ti-gap-m)" }`、`changeMode: "all"`、
  `fields`（构建后字段/分组）、`data`（解析后的 `ValueObj`）。
- **`tabsConf`（`TabsAspect`，无默认值）**：仅 `FormMode === "tabs"` 时通过 `_.assign(re, props.tabsConf)`
  **合进同一个 `FormConfig` 对象**（不是单独只给标签条的外观对象，若放入表单字段同名键也会覆盖表单配置）。
- `className` / `style` 等顶层 `CommonProps` 不在 `FormConfig` 装配中，根为单个 `TiForm` 或
  `TiTabsForm` 组件节点，`style` 走 fallthrough / 内层样式，请优先用 `formConf.style`。

### 回调

本组件不声明回调函数 Props（字段级控件通过 `fields` / `defaultFields` 配置，表单外观通过 `formConf` 配置）。

### 嵌套

- `formMode === "tabs"` 渲染 `<TiTabsForm v-bind="FormConfig" @change="onFormChange" />`（已修复转发）；
  否则渲染 `<TiForm v-bind="FormConfig" @change="onFormChange" />`。两者共用同一个 `onFormChange`。
- 组件自身不暴露插槽，不直接把字段 `change-fields` 等事件向外转发，对外只有 `change`。

### 事件

- **`change`**：载荷为底层表单回传的编辑后数据 `data`（`Vars`）。两种 `formMode` 都已接线转发：
  - `form`：`TiForm` 的 `change` → `onFormChange(data)` → `emit('change', data)`（默认 `FormConfig.changeMode` 为 `"all"`，载荷为合并后的整份对象，可被 `formConf.changeMode` 改为 `"diff"`）；
  - `tabs`：修复后模板显式绑定 `@change="onFormChange"` 于内部 `TiTabsForm`。修复前实测 tabs 模式子表单 emit `change` 外层收到 0 次；加上该绑定后实测外层收到 1 次且载荷原样一致。注意内层 [TiTabsForm](../shelf/ti-tabs-form.md) 纯切换页签本身不发 `change`，页内字段改动才发。


> 类型上继承 `TabsAspect`（`TabsFormProps` 的表单字段集合适用于 `tabsConf`）与表单配置；
> 顶层 `CommonProps` 字段未并入 `FormConfig`，根样式建议经 `formConf.style` 传入。共享概念见
> [共享 Props](../../10.concepts/02-common-props.md)。

## 更多例子

以下 JSON 配置与注册表 `exampleProps` 一一对应（源例未改的 `comConf` 原样保留）；下方 Vue 标签已把 JSON 字段内联展开为字面量 Props，与 JSON 逐项相等（`@` 事件监听为外层宿主绑定除外）。

### 简单对象（`simple`）

**JSON 配置**

```json
{
  "value": {
    "name": "xiaobai",
    "age": 12,
    "website": "www.site0.xyz",
    "actived": true
  }
}
```

**Vue 标签**

```xml
<TiEditPairs
  :value="{ name: 'xiaobai', age: 12, website: 'www.site0.xyz', actived: true }"
/>
```

### 分组表单（`groups`）

**JSON 配置**

```json
{
  "formMode": "form",
  "groups": [
    { "text": "General", "value": "g", "fields": ["general.*"] },
    { "text": "Address", "value": "a", "fields": ["address.*"] },
    { "text": "Other", "value": "o", "fields": ["*"] }
  ],
  "value": {
    "general": {
      "name": "xiaobai",
      "title": "XiaoBai",
      "age": 12,
      "website": "www.site0.xyz",
      "actived": true
    },
    "address": {
      "city": "Beijing",
      "street": "My Home Is Here",
      "postcode": "10086",
      "email": "zozoh@site0.xyz",
      "mobile": "13910110054",
      "phone": "88765543"
    },
    "note": "xxx",
    "comment": "hello world"
  }
}
```

**Vue 标签**

```xml
<TiEditPairs
  form-mode="form"
  :groups="[
    { text: 'General', value: 'g', fields: ['general.*'] },
    { text: 'Address', value: 'a', fields: ['address.*'] },
    { text: 'Other', value: 'o', fields: ['*'] }
  ]"
  :value="obj"
/>
```

### 标签页表单（`tabs`）

**JSON 配置**

```json
{
  "formMode": "tabs",
  "groups": [
    { "text": "General", "value": "g", "fields": ["general.*"] },
    { "text": "Address", "value": "a", "fields": ["address.*"] },
    { "text": "Other", "value": "o", "fields": ["*"] }
  ],
  "value": {
    "general": {
      "name": "xiaobai",
      "title": "XiaoBai",
      "age": 12,
      "website": "www.site0.xyz",
      "actived": true
    },
    "address": {
      "city": "Beijing",
      "street": "My Home Is Here",
      "postcode": "10086",
      "email": "zozoh@site0.xyz",
      "mobile": "13910110054",
      "phone": "88765543"
    },
    "note": "xxx",
    "comment": "hello world"
  }
}
```

**Vue 标签**

```xml
<TiEditPairs
  form-mode="tabs"
  :groups="[
    { text: 'General', value: 'g', fields: ['general.*'] },
    { text: 'Address', value: 'a', fields: ['address.*'] },
    { text: 'Other', value: 'o', fields: ['*'] }
  ]"
  :value="obj"
/>
```

## 总结

`TiEditPairs` 适合「结构动态、先跑起来再说」的对象编辑：拿到对象自动生成表单，省去手写
字段定义。需要固定业务字段、校验规则、复杂布局时，直接用 `TiForm` 更可控；需要编辑一段
裸 JSON 文本而非结构化对象时，改用 `TiCodeEditor`。注意 `readonly` 顶层不会自动透传，`nameEditable`、`newButton`
当前未接线，不要依赖它们做「新增键值对」交互。

## 延伸阅读

- **源码入口**
  - `src/lib/edit/pair/ti-edit-pairs-index.ts` —— 注册表信息与示例配置。
  - `src/lib/edit/pair/edit-pairs-types.ts` —— `EditPairsProps`、`EditPairsEmitter`、
    `EditPairsGroup`。
  - `src/lib/edit/pair/TiEditPairs.vue` —— 视图，按 `formMode` 切换 `TiForm` / `TiTabsForm`。
  - `src/lib/edit/pair/use-edit-pairs-api.ts` —— 输入值归一化与形态判断。
  - `src/lib/edit/pair/gui-edit-pairs-form.ts` —— 表单配置装配。
  - `src/lib/edit/pair/support/` —— 字段递归构建、分组、按值类型挑控件。
- **相关文档**
  - 手工排字段的普通表单：[TiForm 表单](../shelf/ti-form.md)。
  - 字段控件注册表机制：[组件模型](../../10.concepts/01-component-model.md)。
  - 事件回写规则：[事件绑定](../../10.concepts/03-event-binding.md)。
