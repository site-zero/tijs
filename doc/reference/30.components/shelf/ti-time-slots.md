---
title: TiTimeSlots 日时间槽
keywords: [日时间槽, time slots, TiTimeSlots, 时间格, 排班, SHELF, scaffold]
status: done
---

# TiTimeSlots 日时间槽

## 介绍

`TiTimeSlots` 预留给「按一天的时间槽展示可预约 / 排班时段」的视图容器，注册表带 `scaffold`
标签，目前是一个**骨架占位组件**：模板只渲染一句 `This is TiTimeSlots`，尚未实现时间格、
选中区间等功能，也没有示例配置。

它与 `TiWeeks`（周视图）配套：周视图管「哪一天」，时间槽管「一天内哪个时段」。两者目前都
未落地，不要在生产界面使用。

使用时需要注意：

- 当前版本除 `CommonProps` 外**没有任何业务属性**。
- 类型里声明了 `change` 事件，但占位视图从未触发它。

源码目录：`src/lib/shelf/time-slots/`（race：`SHELF`）。

## 例子

### JSON 配置

```json
{}
```

上面 JSON 是动态渲染 / schema 场景使用的 `comConf`（纯 Props 对象）。

### Vue 标签调用

```xml
<TiTimeSlots />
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
根 `<div>` 只写死 `class="ti-time-slots"`，没有绑定 `props.className` / `props.style`；二者作为已声明 prop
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

`TiTimeSlots` 是预留的日内时间槽视图骨架，当前不可用于排班 / 预约时段选择。需要日历选日
请用 `TiCalendar`；周维度排程见同为骨架的 `TiWeeks`。待其补齐时间格与交互后，本篇会补充
参数与示例。

## 延伸阅读

- **源码入口**
  - `src/lib/shelf/time-slots/ti-time-slots-index.ts` —— 注册表信息（`tags: ["scaffold"]`）。
  - `src/lib/shelf/time-slots/ti-time-slots-types.ts` —— `TiTimeSlotsProps`、`TiTimeSlotsEmitter`。
  - `src/lib/shelf/time-slots/TiTimeSlots.vue` —— 占位视图。
  - `src/lib/shelf/time-slots/use-ti-time-slots-api.ts` —— 空实现 API。
- **相关文档**
  - 已实现的月视图：[TiCalendar 日历](./ti-calendar.md)。
  - 同为骨架的周视图：[ti-weeks](ti-weeks.md)。
