---
title: TiPager 翻页器
keywords: [翻页, 分页, pager, pagination, TiPager, 页码, 跳转, 指示器]
status: done
---

# TiPager 翻页器

## 介绍

`TiPager` 是动作类（`ACTION`）的翻页控件，把"当前页 / 总页数 / 页大小 / 总条数"
这组分页状态渲染成可点击的导航条。它只负责发事件，不持有分页状态本身，由调用方
根据 `change-page-number` / `change-page-size` 事件去更新数据。

提供三种模式，按场景选用：

- `jumper`：紧凑翻页条，渲染首页、上一页两个按钮（`.part.head a.b`）、当前页码按钮
  （`.part.pages a.is-current`）、下一页、尾页两个按钮（`.part.tail a.b`）以及摘要文字
  （`brief: true` 时）；**`jumper` 不渲染数字页码列表，也没有 `...` 省略号链接**。
- `button`：按钮翻页，除首尾/上下页按钮外还渲染 `PageNumberList` 数字页码窗口和首尾
  `...` 链接（`maxShowPages` 默认 10 控制窗口大小）。
- `dotted`：圆点指示器，渲染 `PageNumberList` 对应的圆点项及条件出现的 `...` 链接，
  不显示首尾文字摘要。

使用时需要注意：

- 翻页条是否可用由 `pageCount > 0 && pageNumber > 0 && totalCount > 0` 共同
  决定，任一为 0 都会渲染成禁用态。
- 页数窗口 `maxShowPages`（默认 10）与可点击的 `...` 链接作用于 `button` / `dotted`
  的页码区（`TiPager.vue:99-108,134-146`），点击 `...` 弹出 `Prompt` 输入框跳页。
- `jumper` 点击当前页码按钮、或 `button`/`dotted` 点击当前页码，都会调用 `askPageNumber`
  弹出 `Prompt` 输入框跳页；`gotoPage` 会把目标页 clamp 到 `[1, pageCount]`，且只在目标页
  不等于 `props.pageNumber` 时发出事件（`use-pager.ts:93-97`）。点击摘要文字（或 `brief` 关闭
  后出现的齿轮图标）调用 `askPageSize`；`canAskPageSize: false` 时齿轮不显示且 `askPageSize`
  内部也直接 return。

源码目录：`src/lib/action/pager/`。

## 例子

### JSON 配置

```json
{
  "mode": "jumper",
  "pageNumber": 3,
  "pageCount": 30,
  "pageSize": 100,
  "totalCount": 2997,
  "count": 100,
  "maxShowPages": 10
}
```

### Vue 标签调用

```xml
<TiPager
  mode="jumper"
  :page-number="3"
  :page-count="30"
  :page-size="100"
  :total-count="2997"
  :count="100"
  :max-show-pages="10"
  @change-page-number="onPageNumber"
  @change-page-size="onPageSize"
/>
```

## 控件参数

### 数据

- **`pageNumber`（`number`，无默认值）**：当前页码（1 起）。
- **`pageSize`（`number`，无默认值）**：每页条数。
- **`pageCount`（`number`，无默认值）**：总页数。
- **`totalCount`（`number`，无默认值）**：总记录数。
- **`count`（`number`，无默认值）**：当前页实际条数（用于摘要展示）。

### 行为

- **`mode`（`"jumper" | "button" | "dotted"`，默认 `"jumper"`）**：翻页条形态。
- **`showText`（`boolean`，默认 `true`）**：是否在首页 / 上一页 / 下一页 / 尾页
  按钮上显示文字（"首页 / 上一页 / 下一页 / 尾页"）；关闭后只显示图标。
- **`canAskPageSize`（`boolean`，默认 `true`）**：是否允许点击摘要 / 齿轮弹出
  输入框修改页大小；关闭后 `jumper` 模式下齿轮图标不响应。
- **`maxShowPages`（`number`，默认 `10`）**：同时显示的页码数量上限；超出时两端
  用 `...` 省略号占位。

### 外观

- **`brief`（`string | boolean`，默认 `true`）**：翻页摘要的显示方式。`true`
  使用内置文案 `i18n:paging-brief`（"共 N 页 M 条记录，当前 x/y"）；传字符串则
  作为 `I18n.textf` 的模板键；传 `false` 关闭摘要。

本组件未提供其他外观 Props（颜色 / 字号 / 间距），样式由 `ti-pager.scss` 内置；
需要微调时通过 `className` 挂外部类。

### 回调

本组件无用户回调函数；跳页与页大小修改全部通过事件向外抛出。

### 嵌套

本组件未提供插槽，所有内容由分页状态与 `mode` 决定。

### 事件

- **`change-page-number`**：载荷为目标页码 `number`（已 clamp 到 `[1, pageCount]`）；
  点击首页 / 上一页 / 下一页 / 尾页按钮、或 `button` 模式数字页码时经 `gotoPage` 触发。
  判断条件是 `pn != props.pageNumber`，因此若父级未把 `pageNumber` 更新为新值，连续点击
  同一非当前页码会重复发出（实测 `pageNumber: 3` 下连点页码 5 两次收到两次 `5`）。
- **`change-page-size`**：载荷为新页大小 `number`；`Prompt` 输入经 `parseInt` 解析后
  必须非 `NaN` 且 `>= 1`（非法值弹 `Alert` 警告并 return），且 `pgsz != props.pageSize`
  才发出（`use-pager.ts:146-160`）；取消 `Prompt` 不发。

> 本组件同时继承 `CommonProps`（`className`、`style`），字段含义见
> [共享 Props](../../10.concepts/02-common-props.md)，本篇不再罗列。

## 更多例子

以下示例与注册表 `exampleProps` 一一对应，先给 JSON 配置，再给等价的 Vue 标签
写法。

### 跳转翻页（`jumper`）

**JSON 配置**

```json
{
  "mode": "jumper",
  "pageNumber": 3,
  "pageCount": 30,
  "pageSize": 100,
  "totalCount": 2997,
  "count": 100,
  "maxShowPages": 10
}
```

**Vue 标签**

```xml
<TiPager
  mode="jumper"
  :page-number="3"
  :page-count="30"
  :page-size="100"
  :total-count="2997"
  :count="100"
  :max-show-pages="10"
/>
```

### 按钮翻页（`button`）

**JSON 配置**

```json
{
  "mode": "button",
  "pageNumber": 3,
  "pageCount": 30,
  "pageSize": 100,
  "totalCount": 2997,
  "count": 100,
  "maxShowPages": 10
}
```

**Vue 标签**

```xml
<TiPager
  mode="button"
  :page-number="3"
  :page-count="30"
  :page-size="100"
  :total-count="2997"
  :count="100"
  :max-show-pages="10"
/>
```

### 指示器翻页（`dotted`）

**JSON 配置**

```json
{
  "mode": "dotted",
  "pageNumber": 3,
  "pageCount": 30,
  "pageSize": 100,
  "totalCount": 2997,
  "count": 100,
  "maxShowPages": 10
}
```

**Vue 标签**

```xml
<TiPager
  mode="dotted"
  :page-number="3"
  :page-count="30"
  :page-size="100"
  :total-count="2997"
  :count="100"
  :max-show-pages="10"
/>
```

## 总结

`TiPager` 适合所有需要分页导航的列表 / 表格 / 幻灯片底部。长列表用 `jumper`，
搜索结果页用 `button`，轮播 / 幻灯片用 `dotted`。组件本身不持有分页状态，
调用方必须监听两个事件并把新状态回写；页大小修改后总页数变化也由调用方重新计算
并回传。

已知限制：跳页与修改页大小使用内置 `Prompt` 弹窗，无法替换为自定义输入控件；
`dotted` 模式不显示文字摘要与上下页按钮。

## 延伸阅读

- **源码入口**
  - `src/lib/action/pager/ti-pager-index.ts` —— 注册表信息与示例配置。
  - `src/lib/action/pager/ti-pager-types.ts` —— `PagerProps`、`PagerEmitter`、
    `PagerMode`。
  - `src/lib/action/pager/TiPager.vue` —— 三种模式的视图模板。
  - `src/lib/action/pager/use-pager.ts` —— 页码窗口计算、跳页与页大小输入。
- **相关文档**
  - 共享 Props：[共享 Props](../../10.concepts/02-common-props.md)。
  - 事件回写规则：[事件绑定](../../10.concepts/03-event-binding.md)。
