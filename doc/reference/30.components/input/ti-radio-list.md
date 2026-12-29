---
title: TiRadioList 单选列表
keywords: [单选列表, 单选框, radio, TiRadioList, 单选, 选项组, 纵向单选]
status: done
---

# TiRadioList 单选列表

## 介绍

`TiRadioList` 用纵向列表提供单选交互（内部 `TiList` 以 `:multi="true"`、`:max-checked="1"` 的方式实现单选）。
**两个关键现状：`readonly` 已修复为完整只读拦截；`minChecked` 和 `maxChecked` 两个 Props 运行时都未透传生效——单选可以取消，清空后 `change` 载荷为 `null`。**
- 组件 `race` 为 `INPUT`，源码目录为 `src/lib/input/radiolist/`。
- 取消选择的精确手势：普通点击已选行文本不会取消；点击已选行的勾选圆标（`.as-check`）或点击列表空白背景会取消并发 `null`。

## 例子

先给一份最小可用配置，同时给出 schema / `comConf` 的 JSON 形态与 Vue 模板形态（两者配置项等价，Vue 片段附 `@change` 监听入口）：

### JSON 配置

```json
{
  "value": 2,
  "options": [
    {
      "value": 1,
      "text": "Cat"
    },
    {
      "value": 2,
      "text": "Dog"
    }
  ]
}
```

初值 `2` 选中第二行 `Dog`；点击第一行 `.as-text` 发出 `change(1)`。

### Vue 标签调用

```xml
<TiRadioList
  :value="2"
  :options="[{value: 1, text: 'Cat'}, {value: 2, text: 'Dog'}]"
  @change="onChange"
/>
```

（Vue 标签片段的 props 绑定与上面的 JSON `comConf` 一一对应；`@change` 为可选事件监听示例。）

## 控件参数

> 机械共享 Props（尺寸、颜色、样式、提示、禁用等横切字段）不在此逐一复制，见 [共享 Props](../../10.concepts/02-common-props.md)。`readonly` 因涉及本组只读契约在本篇「行为」单列。

### 数据

- **`value`（`TableRowID | null`，默认 `undefined`（清空发出 `null`））**：当前选中的值（标量 ID，非数组）。内部 `value` 无统一 `withDefaults` 默认。
- **`options`（`OptionsInput`（`string | DictName | DictSetup | Vars[]`），默认 无）**：选项来源（内联数组或命名字典配置）。与 `TiCheckList` 一样先经字典加载与 `useStdListItem(props).toStdItems` 标准化。
- **`dictVars`（`Vars`，默认 无）**：命名字典变量参数。
- **`getValue` / `getText`（`string | ((item, index) => any)`，默认 标准字段回退）**：行值与行文本的映射字段（在 `toStdItems` 标准化阶段生效，尽管 `use-radio-list.ts` 的 `ListConfig` 里 `getIcon/getText/getTip` 被注释，实测 `getValue: 'code', getText: 'label'` 仍正常显示 `label` 并发出 `'C1'`）。
- **getOption*（四个 getter）**：与 `TiCheckList` 同理：`getOptionValue`/`getOptionText` 只进 `useOptions` 字典构建，不改变列表行显示与选中 ID 提取；请用 `getValue`/`getText`。
- **`emptyRoadblock`（`RoadblockProps`，默认 无）**：空数据时的路障块配置：`use-checklist.ts:18` / `use-radio-list.ts:18` 把 `props.emptyRoadblock` 放进 `ListConfig` 传给内层 `TiList` 消费（注意：与 `TiInputMultiLines` 未接线的同名 Prop 不同，列表组件这里生效）。
- **`showIndexFrom`（`number`，默认 无）**：列表序号起始值，模板显式绑定 `:showIndexFrom="props.showIndexFrom"`（`TiCheckList.vue:61` / `TiRadioList.vue:50`）传给 `TiList` 控制序号起点。
- **`getOptionIcon`（`string | Convertor<Vars, IconInput | undefined>`，默认 未设默认（`undefined`））**：类型链继承声明，但本组件选择主链在 `onSelect` 直接按行值与 `props.value` 比对发 `change`，未把该字段接入选择校验或行字段映射，配置后不保证生效。
- **`getOptionTip`（`string | Convertor<Vars, string | undefined>`，默认 未设默认（`undefined`））**：类型链继承声明，但本组件选择主链在 `onSelect` 直接按行值与 `props.value` 比对发 `change`，未把该字段接入选择校验或行字段映射，配置后不保证生效。
- **`getTip`（`string | Convertor<Vars, string | undefined>`，默认 未设默认（`undefined`））**：声明于类型链，但 `use-radio-list.ts` 的 `ListConfig` 中 `getIcon`/`getText`/`getTip` 三行均被注释，未下发给 `TiList`；行字段映射建议依赖 `toStdItems` 默认字段或 `getValue`/`getText` 标准项预处理说明。
- **`maxChecked`（`number`，默认 未设默认（`undefined`））**：类型链声明字段，未进入本组件 `ListConfig` 且模板未绑定 `props.maxChecked`；未接入列表渲染/选择主链，配置后不保证生效。
- **`mustInOptions`（`boolean`，默认 未设默认（`undefined`））**：类型链继承声明，但本组件选择主链在 `onSelect` 直接按行值与 `props.value` 比对发 `change`，未把该字段接入选择校验或行字段映射，配置后不保证生效。
- **`getOptionText`（`string | Convertor<Vars, string | undefined>`，默认 未设默认（`undefined`））**：类型链继承声明，但本组件选择主链在 `onSelect` 直接按行值与 `props.value` 比对发 `change`，未把该字段接入选择校验或行字段映射，配置后不保证生效。
- **`getOptionValue`（`string | ((item: Vars, index: number) => any)`，默认 未设默认（`undefined`））**：类型链继承声明，但本组件选择主链在 `onSelect` 直接按行值与 `props.value` 比对发 `change`，未把该字段接入选择校验或行字段映射，配置后不保证生效。
- **`minChecked`（`number`，默认 未设默认（`undefined`））**：类型链声明字段，未进入本组件 `ListConfig` 且模板未绑定 `props.minChecked`；未接入列表渲染/选择主链，配置后不保证生效。

### 行为

- **`readonly`（`any`（`ReadonlyProps` Match），默认 `false`）**：组件用 `useReadonly(props).isReadonly(props.value)` 求 `isReadonly`：模板 `:can-select="!isReadonly"` 传给 `TiList`，且 `onSelect` 首行 `if (isReadonly.value) return;` 拦截所有选择/取消回调。实测只读下点行、点 `.as-check`、点列表空白全部 0 `change`。
- **minChecked（声明但未生效）**：虽然类型继承了 `minChecked`，但模板没有向 `TiList` 传 `min-checked`，因此设置 `minChecked: 1` **不能**阻止取消最后选中项——实测 `minChecked: 1` 点已选行 `.as-check` 仍发出 `null`。`done` 页面如实记录此未接线现状，不给「至少保留一项」的承诺。
- **maxChecked（被固定值覆盖）**：模板硬编码 `:max-checked="1"` 而没有绑定 `props.maxChecked`，传其他数值同样不生效。
- **取消与切换路径（实测）**：内部 `:multi="true"` 但单选受 `max-checked=1` 约束：点击另一行 `.as-text` 发出新标量 ID；点击**已选中**行的 `.as-text` 不取消、0 `change`；点击已选行的 `.as-check` 走 `toggleId` 清空并发 `null`；点击 `.ti-list` 列表空白（`OnItemCancel`）也清空发 `null`。`onSelect` 内有 `_.isEqual(val, props.value)` 判断，受控回写 `null` 后重复点空白不会重复发 `null`。
- **`allowUserSelect`（`boolean`，默认 未设默认（`undefined`））**：在 `use-checklist.ts` / `use-radio-list.ts` 中作为 `ListConfig.allowUserSelect` 显式传给内层 `TiList` 消费。
- **`autoI18n`（`boolean`，默认 未设默认（`undefined`））**：在 `use-checklist.ts` / `use-radio-list.ts` 中作为 `ListConfig.autoI18n` 显式传给内层 `TiList` 消费。
- **`autoScrollIntoView`（`boolean`，默认 未设默认（`undefined`））**：类型链声明字段，未进入本组件 `ListConfig` 且模板未绑定 `props.autoScrollIntoView`；未接入列表渲染/选择主链，配置后不保证生效。
- **`canHover`（`boolean`，默认 `true`）**：在 `use-checklist.ts` / `use-radio-list.ts` 中作为 `ListConfig.canHover` 显式传给内层 `TiList` 消费。
- **`getRowType`（`GetDataLogicTypeOptions`，默认 未设默认（`undefined`））**：类型链声明字段，未进入本组件 `ListConfig` 且模板未绑定 `props.getRowType`；未接入列表渲染/选择主链，配置后不保证生效。
- **`highlightChecked`（`boolean`，默认 `true`）**：在 `use-checklist.ts` / `use-radio-list.ts` 中作为 `ListConfig.highlightChecked` 显式传给内层 `TiList` 消费。
- **`scrollViewPort`（`(() => HTMLElement | undefined)`，默认 未设默认（`undefined`））**：类型链声明字段，未进入本组件 `ListConfig` 且模板未绑定 `props.scrollViewPort`；未接入列表渲染/选择主链，配置后不保证生效。
- **`styleSheet`（`string | CssSheet[]`，默认 未设默认（`undefined`））**：在本组件 SFC 模板中被显式读取绑定（`src/lib/input/radiolist/TiRadioList.vue`），传给内层组件或参与渲染。
- **`textAsHtml`（`boolean`，默认 `true`）**：在 `use-checklist.ts` / `use-radio-list.ts` 中作为 `ListConfig.textAsHtml` 显式传给内层 `TiList` 消费。
- **`head`（`TextFragment`，默认 未设默认（`undefined`））**：在本组件 SFC 模板中被显式读取绑定（`src/lib/input/radiolist/TiRadioList.vue`），传给内层组件或参与渲染。
- **`tail`（`TextFragment`，默认 未设默认（`undefined`））**：在本组件 SFC 模板中被显式读取绑定（`src/lib/input/radiolist/TiRadioList.vue`），传给内层组件或参与渲染。

### 外观

- **`size` / `borderStyle` / `highlightChecked` / `canHover` / `textAsHtml`（见说明，默认 `size` 无默认，`borderStyle: "solid"`，其余布尔为 `true`）**：与 `TiCheckList` 同源透传给 `TiList`；`size` 已在 `ListAspect`（`ti-list-types.ts:87`）声明并生效。
- **`textFormat`（`string`，默认 `"<em>${text}</em><abbr>${tip}</abbr>"`）**：默认行文本 HTML 模板（`use-list.ts:122`）。
- **`borderStyle`（`CssBorderStyle | null`，默认 `solid`）**：在 `use-checklist.ts` / `use-radio-list.ts` 中作为 `ListConfig.borderStyle` 显式传给内层 `TiList` 消费。
- **`forceShowRowIconPart`（`"auto" | "no" | "yes"`，默认 未设默认（`undefined`））**：类型链声明字段，未进入本组件 `ListConfig` 且模板未绑定 `props.forceShowRowIconPart`；未接入列表渲染/选择主链，配置后不保证生效。
- **`getIcon`（`string | Convertor<Vars, IconInput | undefined>`，默认 未设默认（`undefined`））**：声明于类型链，但 `use-radio-list.ts` 的 `ListConfig` 中 `getIcon`/`getText`/`getTip` 三行均被注释，未下发给 `TiList`；行字段映射建议依赖 `toStdItems` 默认字段或 `getValue`/`getText` 标准项预处理说明。
- **`markerIcons`（`"auto" | [IconInput, IconInput]`，默认 未设默认（`undefined`））**：类型链声明字段，未进入本组件 `ListConfig` 且模板未绑定 `props.markerIcons`；未接入列表渲染/选择主链，配置后不保证生效。
- **`tipWidth`（`string`，默认 未设默认（`undefined`））**：在 `use-checklist.ts` / `use-radio-list.ts` 中作为 `ListConfig.tipWidth` 显式传给内层 `TiList` 消费。

### 回调

本组件无专属函数回调参数。

### 嵌套

本组件未向外部提供模板插槽（`#head`/`#tail` 插槽不渲染）；如需头尾文本可传 `TextFragment` 形式的 `head` / `tail` 属性（来自共享列表配置）。

### 事件

- **`change`**（载荷 `TableRowID | null`）：选中另一行时发出该项 ID；通过勾选标记或列表空白取消当前选中时发出 `null`。`onSelect` 对结果与 `props.value` 做相等比较（相等不发），只读时直接拦截不发。

## 更多例子

下面逐个对应 `ti-xxx-index.ts` 中的 `exampleProps`（示例名与注册表 `name` 保持一致，JSON 为 `comConf` 原文，Vue 为等价标签写法）。

与 `TiCheckList` 相同：注册表源文件写的是 `data`（未在 `RadioListProps` 声明，靠 `$attrs` 落到 `TiList`），下面示例统一换成等价的正式 `options` 字段（数组内容不变），示例名与注册表 `simple` / `with-icon` / `with-tip` 一致。

### i18n:simple（`simple`）

**JSON 配置**

```json
{
  "size": "b",
  "value": 1,
  "options": [
    {
      "value": 1,
      "text": "This is a DOG"
    },
    {
      "value": 2,
      "text": "This is a CAT"
    },
    {
      "value": 3,
      "text": "This is a HIPPO"
    },
    {
      "value": 4,
      "text": "This is a FROG"
    },
    {
      "value": 5,
      "text": "This is a LIZARD"
    },
    {
      "value": 6,
      "text": "This is a FISH"
    }
  ]
}
```

**Vue 标签**

```xml
<TiRadioList
  size="b"
  :value="1"
  :options="[{value: 1, text: 'This is a DOG'}, {value: 2, text: 'This is a CAT'}, {value: 3, text: 'This is a HIPPO'}, {value: 4, text: 'This is a FROG'}, {value: 5, text: 'This is a LIZARD'}, {value: 6, text: 'This is a FISH'}]"
  @change="onChange"
/>
```

初始 `value: 1` 选中 Dog；点击其他行 `.as-text` 切换标量值。

### i18n:ti-check-list-example-with-icon（`with-icon`）

**JSON 配置**

```json
{
  "size": "b",
  "value": 3,
  "options": [
    {
      "value": 1,
      "text": "This is a DOG",
      "icon": "fas-dog"
    },
    {
      "value": 2,
      "text": "This is a CAT",
      "icon": "fas-cat"
    },
    {
      "value": 3,
      "text": "This is a HIPPO",
      "icon": "fas-hippo"
    },
    {
      "value": 4,
      "text": "This is a FROG",
      "icon": "fas-frog"
    },
    {
      "value": 5,
      "text": "This is a LIZARD"
    },
    {
      "value": 6,
      "text": "This is a FISH",
      "icon": "fas-fish"
    }
  ]
}
```

**Vue 标签**

```xml
<TiRadioList
  size="b"
  :value="3"
  :options="[{value: 1, text: 'This is a DOG', icon: 'fas-dog'}, {value: 2, text: 'This is a CAT', icon: 'fas-cat'}, {value: 3, text: 'This is a HIPPO', icon: 'fas-hippo'}, {value: 4, text: 'This is a FROG', icon: 'fas-frog'}, {value: 5, text: 'This is a LIZARD'}, {value: 6, text: 'This is a FISH', icon: 'fas-fish'}]"
  @change="onChange"
/>
```

带行图标的单选列表。

### i18n:ti-check-list-example-with-tip（`with-tip`）

**JSON 配置**

```json
{
  "size": "b",
  "value": 2,
  "options": [
    {
      "value": 1,
      "text": "This is a DOG",
      "icon": "fas-dog"
    },
    {
      "value": 2,
      "text": "This is a CAT",
      "icon": "fas-cat"
    },
    {
      "value": 3,
      "text": "This is a HIPPO",
      "icon": "fas-hippo"
    },
    {
      "value": 4,
      "text": "This is a FROG",
      "icon": "fas-frog"
    },
    {
      "value": 5,
      "text": "This is a LIZARD"
    },
    {
      "value": 6,
      "text": "This is a FISH",
      "icon": "fas-fish"
    }
  ]
}
```

**Vue 标签**

```xml
<TiRadioList
  size="b"
  :value="2"
  :options="[{value: 1, text: 'This is a DOG', icon: 'fas-dog'}, {value: 2, text: 'This is a CAT', icon: 'fas-cat'}, {value: 3, text: 'This is a HIPPO', icon: 'fas-hippo'}, {value: 4, text: 'This is a FROG', icon: 'fas-frog'}, {value: 5, text: 'This is a LIZARD'}, {value: 6, text: 'This is a FISH', icon: 'fas-fish'}]"
  @change="onChange"
/>
```

带 `tip` 字段的单选列表。

## 总结

`TiRadioList` 是纵向单选列表，`value` 为标量 ID、清空载荷为 `null`。不要依赖 `minChecked`/`maxChecked` 限制（当前模板未接线）；若业务绝不允许取消选择，在 `change` 监听器里忽略 `null` 或在表单提交校验中兜底。多选场景用 `TiCheckList`，小尺寸按钮组用 `TiSwitcher`。

## 延伸阅读

- **源码入口**
  - `src/lib/input/radiolist/ti-radio-list-index.ts` —— 注册表信息与示例配置。
  - `src/lib/input/radiolist/ti-radio-list-types.ts` —— `RadioListProps`、`RadioListEmitter`。
  - `src/lib/input/radiolist/TiRadioList.vue` —— 视图与单选接线。
  - `src/lib/input/radiolist/use-radio-list.ts` —— 单选状态 hook。
- **相关文档**
  - 行标准化与选项字典加载：[use-std-list-item](../../40.features/interaction/use-std-list-item.md)、[use-options](../../40.features/options/use-options.md)。
  - 多选列表：[ti-check-list](ti-check-list.md)。
  - 开关按钮组：[ti-switcher](ti-switcher.md)。
  - 共享 Props：[02-common-props.md](../../10.concepts/02-common-props.md)。
