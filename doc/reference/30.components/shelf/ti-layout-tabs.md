---
title: TiLayoutTabs 标签布局
keywords: [标签布局, layout tabs, TiLayoutTabs, 页签容器, 多视图切换, SHELF]
status: done
---

# TiLayoutTabs 标签布局

## 介绍

`TiLayoutTabs` 把若干区块收进一排标签页：`blocks` 数组里每一项成为一个标签，标签的图标、
标题取自该项的 `icon` / `title`，内容从 `schema` 里按 `name` 取控件。一次只显示当前标签的
区块，切换时整区替换。它是布局意义上的标签页，适合「信息 / 设置 / 更多」这种互斥视图。

它与 `TiTabsForm` 的区别：`TiTabsForm` 是「同一条记录的字段分页签录入」，页签里是字段；
`TiLayoutTabs` 是「各放一块完全独立的布局块」，页签里是一个完整控件或子布局。

使用时需要注意：

- 标签条可在顶部或底部，对齐方式、间距、换行均可配；当前页签可经 `keepTab` 持久化。
- 切页签前可用 `beforeTabChange` 做守卫（同步或异步返回 `false` 阻止切换）。
- 每个标签块的标题栏动作会被剥掉，标题栏外观由标签本身承担，块内容铺满。

源码目录：`src/lib/shelf/layout/tabs/`（race：`SHELF`）。

## 例子

### JSON 配置

```json
{
  "tabsAt": "top",
  "tabsAlign": "center",
  "blocks": [
    {
      "name": "info",
      "icon": "zmdi-info",
      "title": "Information"
    },
    {
      "name": "detail",
      "icon": "zmdi-navigation",
      "title": "Detail Settings"
    }
  ],
  "schema": {
    "info": {
      "comType": "TiRoadblock",
      "comConf": {
        "text": "信息区"
      }
    },
    "detail": {
      "comType": "TiRoadblock",
      "comConf": {
        "text": "详情区"
      }
    }
  }
}
```

上面 JSON 是动态渲染 / schema 场景使用的 `comConf`（纯 Props 对象）。

### Vue 标签调用

```xml
<TiLayoutTabs
  tabs-at="top"
  tabs-align="center"
  :blocks="[
  {
    name: 'info',
    icon: 'zmdi-info',
    title: 'Information',
  },
  {
    name: 'detail',
    icon: 'zmdi-navigation',
    title: 'Detail Settings',
  },
]"
  :schema="{
  info: {
    comType: 'TiRoadblock',
    comConf: {
      text: '信息区',
    },
  },
  detail: {
    comType: 'TiRoadblock',
    comConf: {
      text: '详情区',
    },
  },
}"
  @tab-change="onTabChange"
/>
```

两组写法中的 Props 名称与取值一一对应；Vue 标签上的 `@` 事件监听是外层宿主绑定，不属于 `comConf` Props（事件回写规则见[事件绑定](../../10.concepts/03-event-binding.md)）。

## 控件参数

### 数据

- **`blocks`（`LayoutBlock[]`）**：标签页数组，每项的 `icon` / `title` / `tip` 作为标签项，
  `name` 引用 `schema` 里的块定义；项也可以是子 `grid` / `tabs` 布局。
- **`schema`（`LayoutSchema`）**：区块控件字典，与 `TiLayoutGrid` 同构。

### 行为

- **`tabsAt`（`"top" | "bottom"`，默认 `"top"`）**：标签条在顶部还是底部。
- **`tabsAlign`（`"left" | "right" | "center"`，默认 `"center"`）**：标签组对齐。
- **`wrapTabs`（`boolean`，默认 `false`）**：标签过多是否换行。
- **`tabItemSpace`（`AspectSize`，默认 `"m"`）**：标签间距分级。
- **`tabMaxWidth`（`string | number`，无默认值）**：单标签最大宽度。
- **`defaultTab`（`string | number`，默认 `0`）**：默认激活页签（数字下标或按块名匹配，找不到回退第一块）；
  `keepTab` 本地存储恢复值优先于 `defaultTab`。
- **`keepTab`（`KeepInfo | string`，无默认值）**：持久化当前激活块 key（`uniqKey`，默认 `name` 或
  `B{index}`）；字符串支持 `"local: 键名"` 前缀，缺省用 `session` 存储（`use-keep.ts`）。
- **`beforeTabChange`（`(event: TabChangeEvent) => boolean | Promise<boolean>`，无默认值）**：
  切页签守卫，参数为 `{ to: TabDisplayItem, from?: TabDisplayItem }`（由 `_current_tab_key` 与目标
  `item.value` 经 `getTabItemByValue` 取出项对象）。**运行分支只看 `isAsyncFunc(props.beforeTabChange)`**
  （`TiLayoutTabs.vue:115-133`）：
  - **传真正的 `async` 函数**：`await` 结果，`false`（falsy）中止切换。**必须直接传 async 函数本身**，
    不要包成非 async 箭头函数返回它——`isAsyncFunc` 检查 `[object AsyncFunction]`，包装后会被误判为同步。
  - **传普通同步函数**：只有返回 falsy（如 `false`）中止切换；若普通函数返回 `Promise.resolve(false)`，
    Promise 对象本身是 truthy，会被当成「允许」**直接切换**（不支持普通函数返回 Promise 语义）。
  - **守卫抛错或 async reject**：`OnTabChange` 没有 try/catch——rejection 向外传播（Vue 全局
    `errorHandler` 能捕获到，实测抛出 `"guard-boom"`），本次切换中止（不会执行后面的 `changeTab`），
    但 rejection 不会像受控 false 那样被消费。业务侧若会抛错，请在守卫函数内部自己 try/catch 并返回 `false`。

### 外观

- **`mainStyle` / `mainClass`（无默认值）**：内容主区（`<main>`）的样式与类。
- **`className` / `style`**：根 `.ti-layout-tabs` 节点的类与样式（`TopClass` / `TopStyle` 已绑定）。

### 回调

- **`beforeTabChange`** 见「行为」；无其他渲染器注入。

### 嵌套

- **`blocks` 数组**：每个标签页由数据进入；内容块渲染为 `TiBlock`（自动 `cover` 铺满），
  子 `grid` / `tabs` 项再嵌套对应布局。
- **默认插槽（`#default`，作用域 `{main}`）**：覆盖当前标签内容区的渲染。

### 事件

- **`tab-change`**：载荷 `{to: TabDisplayItem, from?: TabDisplayItem}`。经 happy-dom 挂载实测的精确时序
  （已解决原审查「首挂载是否重复发」悬念）：
  1. **首挂载只发 1 次、不重复**：`onMounted`（`TiLayoutTabs.vue:208-214`）执行 `autoSetCurrentTablKey`
     后无条件 `emit("tab-change", {to: 初始项, from: undefined})`；`MainTab` 的 watch 只在后续值变化时跑，
     首挂载实测共收到 **1 次**（`to.value` 为初始块、`from` 为 `undefined`）。
  2. **第一次手动切换的 `from` 仍是 `undefined`**：`onMounted` 那次 emit 没有更新 `_emitted_tab_key`，
     所以第一次点其他页签触发 `watch(MainTab)` 时 `_emitted_tab_key.value` 仍为 undefined——实测第一次
     切到 `detail` 发 1 次且载荷 `{to: detail项, from: undefined}`；随后 `_emitted_tab_key` 被更新为当前
     key，第二次切回 `info` 时载荷 `from` 才是 `detail` 项。需要可靠 `from` 的代码请自己缓存上一次 `to`。
  3. **点击当前已激活页签不发 `tab-change`**：但会先调 `beforeTabChange`（实测 `beforeTabChange` 被调用
     1 次），因 `_current_tab_key` 未变化不触发 emit。
- **`block` / `_sub_block`**：载荷 `BlockEvent`；`OnBlockEventHappen` 在 `props.subLayout` 为真时发
  `_sub_block`，否则发 `block`（`TiLayoutTabs.vue:103-111`）。

组件通过 `defineExpose` 暴露的 **`changeTab(tabName)` 绕过守卫**：源码 `defineExpose({ changeTab })`
直接暴露内部 `changeTab`（`:135-138,153`），只设 `_current_tab_key` 并 `Keep.value.save`，**不调用
`beforeTabChange`**——实测 `beforeTabChange: () => false` 下调用 `changeTab('detail')` 仍切到 `detail`
并发出 `tab-change`。参数是块 `uniqKey`（默认 `name` 或 `B{index}`），不是数组下标（除非 `uniqKey` 即该字符串）。


> 本组件同时继承 `CommonProps`，共享 Props 见
> [共享 Props](../../10.concepts/02-common-props.md)。组件通过 `defineExpose` 暴露
> `changeTab(tabName)`，可在外部代码里切页签。

## 更多例子

以下 JSON 配置与注册表 `exampleProps` 一一对应（源例未改的 `comConf` 原样保留）；下方 Vue 标签已把 JSON 字段内联展开为字面量 Props，与 JSON 逐项相等（`@` 事件监听为外层宿主绑定除外）。

### 标签组位于顶部（`at-top`）

**JSON 配置**

```json
{
  "className": "fit-parent",
  "keepTab": "Ti-Demo-TiLayoutTabs-At-Top",
  "tabsAt": "top",
  "tabsAlign": "center",
  "wrapTabs": false,
  "tabItemSpace": "b",
  "blocks": [
    { "icon": "zmdi-info", "name": "info", "title": "Information" },
    { "icon": "zmdi-navigation", "name": "detail", "title": "Detail Settings" },
    { "icon": "zmdi-car-taxi", "name": "more", "title": "More Information" }
  ],
  "schema": {
    "info": { "comType": "TiRoadblock", "comConf": { "className": "is-text-r", "text": "信息区", "icon": "zmdi-info" } },
    "detail": {
      "comType": "TiForm",
      "comConf": { "fields": [{ "title": "Name", "name": "name", "comType": "TiInput" }] },
      "events": { "change": "detail-change" }
    },
    "more": { "comType": "TiRoadblock", "comConf": { "className": "is-info-r", "size": "large", "text": "更多信息", "icon": "zmdi-navigation" } }
  }
}
```

**Vue 标签**

```xml
<TiLayoutTabs
  class-name="fit-parent"
  keep-tab="Ti-Demo-TiLayoutTabs-At-Top"
  tabs-at="top"
  tabs-align="center"
  :wrap-tabs="false"
  tab-item-space="b"
  :blocks="blocks"
  :schema="schema"
/>
```

### 标签组位于底部（`at-bottom`）

**JSON 配置**

```json
{
  "className": "fit-parent",
  "keepTab": "Ti-Demo-TiLayoutTabs-At-Bottom",
  "tabsAt": "bottom",
  "tabsAlign": "right",
  "wrapTabs": false,
  "tabItemSpace": "b",
  "blocks": [
    { "icon": "zmdi-info", "name": "info", "title": "Information" },
    { "icon": "zmdi-navigation", "name": "detail", "title": "Detail Settings" },
    { "icon": "zmdi-car-taxi", "name": "more", "title": "More Information" }
  ],
  "schema": {
    "info": { "comType": "TiRoadblock", "comConf": { "className": "is-text-r", "text": "信息区", "icon": "zmdi-info" } },
    "detail": { "comType": "TiRoadblock", "comConf": { "className": "is-warn-r", "text": "详情区", "icon": "zmdi-navigation" } },
    "more": { "comType": "TiRoadblock", "comConf": { "className": "is-info-r", "size": "large", "text": "更多信息", "icon": "zmdi-navigation" } }
  }
}
```

**Vue 标签**

```xml
<TiLayoutTabs
  class-name="fit-parent"
  keep-tab="Ti-Demo-TiLayoutTabs-At-Bottom"
  tabs-at="bottom"
  tabs-align="right"
  :wrap-tabs="false"
  tab-item-space="b"
  :blocks="blocks"
  :schema="schema"
/>
```

## 总结

`TiLayoutTabs` 适合把多个互斥视图收进一排标签。页签里是「一组字段录入」时用 `TiTabsForm`；
需要行列同时分区而不是互斥切换时用 `TiLayoutGrid`。`beforeTabChange` 可直接传同步函数或原生 async 函数返回 false 阻止未保存离开（普通函数返回 Promise 与
rejection 语义见「行为」，程序内 `changeTab()` 不受它约束）；`keepTab` 让用户回到上次所在页。

## 延伸阅读

- **源码入口**
  - `src/lib/shelf/layout/tabs/ti-layout-tabs-index.ts` —— 注册表信息与示例。
  - `src/lib/shelf/layout/tabs/ti-layout-tabs-types.ts` —— `TabsLayoutProps`、`TabChangeEvent`。
  - `src/lib/shelf/layout/tabs/TiLayoutTabs.vue` —— 标签条与当前块装配、切换守卫。
  - `src/lib/shelf/layout/tabs/use-layout-tabs.ts` —— 标签配置与当前页签推导。
- **相关文档**
  - 互斥区块的栅格父容器：[TiLayoutGrid 栅格布局](./ti-layout-grid.md)。
  - 标签化的字段表单：[TiTabsForm 标签表单](./ti-tabs-form.md)。
  - 单个区块：[TiBlock 布局块](./ti-block.md)。
