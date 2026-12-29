---
title: TiDropTag 下拉标签
keywords: [下拉标签, 标签, drop tag, dropdown, TiDropTag, 选择器, 芯片, 选项过滤, optionFilter, optionKeepRaw, 级联, 联动]
status: done
---

# TiDropTag 下拉标签

## 介绍

`TiDropTag` 是动作类（`ACTION`）的小型选择标签：平时以一个紧凑的"芯片"形态展示
当前选中项（图标 + 文字 + 补充说明），点击后在下方弹出一个选项列表，选中某项时收起
列表、更新内部当前项显示，并调用 `onValueChange` 与发出 `change` 把新值抛给外部。它介于 `TiLabel`（纯展示）与 `TiDroplist`（完整
下拉输入）之间，适合语言切换、单位切换、颜色主题、轻量枚举选择等场景。

使用时需要注意：

- 组件根节点 `inheritAttrs: false`，外部传入的普通属性不会自动落到根节点。
- 点击芯片时若选项数据尚未加载，会先按 `options`（字典）配置异步拉取，再展开
  浮层；点击浮层遮罩则收起列表。
- 当前项的展示 HTML 由 `icon` / `text` / `tip` 三段拼成，可通过 `hideIcon` /
  `hideText` / `hideTip` 单独隐藏某一段，或用 `renderHtml` 完全自定义。

源码目录：`src/lib/action/drop-tag/`。

## 例子

### JSON 配置

```json
{
  "value": "zh-cn",
  "options": [
    {
      "value": "zh-cn",
      "text": "简体中文"
    },
    {
      "value": "en",
      "text": "English"
    }
  ],
  "tipListMinWidth": "150px"
}
```

上面 JSON 是动态渲染 / schema 场景使用的 `comConf`（纯 Props 对象）。

### Vue 标签调用

```xml
<TiDropTag
  value="zh-cn"
  :options="[
    { value: 'zh-cn', text: '简体中文' },
    { value: 'en', text: 'English' }
  ]"
  tip-list-min-width="150px"
  @change="onChange"
/>
```

两组写法中的 Props 名称与取值一一对应；Vue 标签上的 `@` 事件监听是外层宿主绑定，不属于 `comConf` Props（事件回写规则见[事件绑定](../../10.concepts/03-event-binding.md)）。
最小例使用内联 `options` 数组，不依赖宿主预先注册字典即可挂载与选择。源例里的 `"#Languages"` 等字典名写法要求宿主先注册对应字典。

## 控件参数

### 数据

- **`value`（`any`，默认 `""`）**：当前选中值；会按 `valueType` 解释为选项的
  原生对象 / 标准对象 / 纯值。
- **`valueType`（`"raw-item" | "std-item" | "val"`，默认 `"val"`）**：值的形态，同时决定
  选中后 `change` / `onValueChange` 携带的 `newVal` 形态（`useBoxValue.unifyValue`）：`"val"`
  为选项的值字段（如 `"en"`），`"std-item"` 为标准项对象（如 `{ value: 'en', text: 'English' }`），
  `"raw-item"` 为原始选项对象（`optionKeepRaw` 或原始字段都在时按原对象带出）。
- **`onValueChange`**：见「回调」小节（来自 `BoxValueProps`，`types-box-value.ts:22`）。
- **`options`（`DictInput`，无默认值）**：选项来源，可以是字典名（`"#Languages"`）、
  字典配置对象、或直接的 `Vars[]`；规则见
  [字典模型](../../10.concepts/06-dict-model.md)。
- **`dictVars`（`Vars`，无默认值）**：动态字典的变量上下文。
- **`getIcon` / `getText` / `getTip` / `getValue`（`string | Convertor`，无默认值）**：
  从原始选项对象里取图标 / 文字 / 提示 / 值的字段名或转换函数。
- **`placeholder`（`string`，无默认值）**：当前项为空时的占位文本。
- **选项过滤与固定项（`DropTagProps` 从 `BoxOptionsDataProps` `Pick` 了以下 8 个字段）**：
  候选列表按「清除项 → 固定项 → 过滤后的字典项」拼装；流水线规则见
  [use-options-filter](../../40.features/options/use-options-filter.md)，字段级级联的完整示例见
  [options-cascade](../../40.features/options/options-cascade.md)。
  - **`optionFilter`（`Record<string, any> | Record<string, any>[] | BoxOptionFilterMaker | "lookup"`，无默认值）**：
    候选过滤器。对象 / 数组按 `Match` 匹配描述过滤（如示例里的 `{ type: "WEIGHT" }`）；函数接收
    `optionFilterVars` 返回 `(item) => boolean`。**注意**：`DropTagProps` 未继承 `lookup`
    （`ItemLookupProps`），`"lookup"` 形态会退化为恒真、不过滤，请用对象 / 数组 / 函数形态。
  - **`optionFilterVars`（`Vars`，无默认值）**：过滤器上下文——函数形态作为入参，对象形态用于解释
    `optionFilter` 里的变量（`=键` 写法）。
  - **`fixedOptions`（`Vars[] | (() => Vars[])`，无默认值）**：置顶到候选列表前部的固定项；
    函数形态每次取列表现算。
  - **`optionKeepRaw`（`boolean`，默认 `false`）**：是否保留字典原始项。**按自定义字段
    （如 `getTip: "type"`、`optionFilter: { type: "WEIGHT" }`）使用时必须设为 `true`**，
    否则选项先被转成 `{icon,text,tip,value}` 标准项，自定义字段会被丢弃——“带提示”
    示例正是靠它同时保留 `type` 供 `getTip` 与 `optionFilter` 使用。
  - **`showCleanOption`（`boolean`，默认 `false`）**：是否在候选列表首部插入“清除”项（`value: null`）。
  - **`clearOptionItemIcon`（`IconInput | null`，无默认值）**：清除项图标；传 `null` 不显示图标。
    源码注释称缺省 `zmdi-delete`，但当前实现直接取传入值、未回填默认图标，需要时请显式传入。
  - **`clearOptionItemText`（`string`，默认 `"i18n:clear"`）**：清除项文字，支持 `i18n:` 写法。
  - **`clearOptionItemStyle`（`Vars`，默认 `{ color: "var(--ti-color-secondary)" }`）**：清除项内联样式。

### 行为

- **`hideIcon` / `hideText` / `hideTip`（`boolean`，无默认值）**：在芯片展示区
  域单独隐藏图标 / 文字 / 提示段；三者同时为 `true` 时芯片为空。
- **未声明的字段**：`trimed`、`tipUseHint` 未在 `DropTagProps` 中声明（`TiDropTag.vue` 的
  `withDefaults` 虽列了默认值，但类型与运行时 props 都不包含它们），配置不会生效；`lookup`
  同样未继承，故 `optionFilter: "lookup"` 不可用。需要 `trimed` / `tipUseHint` / `lookup` 时
  改用 `TiInput` 等输入类控件。
### 外观

- **`type`（`LogicType`，默认 `"info"`）**：芯片状态色，取值与 `TiButton` 一致。
- **`align`（`CssAlignment`，无默认值）**：芯片内容对齐 `left / center / right`。
- **`boxFontSize` / `boxPadding` / `boxRadius`（`AspectSize | "none"`，无默认值）**：
  芯片字号 / 内边距 / 圆角分级。
- **`width`（`string`，无默认值）**：芯片固定宽度。
- **`flexAuto`（`boolean`，默认 `true`）**：在 flex 父容器里自动撑满剩余宽度。
- **`hideBorder`（`boolean`，无默认值）**：隐藏芯片边框。
- **`tipListWidth` / `tipListMinWidth`（`string`，无默认值）**：弹出选项列表的
  宽度 / 最小宽度；未声明时与芯片同宽。
- **`tipList`（`Omit<ListProps, "data">`，无默认值）**：弹出选项列表（内部 `TiList`）的
  补充配置，经 `useBoxDropList` 合并在列表默认配置之后（可覆盖默认的 `size`、`canSelect`、
  `textFormat` 等；`data` 仍由选项数据提供）。`tipFormat` 只在 `tipList.textFormat` 未提供时
  生成快捷格式，`tipItemTagStyles` 只在通过 `tipFormat` 生成含标签样式时拼入内联样式。
- **`tipFormat`（`"T" | "VT" | "TV" | "VTP" | "TP" | "PT" | "VpT"`，无默认值）**：
  列表项的排版格式，控制值 / 文字 / 提示的排列顺序。
- **`tipItemTagStyles`（`{ text?, tip?, value? }`，无默认值）**：列表项里三段文字
  的内联样式。

### 回调

- **`onValueChange`（`Callback1<any>`，无默认值，来自 `BoxValueProps`）**：值变化通知回调。
  选中项后在 `tryNotifyChange` 中**先于 `change` 事件执行**，实参为同一个 `newVal`
  （实测顺序为 `[callback, emit]`），且只在 `!_.isEqual(newVal, props.value)` 时调用。
- **`renderHtml`（`Convertor<Vars | undefined, string>`，无默认值）**：自定义
  当前芯片区域的 HTML；传入当前选项对象（空值时为 `undefined`），返回一段 HTML
  字符串直接 `v-html` 渲染。未声明时走内置的图标 + 文字 + 提示拼装。

### 嵌套

本组件未提供插槽；芯片内容由当前选项的 `icon` / `text` / `tip` 字段（或
`renderHtml` 返回的 HTML）决定，不支持通过 slot 自定义内部结构。

### 事件

- **`change`**：载荷为统一后的新值 `newVal`（`valueType` 为 `val` 时是值，为 `std-item` /
  `raw-item` 时是对应对象形态，实测 `val` 下选中英文项载荷为 `"en"`）。触发链路（已修复接线）：
  `TiDropTag.vue` 的 `on_select_item` 先收起列表、调用 `setCurrentItem(payload.current)` 更新
  芯片内部显示，再调用 `api.tryNotifyChange()`（`use-drop-tag-api.ts:144-160`）。`tryNotifyChange`
  用 `_.isEqual(newVal, props.value)` 与**外部传入的 `props.value`** 判等，不等时先调
  `onValueChange(newVal)`、再 `emit("change", newVal)`，然后结束；组件自身不修改 `props.value`。
  因此去重效果取决于外部是否回写：受控父级把 `value` 更新为新值后重复选同值不再发（实测更新
  后只各发一次）；父级若不回写 `props.value`，重复选中同一非当前 `props.value` 项会重复发出
  `change`（实测未回写时两次 `tryNotifyChange` 都发出 `"en"`）。

> 本组件同时继承 `CommonProps`（`className`、`style`），字段含义见
> [共享 Props](../../10.concepts/02-common-props.md)，本篇不再罗列。

## 更多例子

以下示例与注册表 `exampleProps` 一一对应（保持源例 `comConf` 原样），先给 JSON 配置，
再给等价的 Vue 标签写法。Vue 块中的 `options` 即同小节 JSON 的 `options` 字符串字典名。
**前置依赖**：这三个源例分别引用 `"#Languages"`、`"#ColorThemes"`、`"#Quantities"` 字典，
宿主必须事先注册这些字典才能正常加载选项；在未注册时挂载会因 `Dictionay<...> NOT Exists!!!`
报错（实测未注册 `Languages` 挂载报错）。需要零外部依赖的最小例请用上方「例子」的内联候选。

### 简单下拉标签（`simple`）

**JSON 配置**

```json
{
  "value": "zh-cn",
  "options": "#Languages",
  "tipListMinWidth": "150px"
}
```

**Vue 标签**

```xml
<TiDropTag
  value="zh-cn"
  options="#Languages"
  tip-list-min-width="150px"
  @change="onChange"
/>
```

### 仅图标（`only-icon`）

**JSON 配置**

```json
{
  "value": "auto-color-mode",
  "options": "#ColorThemes",
  "tipListMinWidth": "120px",
  "boxFontSize": "b",
  "hideText": true,
  "hideTip": true
}
```

**Vue 标签**

```xml
<TiDropTag
  value="auto-color-mode"
  options="#ColorThemes"
  tip-list-min-width="120px"
  box-font-size="b"
  :hide-text="true"
  :hide-tip="true"
  @change="onChange"
/>
```

### 带提示（`with-tip`）

**JSON 配置**

```json
{
  "value": "KG",
  "options": "#Quantities",
  "optionFilter": { "type": "WEIGHT" },
  "optionKeepRaw": true,
  "tipListMinWidth": "350px",
  "tipFormat": "VTP",
  "tipItemTagStyles": { "value": { "width": "4em", "color": "inherit" } },
  "getTip": "type"
}
```

**Vue 标签**

```xml
<TiDropTag
  value="KG"
  options="#Quantities"
  :option-filter="{ type: 'WEIGHT' }"
  :option-keep-raw="true"
  tip-list-min-width="350px"
  tip-format="VTP"
  :tip-item-tag-styles="{ value: { width: '4em', color: 'inherit' } }"
  get-tip="type"
  @change="onChange"
/>
```

## 总结

`TiDropTag` 适合在紧凑空间里做轻量枚举切换：语言、单位、主题、状态过滤。需要
完整的输入框 + 自动补全 + 键盘交互时改用 `TiDroplist` 等输入类控件；只展示不
选择时用 `TiLabel`；需要在表格单元格里放多个并列标签时用 `TiLabelTags`。

已知限制：弹出列表的方向固定向下，不支持向上 / 浮层定位偏移；当前项 HTML 通过
`v-html` 渲染，传入 `renderHtml` 时需自行保证转义。

## 延伸阅读

- **源码入口**
  - `src/lib/action/drop-tag/ti-drop-tag-index.ts` —— 注册表信息与示例配置。
  - `src/lib/action/drop-tag/ti-drop-tag-types.ts` —— `DropTagProps`、
    `DropTagEmitter`。
  - `src/lib/action/drop-tag/TiDropTag.vue` —— 视图与点击 / 选中接线。
  - `src/lib/action/drop-tag/use-drop-tag-api.ts` —— 选项加载、当前项解析与
    `change` 派发。
- **相关文档**
  - 字典值到文字 / 图标的翻译规则：[字典模型](../../10.concepts/06-dict-model.md)。
  - 选项过滤与固定项：[use-options-filter](../../40.features/options/use-options-filter.md)。
  - 字段级级联（动态选项 / 清空子字段）：[options-cascade](../../40.features/options/options-cascade.md)。
  - 状态色与尺度变量：[样式系统](../../10.concepts/05-style-system.md)。
  - 纯展示标签：[ti-label](../tile/ti-label.md)。
  - 共享 Props：[共享 Props](../../10.concepts/02-common-props.md)。
