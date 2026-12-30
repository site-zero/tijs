---
title: TiActionBar 动作条
keywords: [动作条, 工具栏, 菜单, action bar, toolbar, TiActionBar, 命令组, 下拉菜单]
status: done
---

# TiActionBar 动作条

## 介绍

`TiActionBar` 是动作类（`ACTION`）的成排命令容器，把一组按钮、分隔线、下拉分组、
复合按钮、自定义控件组织在同一行（`H`）或同一列（`V`）里。它是页面顶部工具条、
表单底部操作区、上下文菜单、按钮组的统一载体。

它不直接渲染单个按钮，而是把 `items` 数组里的每一项按 `type` 分发到不同的子视图：

- `action`：普通命令按钮，点击触发 `fire` 事件；
- `group`：带子菜单的顶级条目，点击展开浮层；
- `sep`：分隔线；
- `combin`：把多个子按钮拼成一组（如加粗 / 斜体 / 下划线）；
- `customized`：通过 `comType` 挂载任意注册组件。

使用时需要注意：

- 条目通过 `action` 字段声明行为，可以是字符串事件名、`ActionEventInfo`、`Invoke`
  描述，或一个回调函数；它们分走组件 `fire`、bus 事件、`Invoke`、函数回调四个出口，
  **并非都会发出组件 `fire`**（详见「回调」与「事件」）。
- 浮层展开后会自动罩一层点击遮罩，点击遮罩或窗口尺寸变化时收起所有分组。
- `V` 模式常用于上下文菜单 / 侧边竖排工具；`topItemAspectMode: "button"` 会把顶级
  条目渲染成按钮样式。

源码目录：`src/lib/action/actionbar/`。

## 例子

### JSON 配置

```json
{
  "items": [
    { "icon": "zmdi-floppy", "text": "保存", "action": "save" },
    {},
    { "text": "取消", "action": "cancel" }
  ]
}
```

### Vue 标签调用

```xml
<TiActionBar
  :items="[
    { icon: 'zmdi-floppy', text: '保存', action: 'save' },
    {},
    { text: '取消', action: 'cancel' }
  ]"
  @fire="onFire"
/>
```

## 控件参数

### 数据

- **`items`（`ActionBarItemRefer[]`，默认 `[]`）**：动作条的顶级条目列表。每一项可以是
  `ActionBarItem` 对象、字符串引用名、或 `[引用名, 局部覆盖]` 二元组；空对象 `{}`
  表示一个占位分隔（与 `type: "sep"` 等价）。
- **`vars`（`Vars`，无默认值）**：上下文变量，供条目的 `visible` / `enabled` /
  `altDisplay.test` 等 `TiMatch` 表达式取值；会被 `provide` 给所有子条目。
- **`barItemSet`（`Record<string, ActionBarItem> | (refer, setup) => ActionBarItem`，
  无默认值）**：注册一个命名条目集，之后 `items` 里就可以用字符串引用名复用同一份
  配置，再通过第二项局部覆盖。
- **`head` / `tail`（`TextFragment`，无默认值）**：动作条首尾的文字片段，支持
  `icon`、`text`、`textType`、`comType`、`comConf`；未提供时不渲染头尾槽。

### 行为

- **`name`（`string`，无默认值）**：动作条名称，仅用于调试时区分多个动作条。
- **`layoutMode`（`"H" | "V"`，默认 `"H"`）**：布局方向，`"V"` 适合上下文菜单、
  侧边竖排工具。
- **`topItemAspectMode`（`"normal" | "button"`，默认 `"normal"`）**：顶级条目的
  外观模式；`"button"` 会把每个顶级条目渲染成标准按钮样式。

### 外观

- **`topItemMinWidth`（`string | null`，默认 `"6em"`）**：顶级条目最小宽度；传 `null`
  关闭最小宽度约束。
- **`minWrapperWidth` / `maxWrapperWidth`（`string | null`，无默认值）**：下拉分组
  浮层、`V` 模式菜单条的最小 / 最大宽度。
- **`barPad`（`AspectSize | "none"`，默认 `"s"`）**：条目之间的间距分级。
- **`itemSize`（`AspectSize`，默认 `"s"`）**：条目字号分级 `t / s / m / b / h`。
- **`itemAlign`（`CssAlignment`，默认 `"left"`）**：条目在工具条内的横向对齐
  `left / center / right`。
- **`itemRadius`（`AspectSize | "none"`，默认 `"s"`）**：条目圆角分级。

### 回调

动作条本身不暴露用户回调函数 Prop；条目行为由 `ActionBarItem.action`（类型 `ActionBarAction`）声明。
四类 `action` 有**四个不同出口**（`build-action-bar-items.ts:50-149`）：

- **字符串**：作为 `fire` 的事件名发出，`payload` 为 `item.value ?? uniqKey`（`ItemAsAction.vue:19-20`
  把首参 `val` 传给回调，字符串闭包的第一个形参收到的就是 `val`；实测 `value: 42` 得到
  `{ name: 'save', payload: 42 }`，未设 `value` 得到 `{ name: 'close', payload: 'BAR_1' }`）。
  字符串 `"bus:> ..."` 在本组件内仍只是普通字符串事件名，本身只发 `fire`，不直接发总线。
- **普通 `ActionEventInfo`（`bus` 非真值）**：发组件 `fire`，载荷 `{ name: action.name, payload }`。
  `payload` 规则（`build-action-bar-items.ts:69-85`）：显式给了非 nil `payload` 时使用该值
  （`dynamic: true` 时经 `Util.explainObj({ value, vars }, payload, { evalFunc: false })` 解释）；
  未给 `payload` 时回退为 `value`，`value` 为空才用 `vars`——从 `ItemAsAction` 进来时 `value` 已兜底
  为 `item.value ?? uniqKey`（实测无 `payload` 的 `{ name: 'doNil' }` 得到 `payload: 'BAR_2'`）。
- **总线 `ActionEventInfo`（`bus: true`）**：**不发组件 `fire`**，改为 `bus.emit(eventName, payload)`
  （`payload` 规则同上，实测 `value: 'v-bus'` 未给 `payload` 时总线收到 `['busAct2', 'v-bus']`）。总线
  来自 `BUS_KEY` 注入；未注入总线时 `console.warn`（文案含既有拼写 `need bug to notify [...]`）并直接
  返回，`fire` 与总线都不发。
- **`Invoke`**：**不发组件 `fire`**，执行 `Util.genInvokingBy` 解析出的函数（从 `globalThis` 或 GUI
  explain 上下文按 `name` 点路径查函数，找不到时默认抛 `Error("fail to parse: ...")`）。**必须同时带
  `name`、`args`、`partial` 三个键**（如 `"partial": "left"`）才被 `isInvoke` 判为 Invoke
  （`src/_type/core-types.ts:698-716` 对 2 键对象也检查 `keys[2] === 'partial'`）：只有 `name`、`args`
  两键会落入字符串分支，发出 `name` 为该 action 对象的 `fire`（实测）。`args` 字符串项经
  `Str.toJsValue(..., { context: item.value ?? uniqKey, autoVar: true })` 转换：上下文路径字符串如
  `"ctxA"` 取上下文字段（实测 `value: { ctxA: 'C1' }`、`args: ['ctxA']` 时函数收到 `'C1'`），`".."`
  取整个上下文；`partial` 包装在 `fn()` 无额外入参调用下主要起通过三键检查的作用。
- **函数回调 `(value, vars, bus) => void`**：直接调用该函数，**不发组件 `fire`**。普通 `action`
  条目点击调用参数为 `(item.value ?? uniqKey, props.vars ?? {}, bus)`（实测三参原样传入，`bus` 为注入
  的 `BUS_KEY`）。

补充三条执行入口差异：

- `customized` 条目（`ItemAsCustomized.vue:36-45`）不靠点击触发，而是监听子控件的
  `changeEventName ?? "change"` 事件后调用包装后的 `props.action(val, ItemContext, bus)`：`val` 是子
  控件抛出的事件值，`ItemContext` 是 `state.vars` 与条目 `vars` 合并后的上下文；后续仍按上面四类闭包分流。
- 普通 `action` 按钮在 `BarItemTmpl.vue:81-88` 对 `hidden` 或 `disabled` 条目直接拦截点击，禁用条目
  不会进入上述四类动作（这一点与 `TiSidebar` 禁用仍发不同）。
- `action` 闭包默认经 `makeItemActionWithDebounce` 包一层 **300ms 前沿防抖**（lodash
  `leading: true, trailing: false`），条目 `debounce: 0` 关闭；外层 `useAsyncFire` 在异步动作未完成
  期间丢弃重复调用。

### 嵌套

- **`head`**：动作条开头区域；未提供 slot 时由 `props.head` 的 `TextFragment`
  渲染。
- **`tail`**：动作条结尾区域；未提供 slot 时由 `props.tail` 的 `TextFragment`
  渲染。

条目内部不提供 slot；`customized` 类型的条目通过自身的 `comType` / `comConf`
挂载任意子组件。

### 事件

- **`fire`**：载荷为 `ActionBarEvent`，形如 `{ name: string, payload?: any }`；只在动作
  走本地组件事件出口时触发——即「字符串 `action`」与「`bus` 非真值的 `ActionEventInfo`」（含
  `action` 类条目与 `combin` 内子项，以及 `customized` 条目在这两类配置下的回调出口）。
  `bus: true` 走总线、`Invoke` 执行函数、函数 `action` 直接调回调，这三类都**不发 `fire`**；
  `group` 展开、`sep` 分隔以及 `disabled` 条目点击也不会触发。需要统一收集总线动作时，
  请监听对应总线事件，不要只监听 `@fire`。

> 本组件同时继承 `CommonProps`（`className`、`style`），字段含义见
> [共享 Props](../../10.concepts/02-common-props.md)，本篇不再罗列。

## 更多例子

下面覆盖该组件几种典型配置模式。`simple`/`visibility`/`mode_v` 的 `items`（非 `options` 候选数组）按演示目标精简，Vue 标签 Props 键与 JSON 对应（已精简示例的 `items` 已在 XML 中内联为与 JSON 等价的字面量；其余保留示例未改动）。完整条目见精简示例源码指针。

### 简单动作条（`simple`）

**JSON 配置**

```json
{
  "vars": {"saving": false},
  "topItemAspectMode": "normal",
  "items": [
    {
      "icon": "zmdi-floppy",
      "text": "i18n:save-change",
      "altDisplay": {"test": {"saving": true}, "icon": "fas-spinner fa-pulse", "text": "i18n:saving"},
      "enabled": {"changed": true},
      "action": "save",
      "shortcut": "CTRL+S"
    },
    {
      "type": "group",
      "icon": "fas-bars",
      "items": [
        {
          "type": "action",
          "icon": "zmdi-refresh",
          "text": "i18n:refresh",
          "altDisplay": {"test": {"reloading": true}, "icon": "zmdi-refresh zmdi-hc-spin", "text": "i18n:loading"},
          "action": "reload",
          "shortcut": "CTRL+SHIFT+R"
        },
        {"text": "Action A", "action": {"bus": true, "name": "do:action", "payload": "A"}}
      ]
    }
  ]
}
```

**Vue 标签**

```xml
<TiActionBar
  :vars="{saving: false}"
  top-item-aspect-mode="normal"
  :items="[{icon: 'zmdi-floppy', text: 'i18n:save-change', altDisplay: {test: {saving: true}, icon: 'fas-spinner fa-pulse', text: 'i18n:saving'}, enabled: {changed: true}, action: 'save', shortcut: 'CTRL+S'}, {type: 'group', icon: 'fas-bars', items: [{type: 'action', icon: 'zmdi-refresh', text: 'i18n:refresh', altDisplay: {test: {reloading: true}, icon: 'zmdi-refresh zmdi-hc-spin', text: 'i18n:loading'}, action: 'reload', shortcut: 'CTRL+SHIFT+R'}, {text: 'Action A', action: {bus: true, name: 'do:action', payload: 'A'}}]}]"
/>
```

> 文档为精简示意（items 保留 1 个保存动作与 1 个含 2 个命令项的分组）；完整配置与源配置见源码 `src/lib/action/actionbar/example/ex-simple.ts`（exampleProps key：`simple`）。

### 可见性（`visibility`）

**JSON 配置**

```json
{
  "vars": {"ENABLE_CONSOLE": "no"},
  "items": [
    {
      "type": "action",
      "icon": "zmdi-keyboard",
      "text": "i18n:console",
      "action": "bus:> open-console",
      "shortcut": "ALT+SHIFT+T",
      "visible": {"ENABLE_CONSOLE": "yes"}
    }
  ]
}
```

**Vue 标签**

```xml
<TiActionBar
  :vars="{ENABLE_CONSOLE: 'no'}"
  :items="[{type: 'action', icon: 'zmdi-keyboard', text: 'i18n:console', action: 'bus:> open-console', shortcut: 'ALT+SHIFT+T', visible: {ENABLE_CONSOLE: 'yes'}}]"
/>
```

> 仅当 `vars.ENABLE_CONSOLE` 为 `"yes"` 时显示该条目（初值 `"no"` 隐藏）。源例其他条目的 `name` 字段
> （`ex-visiblity.ts` L14）未在 `ActionBarItem` 声明，精简时已一并避开。

> 文档为精简示意（items 保留演示 visible 的 1 个条目）；完整配置与源配置见源码 `src/lib/action/actionbar/example/ex-visiblity.ts`（exampleProps key：`visibility`）。

### 垂直模式（`mode_v`）

**JSON 配置**

```json
{
  "vars": {"saving": false},
  "layoutMode": "V",
  "topItemAspectMode": "button",
  "maxWrapperWidth": "10em",
  "items": [
    {"icon": "zmdi-search", "text": "i18n:search", "action": "search"},
    {
      "type": "group",
      "icon": "zmdi-settings",
      "text": "More",
      "items": [
        {"icon": "zmdi-share", "text": "Share", "action": "share"},
        {"icon": "zmdi-cloud-box", "text": "Load Setup", "action": "load_setup"}
      ]
    }
  ]
}
```

**Vue 标签**

```xml
<TiActionBar
  :vars="{saving: false}"
  layout-mode="V"
  top-item-aspect-mode="button"
  max-wrapper-width="10em"
  :items="[{icon: 'zmdi-search', text: 'i18n:search', action: 'search'}, {type: 'group', icon: 'zmdi-settings', text: 'More', items: [{icon: 'zmdi-share', text: 'Share', action: 'share'}, {icon: 'zmdi-cloud-box', text: 'Load Setup', action: 'load_setup'}]}]"
/>
```

> 文档为精简示意（items 保留 2 个顶层项、分组内保留 2 个子项）；完整配置与源配置见源码 `src/lib/action/actionbar/example/ex-mode-v.ts`（exampleProps key：`mode_v`）。

### 布尔选项（`bool`）

**JSON 配置**

```json
{
  "vars": { "showDeleted": false, "showMarkNum": false },
  "items": [
    {
      "icon": "zmdi-square-o",
      "text": "Show Deleted",
      "altDisplay": {
        "test": { "showDeleted": true },
        "icon": "zmdi-check-square",
        "text": "Hide Actived"
      },
      "action": "toggle-showDeleted"
    },
    {},
    {
      "type": "group",
      "icon": "fas-bars",
      "items": [
        {
          "icon": "zmdi-circle-o",
          "text": "Show Mark Number",
          "altDisplay": {
            "test": { "showMarkNum": true },
            "icon": "zmdi-check-circle",
            "text": "Hide Mark Number"
          },
          "action": "toggle-showMarkNum"
        }
      ]
    }
  ]
}
```

**Vue 标签**

```xml
<TiActionBar
  :vars="{ showDeleted: false, showMarkNum: false }"
  :items="items"
  @fire="onFire"
/>
```

> 示例配合注册表的 `exampleModel.fire` 把 `toggle-showDeleted` / `toggle-showMarkNum`
> 事件回写为 `vars` 布尔值翻转，从而让 `altDisplay.test` 切换图标与文字。

### 按钮组（`button_group`）

**JSON 配置**

```json
{
  "vars": { "saving": false },
  "topItemAspectMode": "button",
  "maxWrapperWidth": "10em",
  "itemSize": "b",
  "items": [
    { "icon": "zmdi-apple", "text": "i18n:ok", "className": "is-primary-r", "action": "ok" },
    { "text": "i18n:cancel", "className": "is-info-r", "action": "cancel" }
  ]
}
```

**Vue 标签**

```xml
<TiActionBar
  top-item-aspect-mode="button"
  max-wrapper-width="10em"
  item-size="b"
  :items="items"
  @fire="onFire"
/>
```

### 工具条（`toolbar`）

**JSON 配置**

```json
{
  "vars": { "bold": true, "italic": true, "heading": "H2" },
  "topItemAspectMode": "button",
  "topItemMinWidth": null,
  "itemSize": "m",
  "items": [
    {
      "comType": "TiDroplist",
      "comConf": {
        "placeholder": "Heading",
        "value": "=heading",
        "options": [
          { "value": "H1", "text": "Heading 1" },
          { "value": "H2", "text": "Heading 2" }
        ],
        "width": "150px"
      },
      "action": "heading"
    },
    {},
    {
      "type": "combin",
      "items": [
        {
          "icon": "zmdi-format-bold",
          "tip": "i18n:bold",
          "altDisplay": { "test": { "bold": true }, "className": "highlight" },
          "action": { "name": "toggleMark", "payload": { "mark": "bold" } }
        }
      ]
    },
    {},
    { "icon": "zmdi-link", "tip": "i18n:link", "action": "edit:link" }
  ]
}
```

**Vue 标签**

```xml
<TiActionBar
  top-item-aspect-mode="button"
  :top-item-min-width="null"
  item-size="m"
  :items="items"
  @fire="onFire"
/>
```

> 示例演示了把 `TiDroplist` 作为 `customized` 条目嵌入工具条，以及 `combin` 复合
> 按钮组的写法。

## 总结

`TiActionBar` 适合需要成排命令、统一间距、下拉分组的场景：表单底部操作区、富文本
工具条、页面顶部菜单、上下文菜单。只有一两个独立按钮时直接用 `TiButton` 更轻；
需要树形多级导航时改用 `TiSidebar`；需要页签切换时用 `TiTabs`。

已知限制：当前浮层分组的停靠位置由内置 CSS 变量控制，外部难以自定义浮层的弹出
方向（上 / 下 / 左 / 右）。

## 延伸阅读

- **源码入口**
  - `src/lib/action/actionbar/ti-action-bar-index.ts` —— 注册表信息与示例配置。
  - `src/lib/action/actionbar/ti-action-bar-types.ts` —— `ActionBarProps`、
    `ActionBarEmitter`、`ABarState`。
  - `src/lib/action/actionbar/TiActionBar.vue` —— 视图与条目分发。
  - `src/lib/action/actionbar/build-action-bar-items.ts` —— 条目解析与 `barItemSet`
    引用展开。
  - `src/lib/action/actionbar/use-action-bar.ts` —— 可见性、禁用与展开状态计算。
  - `src/lib/action/actionbar/ItemAsAction.vue` / `ItemAsGroup.vue` /
    `ItemAsCombin.vue` / `ItemAsCustomized.vue` —— 各类条目
    的子视图。
- **相关文档**
  - 单按钮：[ti-button](ti-button.md)。
  - 侧边导航：[ti-sidebar](ti-sidebar.md)。
  - 页签切换：[ti-tabs](ti-tabs.md)。
  - 事件回写规则：[事件绑定](../../10.concepts/03-event-binding.md)。
  - 共享 Props：[共享 Props](../../10.concepts/02-common-props.md)。
