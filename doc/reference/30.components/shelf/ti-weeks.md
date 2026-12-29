---
title: TiWeeks 周视图
keywords: [周视图, weeks, TiWeeks, 周排程, 日历周, SHELF, scaffold]
status: done
---

# TiWeeks 周视图

## 介绍

`TiWeeks` 预留给「按周展示排程 / 日程」的视图容器，注册表带 `scaffold` 标签，目前是一个
**骨架占位组件**：模板只渲染一句 `This is TiWeeks`，尚未实现周格、事件槽位等实际功能，
也没有示例配置。

不要在生产界面里依赖它做排程；需要选日期时先用 `TiCalendar`，后续版本补齐后再迁移。

使用时需要注意：

- 当前版本除 `CommonProps` 外**没有任何业务属性**，传其他配置不会生效。
- 类型里声明了 `change` 事件，但占位视图从未触发它。

源码目录：`src/lib/shelf/weeks/`（race：`SHELF`）。

## 例子

### JSON 配置

```json
{}
```

上面 JSON 是动态渲染 / schema 场景使用的 `comConf`（纯 Props 对象）。

### Vue 标签调用

```xml
<TiWeeks />
```

两组写法中的 Props 名称与取值一一对应；Vue 标签上的 `@` 事件监听是外层宿主绑定，不属于 `comConf` Props（事件回写规则见[事件绑定](../../10.concepts/03-event-binding.md)）。
最小例不绑定 `@change`：`change` 虽在类型中声明但当前占位视图永不发出（见「事件」），不在主示例里监听一个不会触发的事件。

## 控件参数

### 数据

本组件无此组参数（类型上仅继承 `CommonProps`，无业务数据属性）。

### 行为

本组件无此组参数。

### 外观

本组件无业务外观参数。类型虽继承 `CommonProps`（声明了 `className` / `style`），但占位模板
根 `<div>` 只写死 `class="ti-weeks"`，没有绑定 `props.className` / `props.style`；二者作为已声明 prop
被 Vue 收进 props 也不会 fallthrough——实测传 `className` + `:style` 后根 class 不含 `className`、根
`style` 为 `null`（只有原生 `class` 属性走 fallthrough 能合并，如 `class="native-x"` 得到根类含 `native-x`）。
因此当前版本**不要依赖 `className` / `style` 做外观覆写**。

### 回调

本组件无此组参数。

### 嵌套

本组件未提供插槽，内容由占位模板写死，不支持自定义。

### 事件

- **`change`**：类型已声明（载荷 `any`），但当前占位模板没有任何交互与 emit 路径，**永不发出**。
  业务代码不要通过监听它来等待用户选择；本页「例子」也不绑定它。

> 类型虽继承 `CommonProps`，但占位视图不消费 `className` / `style`（见「外观」），共享概念见
> [共享 Props](../../10.concepts/02-common-props.md)。

## 更多例子

注册表 `exampleProps` 为空，本组件暂无示例。

## 总结

`TiWeeks` 是预留的周排程视图骨架，当前不可用于真实排程场景。需要日历选日请用
`TiCalendar`；需要日内时间槽视图请关注同为骨架的 `TiTimeSlots`。待其补齐周格与事件后，
本篇会补充参数与示例。

## 延伸阅读

- **源码入口**
  - `src/lib/shelf/weeks/ti-weeks-index.ts` —— 注册表信息（`tags: ["scaffold"]`）。
  - `src/lib/shelf/weeks/ti-weeks-types.ts` —— `TiWeeksProps`、`TiWeeksEmitter`。
  - `src/lib/shelf/weeks/TiWeeks.vue` —— 占位视图。
  - `src/lib/shelf/weeks/use-ti-weeks-api.ts` —— 空实现 API。
- **相关文档**
  - 已实现的月视图：[TiCalendar 日历](./ti-calendar.md)。
  - 同为骨架的日时间槽：[ti-time-slots](ti-time-slots.md)。
