---
title: TiTabs 标签组
keywords: [标签页, 页签, tabs, tab, TiTabs, 切换, 选项卡, tab bar]
status: done
---

# TiTabs 标签组

## 介绍

`TiTabs` 是动作类（`ACTION`）的水平页签条，把一组选项渲染成一排可点击的标签，
点击后通过 `change` 事件抛出当前选中项。它只负责标签条本身，不负责切换标签下方
的内容面板——内容切换由调用方根据 `change` 事件自行处理。

标签条支持顶部 / 底部两种位置、左 / 中 / 右对齐、超长时左右滚动按钮、每个标签
最大宽度限制，以及通过 `keepTab` 在本地记忆上次选中项。

使用时需要注意：

- 当前选中项由 `value` 与 `options` 中每项的 `value`（缺省为数组下标）匹配决定；
  组件不直接修改 `value`，需要调用方在 `change` 事件里回写。
- 标签过多超出容器宽度时，会在两侧自动出现左右滚动箭头；开启 `wrapTabs` 则改为
  换行排列。
- 声明 `keepTab` 后，组件挂载时会从本地存储读取上次选中值，若仍存在于
  `options` 中，会主动 `emit("change", it)` 触发一次回写。

源码目录：`src/lib/action/tabs/`。

## 例子

### JSON 配置

```json
{
  "tabsAt": "top",
  "tabsAlign": "left",
  "value": 1,
  "options": [
    {
      "value": 0,
      "icon": "zmdi-cast-connected",
      "text": "标签 0"
    },
    {
      "value": 1,
      "icon": "zmdi-favorite",
      "text": "标签 1"
    },
    {
      "value": 2,
      "text": "标签 2"
    }
  ]
}
```

上面 JSON 是动态渲染 / schema 场景使用的 `comConf`（纯 Props 对象）。

### Vue 标签调用

```xml
<TiTabs
  tabs-at="top"
  tabs-align="left"
  :value="1"
  :options="[
  {
    value: 0,
    icon: 'zmdi-cast-connected',
    text: '标签 0',
  },
  {
    value: 1,
    icon: 'zmdi-favorite',
    text: '标签 1',
  },
  {
    value: 2,
    text: '标签 2',
  },
]"
  @change="onTabChange"
/>
```

两组写法中的 Props 名称与取值一一对应；Vue 标签上的 `@` 事件监听是外层宿主绑定，不属于 `comConf` Props（事件回写规则见[事件绑定](../../10.concepts/03-event-binding.md)）。
`options` 项显式给出 `value`（与 `value: 1` 对应激活第二项），同时满足运行时取值和 TS `AnyOptionItem.value` 必填声明。

## 控件参数

### 数据

- **`value`（`any`，无默认值）**：当前选中项的值；与 `options` 中某项的 `value`
  （缺省为数组下标）相等时，该项高亮为当前标签。
- **`options`（`AnyOptionItem[]`，必填）**：标签选项列表；每项含 `value`（运行时缺省回退数组下标，
  但 TS 类型 `AnyOptionItem` 中 `value` 为必填键，纯 TS 字面量建议显式写出以免编译报错）、`text`、
  `icon`、`className`、`style`。

### 行为

- **`defaultTab`（`string | number`，无默认值）**：类型中已声明，当前版本视图
  未接线，调用方不要依赖。
- **`keepTab`（`KeepInfo`，无默认值）**：本地记忆上次选中项的配置（`KeepInfo` 为
  `KeepProps | string`，支持字符串 `"local: 键名"` 前缀指定 localStorage，缺省用 `session`
  存储，`use-keep.ts:33-47,60-69`）。挂载时（`TiTabs.vue:95-104`）从存储读出值并在 `options`
  中找到对应项就发一次 `change`——**不与 `props.value` 判等，即使与 `value` 相同也会发**，
  且这次只发 1 个参数（见「事件」）。

### 外观

- **`tabsAt`（`"top" | "bottom"`，默认 `"top"`）**：标签条位于内容区的上方还是
  下方。
- **`tabsAlign`（`"left" | "right" | "center"`，默认 `"left"`）**：标签在容器内
  的横向对齐。
- **`wrapTabs`（`boolean`，默认 `false`）**：标签过多时是否换行排列；关闭时
  改为横向滚动并出现左右箭头。
- **`tabItemSpace`（`AspectSize`，默认 `"m"`）**：标签之间的间距分级
  `t / s / m / b / h`。
- **`tabMaxWidth`（`string | number`，无默认值）**：单个标签的最大宽度；超出时
  标签内容省略号截断。

### 回调

本组件无用户回调函数；标签切换全部通过 `change` 事件向外抛出。

### 嵌套

本组件未提供插槽；标签内容由 `options` 数据驱动，不支持通过 slot 自定义单个标签
的渲染。

### 事件

- **`change`**：Vue emit 调用 `emit("change", current, old)` 传 **2 个参数**，处理函数
  签名为 `(current: TabDisplayItem, old?: TabDisplayItem) => void`；`TabDisplayItem` 含
  `className`、`style`、`current`、`index`、`icon`、`value`、可选 `text`。
  - **触发时机**：点击**任意**标签都会发，**包括点击当前已选中的标签**（`TiTabs.vue:69-76`
    没有 `current` 防重判断，默认不改成单触发；调用方如需去重请自行比较 `current.value`）。
  - **`current` 字段与参数含义**：`current` 参数是被点标签的克隆，`old` 参数是点击前
    `props.value` 对应标签的深克隆（找不到时为 `undefined`）。注意 `TabDisplayItem.current`
    字段是按 `props.value` 计算的（`use-tabs-item.ts:32-35`）：若父级未回写 `value`，点击
    标签 2 时载荷第 1 参的 `current` 字段仍为 `false`（实测载荷见测试快照）；重复点击当前
    标签时 `current` 与 `old` 内容相同且两者 `current` 字段都为 `true`。
  - **`keepTab` 挂载触发**：只传 1 个参数 `it`（第 2 参 `old` 为 `undefined`），`it.current`
    同样取决于 `props.value`（实测 `props.value=0`、keep 恢复值 `2` 时载荷 `it.current === false`）。

> 本组件继承 `CommonProps`：`className` 合并进根 `.ti-tabs` 类（`TiTabs.vue:35-45`）生效；
> 根节点未绑定 `props.style`（实测根元素无内联 `style`），单个标签样式请用 `options[i].style`
> 或 `tabMaxWidth`，共享字段说明见 [共享 Props](../../10.concepts/02-common-props.md)。

组件通过 `defineExpose` 暴露了实例方法 `getTabItemByValue(value)`，可在父组件
通过 `ref` 拿到对应标签的 `TabDisplayItem`。

## 更多例子

以下示例与注册表 `exampleProps` 一一对应，先给 JSON 配置，再给等价的 Vue 标签
写法。

### 位于顶部（`at-top`）

**JSON 配置**

```json
{
  "tabItemSpace": "m",
  "tabsAlign": "left",
  "tabsAt": "top",
  "value": 1,
  "options": [
    { "icon": "zmdi-cast-connected", "text": "i18n:ti-tabs-example-t0" },
    { "icon": "zmdi-favorite", "text": "i18n:ti-tabs-example-t1" },
    { "text": "i18n:ti-tabs-example-t2" },
    { "icon": "zmdi-ticket-star", "text": "i18n:ti-tabs-example-t3" },
    { "icon": "", "text": "i18n:ti-tabs-example-t4" }
  ]
}
```

**Vue 标签**

```xml
<TiTabs
  tab-item-space="m"
  tabs-align="left"
  tabs-at="top"
  :value="1"
  :options="options"
  @change="onTabChange"
/>
```

### 位于底部（`at-bottom`）

**JSON 配置**

```json
{
  "tabItemSpace": "b",
  "tabsAlign": "center",
  "tabsAt": "bottom",
  "value": 1,
  "options": [
    { "icon": "zmdi-cast-connected", "text": "i18n:ti-tabs-example-t0" },
    { "icon": "zmdi-favorite", "text": "i18n:ti-tabs-example-t1" },
    { "text": "i18n:ti-tabs-example-t2" }
  ]
}
```

**Vue 标签**

```xml
<TiTabs
  tab-item-space="b"
  tabs-align="center"
  tabs-at="bottom"
  :value="1"
  :options="options"
  @change="onTabChange"
/>
```

### 长长的标签项（`very-long`）

**JSON 配置**

```json
{
  "tabItemSpace": "m",
  "tabsAlign": "left",
  "tabsAt": "top",
  "value": 1,
  "tabMaxWidth": "200px",
  "options": [
    { "icon": "zmdi-cast-connected", "text": "This is Very Very Long Tabs" },
    { "icon": "zmdi-favorite", "text": "它的确有很多很多的标签文字，有时候你不得不换行显示" },
    { "text": "Sometimes, I don't know why anyone would design a label layout like this" },
    { "icon": "zmdi-ticket-star", "text": "但是作为一名有荣誉感的控件库作者，" },
    { "icon": "fas-heart", "text": "My pride demands that I come up with the perfect solution" }
  ]
}
```

**Vue 标签**

```xml
<TiTabs
  tab-item-space="m"
  tabs-align="left"
  tabs-at="top"
  :value="1"
  tab-max-width="200px"
  :options="options"
  @change="onTabChange"
/>
```

### 多多的标签项（`very-many`）

**JSON 配置**

```json
{
  "className": "fit-parent",
  "tabItemSpace": "m",
  "tabsAlign": "left",
  "tabsAt": "top",
  "value": 1,
  "options": [
    { "icon": "zmdi-cast-connected", "text": "AAA" },
    { "icon": "zmdi-favorite", "text": "BBB" },
    { "icon": "zmdi-favorite", "text": "CCC" },
    { "icon": "zmdi-favorite", "text": "DDD" },
    { "icon": "zmdi-favorite", "text": "EEE" }
  ]
}
```

**Vue 标签**

```xml
<TiTabs
  class="fit-parent"
  tab-item-space="m"
  tabs-align="left"
  tabs-at="top"
  :value="1"
  :options="options"
  @change="onTabChange"
/>
```

> 示例只列了前 5 项，完整示例含 20 个标签，用于演示溢出滚动箭头的出现。

## 总结

`TiTabs` 适合水平页签切换场景：详情页内的多个标签页、配置面板的分区、编辑器顶部
文件标签。组件本身不渲染内容面板，需要调用方根据 `change` 事件配合
`v-if` / `v-show` 切换下方内容。需要竖向树形导航时改用 `TiSidebar`；需要成排
命令按钮时用 `TiActionBar`。

已知限制：`defaultTab` 属性已声明但当前版本未接线；不支持标签关闭按钮 / 拖拽
排序等高级能力；标签条与内容面板的联动需调用方自行实现。

## 延伸阅读

- **源码入口**
  - `src/lib/action/tabs/ti-tabs-index.ts` —— 注册表信息与示例配置。
  - `src/lib/action/tabs/ti-tabs-types.ts` —— `TabsProps`、`TabsEmitter`、
    `TiTabsApi`。
  - `src/lib/action/tabs/TiTabs.vue` —— 视图、溢出滚动与 `change` 派发。
  - `src/lib/action/tabs/use-tabs-item.ts` —— 选项到标签显示项的转换。
  - `src/lib/action/tabs/use-tabs-overflow.ts` —— 溢出观测与左右箭头显隐。
- **相关文档**
  - 竖向导航：[ti-sidebar](ti-sidebar.md)。
  - 成排命令：[ti-action-bar](ti-action-bar.md)。
  - 共享 Props：[共享 Props](../../10.concepts/02-common-props.md)。
  - 事件回写规则：[事件绑定](../../10.concepts/03-event-binding.md)。
