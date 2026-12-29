---
title: TiSorter 排序器
keywords: [排序, sorter, TiSorter, 排序条件, 排序字段, ASC, DESC, 标签, EDIT]
status: done
---

# TiSorter 排序器

## 介绍

`TiSorter` 是编辑类（`EDIT`）的排序条件编辑控件：它把当前的排序条件渲染成一组标签，每个
标签代表一个排序字段，带上升序 / 降序图标；点击标签在升降序之间切换，点叉号移除条件，点
右侧齿轮弹出穿梭框挑选要排序的字段。它适合放在表格 / 列表的工具条上，让用户自助调整排序。

排序值是一个 `{ 字段名: 1 | -1 }` 的映射：`1` 表示升序（ASC）、`-1` 表示降序（DESC）。

使用时需要注意：

- 字段的展示文字来自 `options`（字典 / 选项源），未配置时直接显示字段名。
- 点击齿轮打开的穿梭框里新选的字段默认按升序加入；用户取消则不改动当前值。
- **同一处理函数每次值变化会被调用 2 次（当前默认行为，未改）**：源码先调 `props.onChange(sv)`
  再 `emit("change", sv)`，而 Vue 中 `onChange` prop 与 `@change` 监听在 vnode props 上是同一个
  `onChange` 键——实测绑定一次 `@change` 后点击一个标签触发 `sCalls` 为 2 个相同载荷。调用方处理函数
  必须幂等（按值设置排序，不要叠加自增状态）。

源码目录：`src/lib/edit/sorter/`。

## 例子

### JSON 配置

```json
{
  "value": {
    "ct": 1,
    "name": -1
  },
  "options": [
    {
      "value": "ct",
      "text": "Created Time"
    },
    {
      "value": "name",
      "text": "Name"
    }
  ]
}
```

上面 JSON 是动态渲染 / schema 场景使用的 `comConf`（纯 Props 对象）。

### Vue 标签调用

```xml
<TiSorter
  :value="{
  ct: 1,
  name: -1,
}"
  :options="[
  {
    value: 'ct',
    text: 'Created Time',
  },
  {
    value: 'name',
    text: 'Name',
  },
]"
  @change="onChange"
/>
```

两组写法中的 Props 名称与取值一一对应；Vue 标签上的 `@` 事件监听是外层宿主绑定，不属于 `comConf` Props（事件回写规则见[事件绑定](../../10.concepts/03-event-binding.md)）。

## 控件参数

### 数据

- **`value`（`SorterValue`，即 `Record<string, number>`，无默认值）**：当前排序条件，
  键为字段名，值为 `1`（升序）或 `-1`（降序）。
- **`options`（`OptionsInput`，无默认值）**：可选排序字段的选项源，用于把字段名翻译成
  展示文字；规则见 [字典模型](../../10.concepts/06-dict-model.md)。

### 行为

- **`canSetup`（`boolean`，默认 `true`）**：是否显示右侧齿轮（`.part-setup`）按钮；关闭后只能切换 / 移除已有条件，不能从界面新增字段（`exportApi` 暴露的 `setupSorterFields()` 方法本身仍可调用）。

### 外观

- **`title`（`string`，无默认值）**：传给底层 `TiTags` 的前缀标题。
- **`colorType`（`LogicType`，无默认值）**：同时传给底层 `TiTags` 的 `default-tag-type`（标签状态色）
  和设置弹窗的 `type`（`props.colorType ?? "primary"`）。
- **`sorterIcons`（`{ ASC: IconInput; DESC: IconInput }`，默认
  `{ ASC: "fas-arrow-down-short-wide", DESC: "fas-arrow-up-wide-short" }`）**：升序 /
  降序标签上显示的图标。

### 回调

- **`onChange`（`(val: SorterValue) => void`，无默认值）**：值变化回调（类型声明在 Props 上）。
  源码三个入口（`TiSorter.vue:20-47` 的 `onRemoveItem` / `onToggleItem` / `onSetupSorterFields` 非取消分支）
  都是先 `if (props.onChange) props.onChange(sv)` 紧接着 `emit("change", sv)`：
  - 弹窗用户取消时 `onSetupSorterValue` 返回 falsy，直接 return，二者都不调用；
  - 由于 `props.onChange` 与 `emit("change")` 查到的 vnode `onChange` 是同一函数引用，**只绑一次 `@change`
    或只传一个 `onChange` 也会连续调用该函数 2 次**（参数 `sv` 相同，实测确认）。本任务不改变这一默认
    次数，已写入 legacy 快照测试锁定；业务侧请保证回调幂等。
- **`exportApi`（`(api: SorterExportApi) => void`，无默认值）**：`onMounted` 时回传一次
  `{ setupSorterFields }`，其中 `setupSorterFields()` 打开「选择排序字段」弹窗并返回上述 Promise。

### 嵌套

本组件未提供插槽，标签组与齿轮按钮的内容全部由上述数据与外观属性决定。

### 事件

- **`change`**：载荷为最新的排序映射 `SorterValue`（`Record<string, number>`）。触发时机与 `onChange`
  完全同步：点击标签切换升降序（`toggleValue` 浅拷贝后把该键 `v > 0` 翻为 `-1`、否则翻为 `1`，对 `0`
  也翻为 `1`）、点击叉号移除标签（`removeValue` 浅拷贝后 `_.omit` 该键）、或穿梭框确认选择时触发。
  穿梭框取消时不触发。每次触发时同一个 `onChange` 处理函数会被调用 2 次（见「回调」）。


> 本组件同时继承 `CommonProps`（`className`、`style`），字段含义见
> [共享 Props](../../10.concepts/02-common-props.md)，本篇不再罗列。

## 更多例子

以下 JSON 配置与注册表 `exampleProps` 一一对应（源例未改的 `comConf` 原样保留）；下方 Vue 标签已把 JSON 字段内联展开为字面量 Props，与 JSON 逐项相等（`@` 事件监听为外层宿主绑定除外）。

### 简单排序条件（`simple`）

**JSON 配置**

```json
{
  "value": {
    "ct": 1,
    "name": -1
  },
  "options": [
    { "value": "ct", "text": "Created Time" },
    { "value": "name", "text": "Name" }
  ]
}
```

**Vue 标签**

```xml
<TiSorter
  :value="{ ct: 1, name: -1 }"
  :options="[
    { value: 'ct', text: 'Created Time' },
    { value: 'name', text: 'Name' }
  ]"
/>
```

## 总结

`TiSorter` 适合在列表 / 表格工具条上让用户自助维护排序条件：标签形态直观、齿轮弹窗选字段。
只需要单一排序字段时，用输入控件或下拉框更轻；它输出的 `{字段: ±1}` 映射需要上层自行翻译成
数据库 / 查询接口的排序参数。

## 延伸阅读

- **源码入口**
  - `src/lib/edit/sorter/ti-sorter-index.ts` —— 注册表信息与示例配置。
  - `src/lib/edit/sorter/ti-sorter-types.ts` —— `SorterProps`、`SorterEmitter`、
    `SorterValue`。
  - `src/lib/edit/sorter/TiSorter.vue` —— 视图，组合 `TiTags` 与齿轮按钮。
  - `src/lib/edit/sorter/use-sorter.ts` —— 标签生成、升降序切换与穿梭框选字段。
- **相关文档**
  - 底层标签组组件：[TiTags 标签组](../tile/ti-tags.md)。
  - 选项 / 字典翻译：[字典模型](../../10.concepts/06-dict-model.md)。
  - 事件回写规则：[事件绑定](../../10.concepts/03-event-binding.md)。
