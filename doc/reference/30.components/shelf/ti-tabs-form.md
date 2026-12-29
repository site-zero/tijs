---
title: TiTabsForm 标签表单
keywords: [标签表单, tabs form, TiTabsForm, 分页签表单, 多页录入, SHELF]
status: done
---

# TiTabsForm 标签表单

## 介绍

`TiTabsForm` 把一张表单切成多个页签：顶层 `fields` 数组里的**每一项自动变成一个标签页**，
标签文字取自该项的 `title`、图标取自 `titleIcon`、提示取自 `tip`；切到哪个页签，就把那个
字段组的 `fields` 交给一块 `TiGridFields` 渲染。它适合字段很多、想按「基本信息 / 联系信息 /
更多设置」分组收纳的录入界面。

它本质上是「`TiTabs` + `TiGridFields`」的组合，标签条可粘在顶部或底部，当前页签可以持久
化。`TabsFormProps` = `FormProps` + `TabsAspect`，所以除标签条外观外，表单参数与 `TiForm`
一致。

使用时需要注意：

- 顶层每个字段项应当是一个**字段组**（声明 `fields`），其标题就是标签名；普通字段直接放在
  顶层会变成一个空标签。
- 组件只向外转发 **`change`、`change-fields`、`name-change`** 三个事件：`dom-ready` 被内部测量函数
  `onDomReady` 消费后不再外发（实测外层 `onDomReady` 收到 0 次），`change-validate` 也**未转发**。
- 标签切换不改动 `data`，不同页签共享同一条记录；但切页会切换当前页签渲染的字段组——`data` 是
  唯一可靠数据源，未写入 `data` 的输入不保证跨页签保留（实测与前提见「总结」）。

源码目录：`src/lib/shelf/form/`（race：`SHELF`）。

## 例子

### JSON 配置

```json
{
  "data": {
    "name": "Stripes",
    "age": 5
  },
  "defaultComType": "TiInput",
  "fields": [
    {
      "title": "General",
      "fields": [
        {
          "title": "Name",
          "name": "name",
          "comType": "TiInput"
        }
      ]
    },
    {
      "title": "More",
      "fields": [
        {
          "title": "Habitat",
          "name": "habitat",
          "comType": "TiInput"
        }
      ]
    }
  ]
}
```

上面 JSON 是动态渲染 / schema 场景使用的 `comConf`（纯 Props 对象）。

### Vue 标签调用

```xml
<TiTabsForm
  :data="{
  name: 'Stripes',
  age: 5,
}"
  default-com-type="TiInput"
  :fields="[
  {
    title: 'General',
    fields: [
      {
        title: 'Name',
        name: 'name',
        comType: 'TiInput',
      },
    ],
  },
  {
    title: 'More',
    fields: [
      {
        title: 'Habitat',
        name: 'habitat',
        comType: 'TiInput',
      },
    ],
  },
]"
  @change="onChange"
/>
```

两组写法中的 Props 名称与取值一一对应；Vue 标签上的 `@` 事件监听是外层宿主绑定，不属于 `comConf` Props（事件回写规则见[事件绑定](../../10.concepts/03-event-binding.md)）。

## 控件参数

### 数据

- **`data`（`Vars`，默认 `{}`）**：整表共享的记录对象，所有页签读写同一份。
- **`fields`（`FieldRefer[]`）**：顶层数组每一项成为一个标签页；该项的 `title` / `titleIcon`
  / `tip` 渲染成标签，该项的 `fields` 是该页签内的字段组。
- 其余 `FormProps` 数据属性（`vars`、`title`、`tip`、`emptyRoadblock`、`fieldSetName`）同
  `TiGridFields`。

### 行为

- **`tabsAt`（`"top" | "bottom"`，默认 `"top"`）**：标签条贴在表单顶部还是底部。
- **`tabsAlign`（`"left" | "right" | "center"`，默认 `"center"`）**：标签组横向对齐（显式传给内层 `TiTabs`）。
- **`wrapTabs`（`boolean`，默认 `false`）**：标签过多时是否允许换行（显式传给内层 `TiTabs`）。
- **`tabItemSpace`（`AspectSize`，默认 `"m"`）**：标签之间间距分级（显式传给内层 `TiTabs`）。
- **`tabMaxWidth`（`string | number`，无默认值）**：**声明未接线**——模板里 `<TiTabs>` 只传了
  `tabsAt` / `tabsAlign` / `wrapTabs` / `tabItemSpace` 等，没有传 `tabMaxWidth`；实测传 `tabMaxWidth: "55px"`
  内层 `TiTabs` 的 `tabMaxWidth` prop 为 `undefined`。
- **`defaultTab`（`string | number`，无默认值）**：**声明未接线**——`onMounted` 只写
  `_current_tab.value = Keep.value.load() || _.first(TabItems.value)?.value`（`TiTabsForm.vue:52-57`），
  从不读取 `props.defaultTab`。实测传 `defaultTab: "tab-two"` 激活页仍是第一页 `'tab-one'`，且因它不是
  生效 prop 匹配不到标签属性过滤（`getCurrentFormProps` 只 omit `/^tab/` 键）而在根 DOM 多出
  `defaulttab="tab-two"` 属性。想指定初始页请用 `keepTab` 预置存储值，或直接在第一组放默认页。
- **`keepTab`（`KeepInfo | string`，无默认值）**：**已接线生效**。`useKeep(props.keepTab)` 在挂载时
  读取存储并优先于第一页（实测预置存储值后挂载恢复到 `'tab-two'`），每次切页 `Keep.value.save(tab.value)`
  保存当前标签的 `value`。标签 `value` 是顶层字段组的 `uniqKey`（`makeFieldUniqKey`：显式 `uniqKey` >
  `field.name`（字符串原样）> `_F${下标}`，如 `_F0`），不是 `title`；字符串 `keepTab` 支持 `"local: 键名"`
  前缀，缺省存 `sessionStorage`。
- 表单行为默认值（`TiTabsForm.vue:23-31` `withDefaults`）：`changeMode: "diff"`、`allowUndefinedFields: true`、
  `makeVirtualField: true`；其余同 `TiGridFields`（含 `tidyValueChange` 对未定义字段提前 return 的限制）。

### 外观

- **`className` / `style`**：`TopClass` 合并 `props.className` 并**硬编码包含 `'ti-tabs-form'` 和
  `'title-sticky'`** 以及 `` `tabs-at-${tabsAt}` ``，传给内层 `TiGridFields` 的 `className`；`props.style`
  传给 `TiGridFields` 的 `style`。示例常用 `foot-sticky`、`body-stretch` 配合吸附。
- 字段栅格外观（`bodyPartGap`、`bodyPartFontSize`、`fieldLayoutMode`、`maxFieldNameWidth`、
  `layoutHint` 等）会作为默认值下发给每个页签的 `TiGridFields`，单个页签可在其字段组上
  覆盖。

### 回调

- 同 `TiGridFields`：`whenGrid`、`fieldStatus`、`fieldStatusIcons`。

### 嵌套

- **顶层 `fields` 数组即页签定义**：每一项的 `title`（字符串/函数，经 `Util.selectValue` 解释）作为
  标签 `text`、`titleIcon` 作为标签 `icon`、`tip` 作为标签 `tip`（`getTabsFormItems`）；该组的 `fields`
  数组才作为当前页 `TiGridFields` 的 `fields` 渲染。普通无 `fields` 的字段放顶层会形成没有子字段的标签。
  顶层**不提供具名插槽**给调用方（内部自己占用 `TiGridFields` 的 `#head_ext` 或 `#foot_ext` 放标签条）。
- `getCurrentFormProps` 把当前页字段组克隆后去掉 `/^(title|tip)/` 的键，再 `_.defaults` 合并顶层去掉
  `/^tab/` 前缀后的 props——因此组上的 `bodyPartGap` 等组级配置会覆盖顶层同名默认值，而顶层 `keepTab`、
  `defaultTab`（不以 `tab` 小写开头时）不在 omit 规则里的键会一并下发到内层 `TiGridFields`（由 Vue 处理）。 

### 事件

- **`change`**：载荷 `Vars`；仅当前页签内 `TiGridFields` 触发 `change` 时转发（形态由 `changeMode`
  决定，默认 `"diff"`）。**纯点击标签切页不发 `change`**（`onTabChange` 只更新 `_current_tab` 和
  `Keep.save`，实测往返点击页签 `change` 次数不变）。
- **`change-fields`**：载荷 `FieldChange[]`；转发 `TiGridFields` 的 `change-fields`。
- **`name-change`**：载荷 `FieldChange`；字段标题可编辑时转发（由 `TiTabsForm.vue:122` 模板行内 emit）。
- **`dom-ready` 与 `change-validate` 均不向外发出**：`dom-ready` 在模板绑的是内部 `onDomReady`（量
  `.part-title` 和 `.part-foot` 高度算 `TabStyle` sticky 偏移，没有再 `emit`），`change-validate` 根本
  没有绑定监听；外部校验提示请直接监听底层表单或改在 `TiForm` / `TiGridFields` 层处理。


> 本组件同时继承 `CommonProps`，共享 Props 见
> [共享 Props](../../10.concepts/02-common-props.md)；表单字段参数明细见
> [TiGridFields 栅格字段组](./ti-grid-fields.md)。

## 更多例子

以下 JSON 配置与注册表 `exampleProps` 一一对应（源例未改的 `comConf` 原样保留）；下方 Vue 标签把 JSON 字段展开为字面量 Props（其余字段与 JSON 逐项相等，`@` 事件监听为外层宿主绑定除外），唯一例外是源例含 `keepAt` 的示例：JSON 原样保留源字段 `keepAt` 而 Vue 标签给出修正后可运行的 `keep-tab`，详见该示例下方引用块。

### 普通标签表单（`tabs`）

**JSON 配置**

```json
{
  "data": {
    "species": "Tiger",
    "age": 5,
    "name": "Stripes",
    "habitat": "Jungle",
    "diet": "Carnivore",
    "weight": "200 kg",
    "height": "1.2 meters",
    "color": "Orange with black stripes"
  },
  "title": "Simple Form With Sticky Title",
  "className": "body-stretch title-sticky foot-sticky",
  "tabsAt": "top",
  "keepAt": "Ti-Demo-Form-Tab-Current",
  "defaultComType": "TiInput",
  "bodyPartFontSize": "b",
  "bodyPartGap": "b",
  "fields": [
    {
      "title": "General",
      "titleIcon": "zmdi-bike",
      "uniqKey": "general",
      "fields": [
        { "title": "Age", "name": "age", "type": "Integer", "tip": "This is Age" },
        { "title": "Name", "name": "name", "tip": "This is Name", "required": true },
        { "title": "Title", "name": "title", "tip": "This is Title", "tipIcon": "zmdi-face" },
        { "title": "Brief", "name": "brief", "tip": "This is Brief" },
        { "title": "Client", "name": "client", "tip": "This is Client" },
        { "title": "Role", "name": "role", "tip": "This is Role" },
        { "title": "Email", "name": "email" },
        { "title": "Phone", "name": "phone", "tip": "This is Phone" }
      ]
    },
    {
      "title": "More",
      "titleIcon": "zmdi-pin-help",
      "uniqKey": "more",
      "layoutHint": 1,
      "fields": [
        { "title": "Habitat", "name": "habitat", "comType": "TiInput" },
        { "title": "Diet", "name": "diet", "comType": "TiInput" },
        { "title": "Weight", "name": "weight", "comType": "TiInput" },
        { "title": "Height", "name": "height", "comType": "TiInput" },
        { "title": "Color", "name": "color", "comType": "TiInput" }
      ]
    }
  ]
}
```

**Vue 标签**

```xml
<TiTabsForm
  :data="{
  species: 'Tiger',
  age: 5,
  name: 'Stripes',
  habitat: 'Jungle',
  diet: 'Carnivore',
  weight: '200 kg',
  height: '1.2 meters',
  color: 'Orange with black stripes',
}"
  title="Simple Form With Sticky Title"
  class-name="body-stretch title-sticky foot-sticky"
  tabs-at="top"
  keep-tab="Ti-Demo-Form-Tab-Current"
  default-com-type="TiInput"
  body-part-font-size="b"
  body-part-gap="b"
  :fields="[
  {
    title: 'General',
    titleIcon: 'zmdi-bike',
    uniqKey: 'general',
    fields: [
      {
        title: 'Age',
        name: 'age',
        type: 'Integer',
        tip: 'This is Age',
      },
      {
        title: 'Name',
        name: 'name',
        tip: 'This is Name',
        required: true,
      },
      {
        title: 'Title',
        name: 'title',
        tip: 'This is Title',
        tipIcon: 'zmdi-face',
      },
      {
        title: 'Brief',
        name: 'brief',
        tip: 'This is Brief',
      },
      {
        title: 'Client',
        name: 'client',
        tip: 'This is Client',
      },
      {
        title: 'Role',
        name: 'role',
        tip: 'This is Role',
      },
      {
        title: 'Email',
        name: 'email',
      },
      {
        title: 'Phone',
        name: 'phone',
        tip: 'This is Phone',
      },
    ],
  },
  {
    title: 'More',
    titleIcon: 'zmdi-pin-help',
    uniqKey: 'more',
    layoutHint: 1,
    fields: [
      {
        title: 'Habitat',
        name: 'habitat',
        comType: 'TiInput',
      },
      {
        title: 'Diet',
        name: 'diet',
        comType: 'TiInput',
      },
      {
        title: 'Weight',
        name: 'weight',
        comType: 'TiInput',
      },
      {
        title: 'Height',
        name: 'height',
        comType: 'TiInput',
      },
      {
        title: 'Color',
        name: 'color',
        comType: 'TiInput',
      },
    ],
  },
]"
/>
```

> **源例 `keepAt` 与演示 `keepTab` 的差异说明**：上方 JSON 原样保留注册表源例字段 `keepAt`
> （`ex-tabs-form-simple.ts:22`），但 `TabsFormProps` 并未声明 `keepAt`，`props.keepTab` 读不到它——
> 所以 JSON 原样运行不会启用页签记忆（`keepAt` 只会经表单配置层层下发）。下方 Vue 标签特意给出
> **修正后的可运行写法 `keep-tab="Ti-Demo-Form-Tab-Current"`**（对应 JSON 把 `"keepAt"` 改名为
> `"keepTab"` 即与 Vue 完全一致），并已实测 `keepTab` 能持久化恢复上次页签。

## 总结

`TiTabsForm` 适合单条记录字段多、需要按业务分组分页签录入的场景；字段少、一屏放下时直接
用 `TiForm` 更简单。页签之间共享同一份 `data`。**未提交的输入是否保留取决于 `data` 是否被父级回写**
（切页会切换当前页 `TiGridFields` 的 `fields` 配置，组件本身没有独立草稿缓存，三种时序均已实测）：

1. 输入后子控件尚未 emit（本地未提交输入）：切走再切回，输入框恢复为 `props.data` 中的初值（实测
   `'clicked-val'` 类本地未 emit 输入切回恢复 `'init'`，`change` 0 次）；
2. 子控件已 emit 且外层收到 `change`（如 diff `{ name: 'clicked-val' }`），但父级**未把值写回 `data`**：
   切回后同样恢复 `props.data` 初值（不保留）；
3. 父级在 `change` 中把结果合并写回 `data`：切回后保留新值（实测保留 `'emitted-A'`）。

个别相邻页若复用了同类型同位置的子组件实例，局部 ref 有时会被 Vue patch 保留，但这属于实例复用巧合，
**不要依赖**；约定就是「`data` 是唯一可靠数据源，受控回写 `data` 才不会丢输入」。需要的是「标签页里
各放一块完全独立的布局块」而非字段录入时，应改用 `TiLayoutTabs`。

## 延伸阅读

- **源码入口**
  - `src/lib/shelf/form/ti-tabs-form-index.ts` —— 注册表信息与示例配置。
  - `src/lib/shelf/form/ti-tabs-form-types.ts` —— `TabsFormProps`。
  - `src/lib/shelf/form/TiTabsForm.vue` —— 标签条与当前页签表单装配。
  - `src/lib/shelf/form/use-tabs-form.ts` —— 由顶层字段生成标签页、取出当前页签表单参数。
- **相关文档**
  - 单页签表单：[TiForm 表单](./ti-form.md)。
  - 字段栅格参数明细：[TiGridFields 栅格字段组](./ti-grid-fields.md)。
  - 布局意义上的标签页：[TiLayoutTabs 标签布局](./ti-layout-tabs.md)。
