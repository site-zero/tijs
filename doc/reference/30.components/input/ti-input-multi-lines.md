---
title: TiInputMultiLines 多行标签输入
keywords: [多行输入, 标签输入, 多选标签, multi-lines, TiInputMultiLines, 数组录入, chips, 选项过滤, optionFilter, inputConfig]
status: done
---

# TiInputMultiLines 多行标签输入

## 介绍

当你想按「一行一项」编辑字符串数组（或逗号分隔的字符串），并能勾选多行后批量删除、移动顺序或查看整段代码时，用 `TiInputMultiLines`。
**只读契约（已修复源码并测试锁定）：`readonly` 为真时隐藏动作条、原生行 `<input>` 带 `readonly`，行编辑、行清空（`.line-del`）、勾选均不改变值也不发 `change`；行 handler 与 `tryNotify` 双层拦截。**
- 组件 `race` 为 `INPUT`，源码目录为 `src/lib/input/multi-lines/`。
- 注意区分：行末 `.line-del` 链接是**把该行内容清成空串 `''`**，不是删除整行；真正删行是勾选后点动作条 `@del`（`removeChecked`）。

## 例子

先给一份最小可用配置，同时给出 schema / `comConf` 的 JSON 形态与 Vue 模板形态（两者配置项等价，Vue 片段附 `@change` 监听入口）：

### JSON 配置

```json
{
  "value": [
    "red",
    "blue"
  ]
}
```

初值 `['red', 'blue']` 显示两行标签；受控场景请在 `@change` 中回写 `value`，保证连续操作基于最新值。

### Vue 标签调用

```xml
<TiInputMultiLines
  :value="['red', 'blue']"
  @change="onChange"
/>
```

（Vue 标签片段的 props 绑定与上面的 JSON `comConf` 一一对应；`@change` 为可选事件监听示例。）

## 控件参数

> 机械共享 Props（尺寸、颜色、样式、提示、禁用等横切字段）不在此逐一复制，见 [共享 Props](../../10.concepts/02-common-props.md)。`readonly` 因涉及本组只读契约在本篇「行为」单列。

### 数据

- **`value`（`string[] | string`，默认 `undefined`）**：组件层 `value` 无 `withDefaults` 默认。字符串初值按 `splitValue`（默认 `','`）拆分（注意 `value: ''` 拆成 `['']`，长度为 1，不是空数组）；数组初值直接使用。
- **`splitValue`（`string | RegExp | ((input: string) => string[])`，默认 `','`）**：当 `props.value` 是字符串时用于拆行；传函数可自定义拆分逻辑。
- **`joinValue`（`string | ((vals: string[]) => any)`，默认 `','`（或按输入类型））**：提交时把行数组拼回结果：为字符串时按该分隔符 `join`；为函数时调用自定义函数；未设时若原 `props.value` 是数组则返回数组副本 `[...vals]`，否则按分隔符拼成字符串。
- **`newItem`（`string`，默认 `" "`（一个空格））**：`@add` 新增一行时追加的初始文本。源码 `withDefaults` 默认是**一个空格** `' '`（`TiInputMultiLines.vue:21`），不是空串——空串只在你显式传 `newItem: ''` 时出现。

### 行为

- **`readonly`（`boolean`，默认 `false`（普通布尔字段））**：本组件自己声明的 `readonly?: boolean`（非 `ReadonlyProps` 的 Match 类型）。为真时：模板隐藏整个 `TiActionBar`（`TiInputMultiLines.vue:96` 区域）、原生 `<input>` 绑定 `:readonly="!!props.readonly"`，`onToggleItem` / `onInputFocus` / `onInputChange` / `onClearItem` 首行 `if (props.readonly) return`，且 API 内唯一 `emit('change')` 收口 `tryNotify`（`use-ti-input-multi-lines-api.ts`）同样先判只读返回。外部受控改 `value` 仍正常显示。
- **`autoFilterNilItem`（`boolean`，默认 `false`（未设默认））**：只在 `joinValue` 中执行 `vals.filter(item => !_.isNil(item))`（`use-ti-input-multi-lines-api.ts:97`）：**只剔除 `null` 和 `undefined`，不剔除空串 `''` 或纯空白**。行显示值虽做了 `_.trim`，但把某行清空再提交仍会把 `''` 留在提交数组里（实测清空首行发出 `['', 'b']`）；需要无空标签的业务请在业务侧自行过滤。
- **`emptyAsNull`（`boolean`，默认 `false`（未设默认））**：仅当过滤后待提交数组 `vals.length === 0` 时把结果改为 `null`（`:100`）；`['']` 长度为 1 时仍提交 `['']`（或拼成 `''`）。真正删光所有行（勾选后点 `@del`）得到空数组时才触发 `null`。
- **`inputConfig`（`InputBoxProps` 片段，默认 无（运行时未接入））**：组件内虽计算了 `InputConfig`（`TiInputMultiLines.vue:34`，塞了 `readonly`/`keepEmptyValue` 等），但模板渲染的是原生 `<input>`，完全没有引用 `InputConfig`：其中写的 `optionFilter`、`options`、`prefixIcon` 等选项/输入框 Props **运行时均不生效**。不要把 `inputConfig` 当成开启候选过滤的入口。
- **`checkedEmptyItemType`（`LogicType`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`use-ti-input-multi-lines-api.ts:41`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`emptyItemType`（`LogicType`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`use-ti-input-multi-lines-api.ts:43`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`actionBar`（`ActionBarProps`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.actionBar`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。

### 外观

- **`checkedItemType`（`LogicType`，默认 `"primary"`）**：已勾选行的主题色类型（控制 `.line-item` 高亮样式）。
- **`checkedEmptyItemType` / `emptyItemType`（`LogicType`，默认 无）**：已勾选空白行 / 未勾选空白行的行类型（空白判断基于行文本）。
- **`emptyRoadblock`（`Vars`，默认 `{ size: 's' }`（声明默认但未消费））**：类型上像空态路障配置，但视图空态硬编码为 `<blockquote class="as-empty">`（固定 i18n 文案 `i18n:ti-input-multi-lines-as-empty`，`TiInputMultiLines.vue:116-117`），**不读取 `emptyRoadblock`**，定制空态文案/外观请在外部包裹层处理。
- **actionBar 相关**：`actionBar` 外观字段不在本组件实际消费链内（见「行为 / 回调」说明），动作条固定使用 `itemSize: 't'` 与内置 10 项集合。

### 回调

- **actionBar（声明未消费）**：组件 `withDefaults` 未把 `props.actionBar` 交给视图：第 29 行固定调用 `useMultiLinesAction(props, api)`，而 `use-multi-lines-action.ts:12` 忽略 `_props`、硬编码固定 10 项 `["@add", "||", "@del", "||", "@move-to-head", "@move-up", "@move-down", "@move-to-tail", "||", "@view-code"]`。因此自定义 `actionBar.items` 写入后不生效；`@view-code` 会弹出 `TiCodeEditor` 模态编辑整段文本再按 `joinValue` 回写。注：动作条 DOM 的 `item-ukey` 是自动生成的 `BAR_0` / `BAR_2` 等序号键，不是 `'@add'` 字符串。
- **joinValue（自定义函数回调）**：自定义拼合函数接收 trim 后的行字符串数组（过滤 nil 之后），返回任意希望作为模型值的结构。

### 嵌套

本组件未提供插槽，行输入、勾选框、行清空链接与动作条全部由组件模板内部固定渲染。

### 事件

- **`change`**（载荷 `string[] | string | null`，形状由 `props.value` 类型、`joinValue` 与 `emptyAsNull` 决定）：行内容修改（原生 `change`）、`@add`、`@del`、移动或代码弹窗确认后，经 `tryNotify` 与 `props.value` 深比较（`!_.isEqual`）不等才触发；只读态恒不触发。

## 更多例子

下面逐个对应 `ti-xxx-index.ts` 中的 `exampleProps`（示例名与注册表 `name` 保持一致，JSON 为 `comConf` 原文，Vue 为等价标签写法）。

### i18n:simple（`simple`）

**JSON 配置**

```json
{
  "value": "Rose,Tulip,Sunflower",
  "emptyAsNull": false,
  "autoFilterNilItem": true
}
```

**Vue 标签**

```xml
<TiInputMultiLines
  value="Rose,Tulip,Sunflower"
  :empty-as-null="false"
  :auto-filter-nil-item="true"
  @change="onChange"
/>
```

`value` 为字符串 `'Rose,Tulip,Sunflower'`（未给 `joinValue`），因此 `change` 默认按逗号拼回字符串；`autoFilterNilItem: true` 只滤 nil。

## 总结

需要「一行一项 + 勾选批量移动/删除」的标签列表用 `TiInputMultiLines`；自由大段文本或纯按行数组用 `TiInputText`；单行文本用 `TiInput`。集成前请绕开三个未接入 Props（`emptyRoadblock`、`actionBar`、`inputConfig`），并自行处理空串清洗（`autoFilterNilItem` 不滤空串）。

## 延伸阅读

- **源码入口**
  - `src/lib/input/multi-lines/ti-input-multi-lines-index.ts` —— 注册表信息与示例配置。
  - `src/lib/input/multi-lines/ti-input-multi-lines-types.ts` —— `InputMultiLinesProps`、`InputMultiLinesEmitter`。
  - `src/lib/input/multi-lines/TiInputMultiLines.vue` —— 视图与状态接线。
  - `src/lib/input/multi-lines/use-ti-input-multi-lines-api.ts` —— 行数据增删与拼拆逻辑。
- **相关文档**
  - 自由多行文本输入：[ti-input-text](ti-input-text.md)。
  - 单行输入与候选：[ti-input](ti-input.md)。
  - 共享 Props：[02-common-props.md](../../10.concepts/02-common-props.md)。
