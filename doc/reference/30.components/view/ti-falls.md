---
title: TiFalls 瀑布贴
keywords: [瀑布贴, falls, TiFalls, waterfall, 瀑布流, 视图]
status: draft
---

# TiFalls 瀑布贴

## 介绍

`TiFalls` 是视图类（`VIEW`）的预留瀑布流组件，源码目录 `src/lib/view/falls/`。它在注册表中已登记（`name: 'TiFalls'`，`tags: ['scaffold']`），但当前视图只是一个静态占位骨架：

- `TiFalls.vue` 不调用 `defineProps`、不调用 `defineEmits`，模板只有固定的 `<div>TiFall Components</div>`；`FallsProps` 类型虽然声明为 `CommonProps & {}`，SFC 本身并未消费 `FallsProps`。
- 不支持列数、间距、数据源、卡片渲染等业务参数，也不渲染 `<slot>` 内容。
- 属性透传遵循 Vue 单根组件的 attrs fallthrough 规则（Vue 会把透传的 `className` 并入根 `class`）：传 `className: 'fc'` 时根元素实测得到 `class="fc"`（不会生成单独的 `classname` 属性），`style` 内联样式也会落到根 `<div>` 上。

## 例子

### JSON 配置

```json
{
}
```

### Vue 标签调用

```xml
<TiFalls />
```

## 控件参数

### 数据

本组件当前无此组参数（`FallsProps` 未声明数据源或列定义字段，SFC 也未声明 `value` 等数据 Prop）。

### 行为

本组件当前无此组参数。

### 外观

本组件无自定义外观 Prop（`FallsProps` 类型虽含 `CommonProps` 字段，但 SFC 未声明 `defineProps`）。透传属性经 Vue fallthrough 落到根 `<div>`：原生 `class` 与 `className` 都会合并进根 class，`style` 落到根元素内联样式。

### 回调

本组件当前无回调参数。

### 嵌套

本组件未提供插槽；传入的默认插槽不会被渲染，视图内容固定为文本 `TiFall Components`。

### 事件

本组件未声明标准 `emit` 事件。传入的原生事件监听器（如 `onClick`）会按 Vue attrs 透传绑定到根 `<div>`，属于 DOM 事件而非组件业务事件。

> 机械共享属性说明见 [共享 Props](../../10.concepts/02-common-props.md)；本篇仅说明 `TiFalls` 当前骨架对这些字段的真实透传边界。

## 更多例子

注册表 `exampleProps` 只有 `simple` 一项，与下方配置完整对应。

### 简单瀑布贴（`simple`）

**JSON 配置**

```json
{
}
```

**Vue 标签**

```xml
<TiFalls />
```

## 总结

`TiFalls` 目前是骨架占位组件，只适合验证注册与 schema 挂载链路，不能直接用于生产瀑布流。需要固定多列网格卡片时选 `TiWall`；需要纵向数据列表时选 `TiList`。
## 延伸阅读

- **源码入口**
  - `src/lib/view/falls/ti-falls-index.ts` —— 注册表信息与 `exampleProps`。
  - `src/lib/view/falls/ti-falls-types.ts` —— `FallsProps` 类型声明。
  - `src/lib/view/falls/TiFalls.vue` —— 静态占位模板。
- **相关文档**
  - 固定网格卡片墙：[ti-wall](ti-wall.md)。
  - 纵向列表：[ti-list](ti-list.md)。
  - 组件模型与注册表机制：[组件模型](../../10.concepts/01-component-model.md)。
