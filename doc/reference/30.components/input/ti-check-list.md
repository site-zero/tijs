---
title: TiCheckList 多选列表
keywords: [多选列表, 勾选列表, check list, TiCheckList, 多选, 选项组, 复选列表]
status: done
---

# TiCheckList 多选列表

## 介绍

`TiCheckList` 用纵向列表（内部 `TiList`）展示一组候选项并支持多选勾选，适合权限项、标签组等多选场景。
**只读契约（源码已修复并测试锁定）：`readonly` 经 `useReadonly` 对 `props.value` 求值后，同时控制 `TiList` 的 `:can-select="!isReadonly"` 并在 `onSelect` 首行守卫；只读时点击行文本、勾选框、列表空白都不会改值或发 `change`。**
- 组件 `race` 为 `INPUT`，源码目录为 `src/lib/input/checklist/`。
- `readonly` 支持 `ReadonlyProps` 的 `Match` 条件（不只是布尔字面量）；空值 `readonly` 默认不启用。

## 例子

先给一份最小可用配置，同时给出 schema / `comConf` 的 JSON 形态与 Vue 模板形态（两者配置项等价，Vue 片段附 `@change` 监听入口）：

### JSON 配置

```json
{
  "value": [
    1
  ],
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

初值 `[1]` 对应第一行 `Cat` 已勾选；列表值字段默认取 `value`，所以 `change` 载荷是原始值组成的数组。

### Vue 标签调用

```xml
<TiCheckList
  :value="[1]"
  :options="[{value: 1, text: 'Cat'}, {value: 2, text: 'Dog'}]"
  @change="onChange"
/>
```

（Vue 标签片段的 props 绑定与上面的 JSON `comConf` 一一对应；`@change` 为可选事件监听示例。）

## 控件参数

> 机械共享 Props（尺寸、颜色、样式、提示、禁用等横切字段）不在此逐一复制，见 [共享 Props](../../10.concepts/02-common-props.md)。`readonly` 因涉及本组只读契约在本篇「行为」单列。

### 数据

- **`value`（`TableRowID[]`，默认 `undefined`）**：已选中项的值数组（组件层未设 `withDefaults` 默认，空态建议传 `[]` 或 `null` 并做好类型兼容）。
- **`options`（`OptionsInput`（`string | DictName | DictSetup | Vars[]`），默认 无）**：选项来源：内联对象数组、命名字典字符串或字典配置。与 box3 的 `DictInput` 不同，`OptionsInput` 的 TS 类型**包含 `DictSetup`**（`OptionsProps` 体系）；数据经字典 `getData` 取出后由 `useStdListItem(props).toStdItems` 标准化成行数据再交给 `TiList`。
- **`dictVars`（`Vars`，默认 无）**：命名字典变量参数，随选项加载传给字典。
- **`getValue` / `getText` / `getIcon` / `getTip`（`string | ((item, index) => any)`，默认 标准字段回退）**：行标准化字段映射（`useStdListItem` 实际读取）：决定列表显示文本、图标、提示以及选中项 ID（`value`）。默认 `value ?? id ?? 下标`、`text ?? title ?? nickname`。
- **getOptionValue / getOptionText / getOptionIcon / getOptionTip（注意区别）**：这 4 个字段属于 `OptionsProps`，只进入 `useOptions` 的字典构建配置；**它们不替代行标准化用的 `getValue` / `getText`**。实测自定义 `{code, label}` 行只传 `getOptionValue: 'code', getOptionText: 'label'` 时，行文本显示为 `''`、值回退为下标 `0`；要让列表显示 `label` 并选中 `code`，请传 `getValue: 'code', getText: 'label'`（已实测显示 `L1`/`L2` 并正确勾选 `'C2'`）。
- **`fixedValues`（`TableRowID[]`，默认 `undefined`）**：固定选中值：每次 `onSelect` 时把当前 `checkedIds` 与 `fixedValues` 合并并 `_.uniq` 去重后发出（`TiCheckList.vue:22`），且这些行 `getRowType` 返回 `'track'`。注意它**不强制改写初始 `props.value` 的勾选显示**：实测 `value: [1], fixedValues: [3]` 初始仍只勾选 1 行，点击值 2 的行后发出 `[2, 3]`。
- **head / tail（数据 Props）**：列表头尾说明片段（模板绑给内层 `TiList` 的 `head` / `tail` 属性），传 `{text: '...'}` 会在 `.as-head` / `.as-tail` 正常渲染（**这是数据属性，不是 Vue 插槽**）。
- **`emptyRoadblock`（`RoadblockProps`，默认 无）**：空数据时的路障块配置：`use-checklist.ts:18` / `use-radio-list.ts:18` 把 `props.emptyRoadblock` 放进 `ListConfig` 传给内层 `TiList` 消费（注意：与 `TiInputMultiLines` 未接线的同名 Prop 不同，列表组件这里生效）。
- **`showIndexFrom`（`number`，默认 无）**：列表序号起始值，模板显式绑定 `:showIndexFrom="props.showIndexFrom"`（`TiCheckList.vue:61` / `TiRadioList.vue:50`）传给 `TiList` 控制序号起点。
- **`getOptionIcon`（`string | Convertor<Vars, IconInput | undefined>`，默认 未设默认（`undefined`））**：类型链继承声明，但本组件选择主链在 `onSelect` 直接按行值与 `props.value` 比对发 `change`，未把该字段接入选择校验或行字段映射，配置后不保证生效。
- **`getOptionText`（`string | Convertor<Vars, string | undefined>`，默认 未设默认（`undefined`））**：类型链继承声明，但本组件选择主链在 `onSelect` 直接按行值与 `props.value` 比对发 `change`，未把该字段接入选择校验或行字段映射，配置后不保证生效。
- **`getOptionTip`（`string | Convertor<Vars, string | undefined>`，默认 未设默认（`undefined`））**：类型链继承声明，但本组件选择主链在 `onSelect` 直接按行值与 `props.value` 比对发 `change`，未把该字段接入选择校验或行字段映射，配置后不保证生效。
- **`getOptionValue`（`string | ((item: Vars, index: number) => any)`，默认 未设默认（`undefined`））**：类型链继承声明，但本组件选择主链在 `onSelect` 直接按行值与 `props.value` 比对发 `change`，未把该字段接入选择校验或行字段映射，配置后不保证生效。
- **`getTip`（`string | Convertor<Vars, string | undefined>`，默认 未设默认（`undefined`））**：在 `use-checklist.ts` / `use-radio-list.ts` 中作为 `ListConfig.getTip` 显式传给内层 `TiList` 消费。
- **`maxChecked`（`number`，默认 未设默认（`undefined`））**：在本组件 SFC 模板中被显式读取绑定（`src/lib/input/checklist/TiCheckList.vue`），传给内层组件或参与渲染。
- **`minChecked`（`number`，默认 未设默认（`undefined`））**：在本组件 SFC 模板中被显式读取绑定（`src/lib/input/checklist/TiCheckList.vue`），传给内层组件或参与渲染。
- **`mustInOptions`（`boolean`，默认 未设默认（`undefined`））**：类型链继承声明，但本组件选择主链在 `onSelect` 直接按行值与 `props.value` 比对发 `change`，未把该字段接入选择校验或行字段映射，配置后不保证生效。

### 行为

- **`readonly`（`any`（`ReadonlyProps` 的 Match 配置），默认 `false`）**：组件计算 `_readonly = computed(() => useReadonly(props))`、`isReadonly = computed(() => _readonly.value.isReadonly(props.value))`（与 box3 相同写法），模板 `:can-select="!isReadonly"` 把只读传进 `TiList` 真实选择链，且 `onSelect` 首行 `if (isReadonly.value) return;` 兜住勾选框与背景取消的 emit 旁路。只读时勾选图标本身仍可见（`showChecker` 仍为 true），只是不能改选。
- **`minChecked` / `maxChecked`（`number`，默认 无）**：最少 / 最多勾选数：**已透传给内层 `TiList`**（`:min-checked` / `:max-checked`），由 `useSelectable` 的 `clampSelect` 约束执行。实测多选 `minChecked: 1` 时点勾选标记取消最后一项会被夹回（不发 `change`）。
- **点击行文本 vs 点击勾选框的精确差异**：`TiList` 的 `OnItemSelect`（`src/lib/view/list/use-list.ts:278-282`）在多选下调用 `selectable.select(selection, value, se)`：不按 Ctrl/Meta（且组件 `canSelect` 为真）时走 `selectId` 单选定位（点击另一行文本会把选中集变为该行，如 `[1]` 变 `[2]`），按 Ctrl/Meta 或在 `.as-check` 勾选标记上触发 `OnItemCheck` 时走 `toggleId` 切换该项（`[1]` 点第 2 行勾选框发 `[1, 2]`）。列表空白背景点击 `OnItemCancel` 清空选择（非空时发出 `[]`）。业务若要求「点行任意位置都多选累加」，请用 `TiSwitcher` 或在外层处理点击。
- **`allowUserSelect`（`boolean`，默认 未设默认（`undefined`））**：在 `use-checklist.ts` / `use-radio-list.ts` 中作为 `ListConfig.allowUserSelect` 显式传给内层 `TiList` 消费。
- **`autoI18n`（`boolean`，默认 未设默认（`undefined`））**：在 `use-checklist.ts` / `use-radio-list.ts` 中作为 `ListConfig.autoI18n` 显式传给内层 `TiList` 消费。
- **`autoScrollIntoView`（`boolean`，默认 未设默认（`undefined`））**：类型链声明字段，未进入本组件 `ListConfig` 且模板未绑定 `props.autoScrollIntoView`；未接入列表渲染/选择主链，配置后不保证生效。
- **`canHover`（`boolean`，默认 `true`）**：在 `use-checklist.ts` / `use-radio-list.ts` 中作为 `ListConfig.canHover` 显式传给内层 `TiList` 消费。
- **`highlightChecked`（`boolean`，默认 `true`）**：在 `use-checklist.ts` / `use-radio-list.ts` 中作为 `ListConfig.highlightChecked` 显式传给内层 `TiList` 消费。
- **`scrollViewPort`（`(() => HTMLElement | undefined)`，默认 未设默认（`undefined`））**：类型链声明字段，未进入本组件 `ListConfig` 且模板未绑定 `props.scrollViewPort`；未接入列表渲染/选择主链，配置后不保证生效。
- **`styleSheet`（`string | CssSheet[]`，默认 未设默认（`undefined`））**：在本组件 SFC 模板中被显式读取绑定（`src/lib/input/checklist/TiCheckList.vue`），传给内层组件或参与渲染。
- **`textAsHtml`（`boolean`，默认 `true`）**：在 `use-checklist.ts` / `use-radio-list.ts` 中作为 `ListConfig.textAsHtml` 显式传给内层 `TiList` 消费。
- **`getRowType`（`GetDataLogicTypeOptions`，默认 未设默认（`undefined`））**：类型链声明字段，未进入本组件 `ListConfig` 且模板未绑定 `props.getRowType`；未接入列表渲染/选择主链，配置后不保证生效。
- **`head`（`TextFragment`，默认 未设默认（`undefined`））**：在本组件 SFC 模板中被显式读取绑定（`src/lib/input/checklist/TiCheckList.vue`），传给内层组件或参与渲染。
- **`tail`（`TextFragment`，默认 未设默认（`undefined`））**：在本组件 SFC 模板中被显式读取绑定（`src/lib/input/checklist/TiCheckList.vue`），传给内层组件或参与渲染。

### 外观

- **`size`（`AspectSize`，默认 无）**：`size` **已在 `ListAspect` 中声明**（`src/lib/view/list/ti-list-types.ts:87`）并经 `ListConfig.size` 生效（如 `size: 'b'` 使 `.ti-list` 样式为 `font-size: var(--ti-fontsz-b)`）。
- **`borderStyle`（`string`，默认 `"solid"`）**：列表边框线型。
- **`highlightChecked` / `canHover` / `textAsHtml`（`boolean`，默认 `true` / `true` / `true`）**：是否高亮已选行、是否响应鼠标悬停、行文本是否按 HTML 渲染（`withDefaults` 显式默认）。
- **`textFormat`（`string`，默认 `"<em>${text}</em><abbr>${tip}</abbr>"`）**：行文本 HTML 模板（`use-list.ts:122` 的实际默认值，**不是**单纯的 `'${text}'`）：默认 `text: 'Cat'` 渲染出的 `.as-text` innerHTML 是 `<em>Cat</em><abbr></abbr>`。
- **`forceShowRowIconPart`（`"auto" | "no" | "yes"`，默认 未设默认（`undefined`））**：类型链声明字段，未进入本组件 `ListConfig` 且模板未绑定 `props.forceShowRowIconPart`；未接入列表渲染/选择主链，配置后不保证生效。
- **`getIcon`（`string | Convertor<Vars, IconInput | undefined>`，默认 未设默认（`undefined`））**：在 `use-checklist.ts` / `use-radio-list.ts` 中作为 `ListConfig.getIcon` 显式传给内层 `TiList` 消费。
- **`markerIcons`（`"auto" | [IconInput, IconInput]`，默认 未设默认（`undefined`））**：类型链声明字段，未进入本组件 `ListConfig` 且模板未绑定 `props.markerIcons`；未接入列表渲染/选择主链，配置后不保证生效。
- **`tipWidth`（`string`，默认 未设默认（`undefined`））**：在 `use-checklist.ts` / `use-radio-list.ts` 中作为 `ListConfig.tipWidth` 显式传给内层 `TiList` 消费。

### 回调

本组件无专属函数回调参数（选择变化统一通过 `change` 事件输出）。

### 嵌套

本组件未向外部提供模板插槽：给 `<TiCheckList>` 传 `#head` / `#tail` 插槽实测渲染 0 个（不透传给 `TiList` 的同名插槽）；列表头尾内容请用上面的 `head` / `tail` **属性**。

### 事件

- **`change`**（载荷 `TableRowID[]`）：`onSelect` 把 `payload.checkedIds` 与 `fixedValues` 合并去重（顺序为 `checkedIds` 在前、`fixedValues` 追加去重）后，与 `props.value` `!_.isEqual` 不等时发出。清空选择发出数组（如 `[]`），不是 `null`。只读时恒不发出。

## 更多例子

下面逐个对应 `ti-xxx-index.ts` 中的 `exampleProps`（示例名与注册表 `name` 保持一致，JSON 为 `comConf` 原文，Vue 为等价标签写法）。

注册表源 `example/*.ts` 写的是 `data: getListData(...)` 并断言为 `CheckListProps`（`data` 并不是 `CheckListProps` 声明字段，靠运行时 `$attrs` fallthrough 到内层 `TiList` 才显示）。本组示例保留相同的选项数组内容，但统一改用组件正式声明的 `options` 字段（经字典标准化链消费，避免 TS 超额属性报错），示例名与注册表保持一致（`simple`、`with-icon`、`with-tip`）。

### i18n:simple（`simple`）

**JSON 配置**

```json
{
  "size": "b",
  "value": [
    1,
    3
  ],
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
<TiCheckList
  size="b"
  :value="[1, 3]"
  :options="[{value: 1, text: 'This is a DOG'}, {value: 2, text: 'This is a CAT'}, {value: 3, text: 'This is a HIPPO'}, {value: 4, text: 'This is a FROG'}, {value: 5, text: 'This is a LIZARD'}, {value: 6, text: 'This is a FISH'}]"
  @change="onChange"
/>
```

`size: 'b'`、`value: [1, 3]` 初始勾选第 1、3 项，行文本为 `options` 里的 `text`。

### i18n:ti-check-list-example-with-icon（`with-icon`）

**JSON 配置**

```json
{
  "size": "b",
  "value": [
    1,
    3
  ],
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
<TiCheckList
  size="b"
  :value="[1, 3]"
  :options="[{value: 1, text: 'This is a DOG', icon: 'fas-dog'}, {value: 2, text: 'This is a CAT', icon: 'fas-cat'}, {value: 3, text: 'This is a HIPPO', icon: 'fas-hippo'}, {value: 4, text: 'This is a FROG', icon: 'fas-frog'}, {value: 5, text: 'This is a LIZARD'}, {value: 6, text: 'This is a FISH', icon: 'fas-fish'}]"
  @change="onChange"
/>
```

每行 `icon`（如 `'fas-dog'`）显示在行文本旁。

### i18n:ti-check-list-example-with-tip（`with-tip`）

**JSON 配置**

```json
{
  "size": "b",
  "value": [
    1,
    3
  ],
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
<TiCheckList
  size="b"
  :value="[1, 3]"
  :options="[{value: 1, text: 'This is a DOG', icon: 'fas-dog'}, {value: 2, text: 'This is a CAT', icon: 'fas-cat'}, {value: 3, text: 'This is a HIPPO', icon: 'fas-hippo'}, {value: 4, text: 'This is a FROG', icon: 'fas-frog'}, {value: 5, text: 'This is a LIZARD'}, {value: 6, text: 'This is a FISH', icon: 'fas-fish'}]"
  @change="onChange"
/>
```

包含 `tip` 备注字段的选项行，备注进入默认 `<abbr>` 区域或提示配置。

## 总结

需要纵向多选列表选 `TiCheckList`。要点：`readonly` 与 `minChecked`/`maxChecked` 已真正生效；字段映射用 `getValue`/`getText`（不是 `getOption*`）；行文本点击不带修饰键时可能替换选中集，多选切换用勾选框或 Ctrl/Meta；要常驻项用 `fixedValues`（注意初始显示不回写）与业务校验双保险。单选用 `TiRadioList`，按钮排布用 `TiSwitcher`。

## 延伸阅读

- **源码入口**
  - `src/lib/input/checklist/ti-check-list-index.ts` —— 注册表信息与示例配置。
  - `src/lib/input/checklist/ti-check-list-types.ts` —— `CheckListProps`、`CheckListEmitter`。
  - `src/lib/input/checklist/TiCheckList.vue` —— 视图与勾选接线。
  - `src/lib/input/checklist/use-checklist.ts` —— 多选状态 hook。
- **相关文档**
  - 行标准化与选项字典加载：[use-std-list-item](../../40.features/interaction/use-std-list-item.md)、[use-options](../../40.features/options/use-options.md)。
  - 单选版本：[ti-radio-list](ti-radio-list.md)。
  - 布尔单值开关：[ti-check](ti-check.md)。
  - 共享 Props：[02-common-props.md](../../10.concepts/02-common-props.md)。
