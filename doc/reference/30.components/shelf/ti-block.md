---
title: TiBlock 布局块
keywords: [布局块, block, TiBlock, 面板容器, 标题栏, 动作栏, SHELF]
status: done
---

# TiBlock 布局块

## 介绍

`TiBlock` 是布局系统里最小的一块容器：一条标题栏（图标 + 标题 + 右侧动作按钮）加一块主
内容区。它本身不承载业务，只负责「把一个控件装进带标题的框里」，供 `TiLayoutGrid`、
`TiLayoutTabs` 等布局组件按格子摆放。

内容区放哪个控件由 `comType` + `comConf` 指定；标题栏在有 `icon` / `title` 时才出现。
标题栏右侧的动作按钮来自 `actions`，点击会以 `fire` 事件上报。

使用时需要注意：

- 它是布局内部件（注册表 `asInner: true`），通常由布局组件按 `schema` 装配，很少单独
  手写；单独用时要自己给定宽高（如 `className: "fit-parent"`）。
- 内容区有默认具名插槽，传入插槽内容会替换掉 `comType/comConf` 渲染的控件。
- 子控件冒泡上来的事件会经 `events` 适配后包成 `happen` 事件向外发。

源码目录：`src/lib/shelf/block/`（race：`SHELF`）。

## 例子

### JSON 配置

```json
{
  "className": "fit-parent",
  "title": "MyBlock",
  "name": "mine",
  "comType": "TiRoadblock",
  "comConf": {
    "className": "is-warn-r",
    "icon": "fas-person-digging",
    "text": "Construction ahead please detour",
    "opacity": 0.4
  }
}
```

上面 JSON 是动态渲染 / schema 场景使用的 `comConf`（纯 Props 对象）。

### Vue 标签调用

```xml
<TiBlock
  class-name="fit-parent"
  title="MyBlock"
  name="mine"
  com-type="TiRoadblock"
  :com-conf="{
  className: 'is-warn-r',
  icon: 'fas-person-digging',
  text: 'Construction ahead please detour',
  opacity: 0.4,
}"
  @fire="onFire"
/>
```

两组写法中的 Props 名称与取值一一对应；Vue 标签上的 `@` 事件监听是外层宿主绑定，不属于 `comConf` Props（事件回写规则见[事件绑定](../../10.concepts/03-event-binding.md)）。

## 控件参数

### 数据

- **`comType`（`string`，无默认值）**：内容区要渲染的控件名，如 `TiRoadblock`、`TiForm`。
- **`comConf`（`Vars`，无默认值）**：传给内容控件的配置对象。
- **`name`（`string`，无默认值）**：块在布局内的名字，`happen` 事件会带上它，布局据此
  定位是哪一块。

### 行为

- **`overflowMode`（`"cover" | "fit" | "auto"`，默认 `"auto"`）**：在 `TopClass` 拼成根类
  `overflow-${overflowMode ?? 'auto'}`（如 `overflow-auto`、`overflow-cover`），由样式系统解释。
- **`blockFit`（`"fit" | "cover" | "auto"`，无默认值）**：**声明未接线**——只在类型中声明，
  `use-block.ts` 与 `TiBlock.vue` 均未读取（实测传 `blockFit: 'cover'` 根上无 cover 类）。
  注意它与 `TiLayoutGrid` 布局项 `LayoutItem.blockFit` 不是同一处逻辑（后者由 `layout-support.ts`
  消费为 `cover-parent` / `fit-parent` 类，见 `ti-layout-grid.md`）。
- **`events`（`Record<string, boolean | string | EmitAdaptorHandler>`，无默认值）**：传给
  `useEmitAdaptor` 的内容控件事件适配表。字符串值经 `Tmpl` 适配事件名（上下文含 `{eventName, payload}`，
  实测 `'renamed:${eventName}'` 得到事件名 `'renamed:change'`）；原始 DOM `Event` 默认被忽略不冒泡。
  命中的子控件事件包成 `happen` 发出。

### 外观

- **`icon`（`IconInput`，无默认值）**：标题栏左侧图标。
- **`title`（`string`，无默认值）**：标题栏文字，经 `I18n.text` 解析。
- **标题栏显示条件**：`showHeadBar` 为 `icon || title || headClass || headStyle` 任一非空即为真
  （`use-block.ts:46-49`）——只传 `headClass` 或 `headStyle` 也会渲染 `<header>`，根栅格行模板
  从 `1fr` 切为 `auto 1fr`。
- **`blockClass` / `headClass` / `headStyle` / `titleStyle`**：`blockClass` 与 `className` 一起并入根
  `TopClass`；其余为标题栏与标题文字的类与样式。
- **`bodyClass` / `bodyStyle`**：内容包裹层类与样式。
- **`mainClass` / `mainStyle`**：主内容区类与样式。
- **CssGridItem**：`gridRow` / `gridColumn` 等经 `pickGridItemStyle` 进入根 `TopStyle`（由父布局下发）。

### 回调

- **`actions`（`ActionBarItem[]`，无默认值）**：标题栏右侧动作按钮；与 `actionBar.items`
  合并。
- **`actionBar`（`ActionBarProps`，无默认值）**：标题栏动作栏整体配置。
- **`actionVars`（`Vars`）、`actionClass`、`actionStyle`**：动作按钮变量、动作栏类与样式。

### 嵌套

- **默认插槽（`#default`）**：传入后替换 `comType/comConf` 渲染的内容控件，用于在块内
  自由放置自定义内容。
- 子控件通过 `comType` + `comConf` 数据配置进入内容区；标题栏动作通过 `actions` 配置。

### 事件

- **`fire`**：载荷为 `ActionBarEvent`；标题栏动作按钮（`actions` / `actionBar`）被触发时由内部
  `TiActionBar` 原样上报。
- **`happen`**：两类来源：
  1. 内容控件（`comType` + `comConf`）事件经 `events` 适配后包成 `{eventName, orginName, data, block: {title, name}}`
     （`orginName` 是源码原始拼写，值为原始事件名；`block` 由 `_.pick(props, 'title', 'name')` 生成，
     未传时为 `{title: undefined, name: undefined}`）；
  2. 内容控件若是嵌套布局块并抛出 `_sub_block`，`onBlock` 把该 `BlockEvent` **原样** `emit('happen', event)`，
     不再附加外层 `block` 字段（`TiBlock.vue:40-42,97`）。


> `CommonProps` 落根情况：`className` 合入根 `TopClass` 生效；**`props.style` 不生效**——`TiBlock.vue`
> 设了 `inheritAttrs: false` 且 `use-block.ts:69-72` 的 `TopStyle` 只合并栅格行模板与 CssGridItem 定位，
> 不含 `props.style`（实测根内联样式只有 `grid-template-rows` 等），要加内联样式请用 `bodyStyle` / `mainStyle` /
> `headStyle` 或外层容器。共享字段见 [共享 Props](../../10.concepts/02-common-props.md)。组件通过 `defineExpose`
> 暴露 `getCom()`（取内容控件实例）与 `isMyName(name)`。

## 更多例子

注册表 `exampleProps` 仅含一个内联示例。

### 简单布局块（`simple`）

**JSON 配置**

```json
{
  "className": "fit-parent",
  "title": "MyBlock",
  "name": "mine",
  "comType": "TiRoadblock",
  "comConf": {
    "className": "is-warn-r",
    "icon": "fas-person-digging",
    "text": "Construction ahead please detour",
    "opacity": 0.4
  }
}
```

**Vue 标签**

```xml
<TiBlock
  class-name="fit-parent"
  title="MyBlock"
  name="mine"
  com-type="TiRoadblock"
  :com-conf="{ className: 'is-warn-r', icon: 'fas-person-digging', text: 'Construction ahead please detour', opacity: 0.4 }"
/>
```

## 总结

`TiBlock` 是布局的原子单元：需要一个「带标题、带动作栏的框」来包裹任意控件时用它。多数
时候它由 `TiLayoutGrid` / `TiLayoutTabs` 依据 `schema` 自动实例化，不需要手写；直接用它
意味着你要自己负责尺寸与位置。

## 延伸阅读

- **源码入口**
  - `src/lib/shelf/block/ti-block-index.ts` —— 注册表信息与内联示例。
  - `src/lib/shelf/block/ti-block-types.ts` —— `BlockEmitter`、`BlockEvent`、`TiBlockApi`。
  - `src/lib/shelf/block/TiBlock.vue` —— 标题栏、动作栏与内容区装配。
  - `src/lib/shelf/block/use-block.ts` —— 标题 / 动作栏 / 布局样式计算。
- **相关文档**
  - 把多个块摆成栅格：[TiLayoutGrid 栅格布局](./ti-layout-grid.md)。
  - 把多个块收进标签页：[TiLayoutTabs 标签布局](./ti-layout-tabs.md)。
  - 块 / 布局项类型定义：`src/lib/shelf/layout/layout-types.ts`。
