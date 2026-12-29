---
title: TiSwitcher 开关组
keywords: [开关组, 分段选择, switcher, TiSwitcher, 按钮组, 标签组, 单选多选按钮]
status: done
---

# TiSwitcher 开关组

## 介绍

`TiSwitcher` 把一组选项渲染成一排可点击的分段按钮 / 开关按钮，可做单选或多选。
**多选清空发出的载荷是空数组 `[]` 而不是 `null`；单选模式下点击「已选中的按钮」不会取消选择、也不发 `change`。**
- 组件 `race` 为 `INPUT`，源码目录为 `src/lib/input/switcher/`。
- `readonly` 当前源码已有效：内部 `onSelect` 有只读守卫且 `selectable` 的 `canSelect` 为 false，只读点击实测 0 `change`。

## 例子

先给一份最小可用配置，同时给出 schema / `comConf` 的 JSON 形态与 Vue 模板形态（两者配置项等价，Vue 片段附 `@change` 监听入口）：

### JSON 配置

```json
{
  "value": "b",
  "options": [
    {
      "value": "a",
      "text": "A"
    },
    {
      "value": "b",
      "text": "B"
    }
  ]
}
```

初值 `'b'` 选中第二个按钮 `B`；受控使用请配合 `v-model` 回写 `value`。

### Vue 标签调用

```xml
<TiSwitcher
  value="b"
  :options="[{value: 'a', text: 'A'}, {value: 'b', text: 'B'}]"
  @change="onChange"
/>
```

（Vue 标签片段的 props 绑定与上面的 JSON `comConf` 一一对应；`@change` 为可选事件监听示例。）

## 控件参数

> 机械共享 Props（尺寸、颜色、样式、提示、禁用等横切字段）不在此逐一复制，见 [共享 Props](../../10.concepts/02-common-props.md)。`readonly` 因涉及本组只读契约在本篇「行为」单列。

### 数据

- **`value`（`TableRowID | TableRowID[]`，默认 无统一默认）**：单选为标量值、多选推荐数组值。注意注册表 `multi` 示例源配置写的是 `value: 'cow'` + `multi: true` 的标量初值：组件实测能容忍并渲染 1 个选中按钮，但业务多选仍建议传数组。
- **`multi`（`boolean`，默认 `false`（未设默认即假））**：是否多选。多选模式下点击切换按钮的选中/未选中状态。
- **`options`（`OptionsInput`，默认 无）**：选项数组或命名字典配置。按钮文本与图标只承诺标准字段 `{value, text, icon, tip}`（或默认回退字段）。
- **`dictVars`（`Vars`，默认 无）**：命名字典变量参数，会传给 `useOptions`。
- **getOptionIcon / getOptionText / getOptionTip / getOptionValue（未透传）**：类型虽继承自 `OptionsProps`，但 `use-switcher.ts:39` 调用 `useOptions(...)` 时只传了 `options`、`dictVars` 和固定的 `mustInOptions: true`，**没有透传这 4 个 `getOption*` getter**（而 `useOptions` 正是在那里读取它们构建字典）。实测 `{code, label}` 行只传 `getOptionValue: 'code', getOptionText: 'label'` 时渲染出 2 个 `.sw-item` 但 `.it-text` 文本节点数为 **0**。字段名非标准时请先用 `toStdItem` 类手段在外部把数据映射成 `{value, text, icon, tip}` 再传给 `options`。
- **mustInOptions 说明**：`use-switcher.ts` 给 `useOptions` 硬传了 `mustInOptions: true`，但 `useOptions` 本身不读取 `mustInOptions`（`SwitcherProps` 未把 `mustInOptions` 当公开有效能力），字典与候选主口径以 [字典模型](../../10.concepts/06-dict-model.md) 主表为准。
- **`maxChecked`（`number`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`use-switcher.ts:137`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`minChecked`（`number`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`use-switcher.ts:136`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。

### 行为

- **`readonly`（`boolean | Match`，默认 无（假值））**：只读时禁止点选切换，不发 `change`。
- **`minChecked` / `maxChecked`（`number`，默认 无）**：多选时由 `useSelectable` 约束最少/最多选中数：实测 `multi: true, minChecked: 1` 受控值 `['a']` 点取消 `'a'` 被夹回、不发 `change`。单选模式因「点已选按钮本来就不触发 toggle」同样无法靠点已选按钮清空。
- **单选取消为什么走不到 null 分支**：`use-switcher.ts` 发射代码里虽有 `val ?? null` 的空值兜底（`:222-225`），但单选点击走的是 `toggleId` 链路，而 `useSelectable.canCheckItem` 在非多选（`!props.multi`）时返回 `false`——**单选点击已选按钮不会触发取消**。受控 v-model 下实测先点 `'a'` 再点 `'b'` 的事件序列只有 `['b']`。多选发射数组 `vals`（`:208`），清空为 `[]`。
- **`autoI18n`（`boolean`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`use-switcher.ts:56`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`getOptionText`（`string | Convertor<Vars, string | undefined>`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.getOptionText`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。
- **`getOptionTip`（`string | Convertor<Vars, string | undefined>`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.getOptionTip`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。
- **`getOptionValue`（`string | ((item: Vars, index: number) => any)`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.getOptionValue`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。

### 外观

- **`itemSize`（`AspectSize`，默认 `"s"`）**：开关按钮尺寸档位（`withDefaults` 默认 `'s'`）。
- **`itemGap` / `itemRadius`（`string`，默认 `"t"` / `"t"`）**：按钮间距与圆角档位。
- **`defaultItemType`（`LogicType`，默认 `"info"`）**：未选中按钮的默认主题类型；单个选项也可自带 `type` 字段（如注册表 `buttons` 示例的 `'info'`/`'warn'`/`'danger'`）。
- **`nowrap`（`boolean`，默认 `false`）**：按钮组是否不换行。
- **`itemStyle`（`Vars`，默认 无）**：自定义每个按钮的内联样式对象（注册表 `icons` 示例用它做圆形按钮尺寸与圆角）。
- **`getOptionIcon`（`string | Convertor<Vars, IconInput | undefined>`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.getOptionIcon`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。
- **`itemGap`（`AspectSize | "none"`，默认 `t`）**：源码运行链读取该字段（消费点证据：`TiSwitcher.vue:40`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`itemRadius`（`AspectSize | "none"`，默认 `t`）**：源码运行链读取该字段（消费点证据：`use-switcher.ts:75`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。

### 回调

本组件无专属函数回调参数。

### 嵌套

本组件未向外部提供模板插槽，按钮图标与文字完全由 `options` 数据决定。

### 事件

- **`change`**（载荷 `TableRowID` 或 `TableRowID[]`）：
  - 多选：点击切换选中集合后发出最新数组；取消最后一项时载荷是 **`[]`**（空数组），不是 `null`。受控 `value: ['a']` 依次点击 `b`、`a`、`b` 实测事件序列为 `[['a','b'], ['b'], []]`。
  - 单选：点击未选中按钮发出新选中的标量值；点击当前已选中按钮不取消、不发事件。
  - 只读时任何点击均不发事件。

## 更多例子

下面逐个对应 `ti-xxx-index.ts` 中的 `exampleProps`（示例名与注册表 `name` 保持一致，JSON 为 `comConf` 原文，Vue 为等价标签写法）。

### i18n:simple（`simple`）

**JSON 配置**

```json
{
  "value": "cow",
  "multi": false,
  "nowrap": false,
  "itemSize": "b",
  "itemGap": "t",
  "itemRadius": "t",
  "defaultItemType": "info",
  "options": [
    {
      "value": "cow",
      "text": "Cow",
      "icon": "fas-cow"
    },
    {
      "value": "crow",
      "text": "Crow",
      "icon": "fas-crow"
    },
    {
      "value": "dog",
      "text": "Dog",
      "icon": "fas-dog"
    },
    {
      "value": "cat",
      "text": "Cat",
      "icon": "fas-cat"
    }
  ]
}
```

**Vue 标签**

```xml
<TiSwitcher
  value="cow"
  :multi="false"
  :nowrap="false"
  item-size="b"
  item-gap="t"
  item-radius="t"
  default-item-type="info"
  :options="[{value: 'cow', text: 'Cow', icon: 'fas-cow'}, {value: 'crow', text: 'Crow', icon: 'fas-crow'}, {value: 'dog', text: 'Dog', icon: 'fas-dog'}, {value: 'cat', text: 'Cat', icon: 'fas-cat'}]"
  @change="onChange"
/>
```

默认单选按钮组，`value: 'cow'` 初始选中 `Cow`。

### i18n:ti-switcher-example-multi（`multi`）

**JSON 配置**

```json
{
  "value": "cow",
  "multi": true,
  "nowrap": false,
  "itemSize": "m",
  "itemGap": "s",
  "itemRadius": "m",
  "defaultItemType": "info",
  "options": [
    {
      "value": "hippo",
      "text": "Hippo",
      "icon": "fas-hippo"
    },
    {
      "value": "cow",
      "text": "Cow",
      "icon": "fas-cow"
    },
    {
      "value": "spider",
      "text": "Spider",
      "icon": "fas-spider"
    },
    {
      "value": "frog",
      "text": "Frog",
      "icon": "fas-frog"
    },
    {
      "value": "bugs",
      "text": "Bugs",
      "icon": "fas-bugs"
    },
    {
      "value": "otter",
      "text": "Otter",
      "icon": "fas-otter"
    },
    {
      "value": "feather",
      "text": "Feather",
      "icon": "fas-feather"
    },
    {
      "value": "fish",
      "text": "Fish",
      "icon": "fas-fish"
    },
    {
      "value": "dragon",
      "text": "Dragon",
      "icon": "fas-dragon"
    },
    {
      "value": "locust",
      "text": "Locust",
      "icon": "fas-locust"
    },
    {
      "value": "dove",
      "text": "Dove",
      "icon": "fas-dove"
    },
    {
      "value": "crow",
      "text": "Crow",
      "icon": "fas-crow"
    },
    {
      "value": "dog",
      "text": "Dog",
      "icon": "fas-dog"
    },
    {
      "value": "worm",
      "text": "Worm",
      "icon": "fas-worm"
    },
    {
      "value": "shrimp",
      "text": "Shrimp",
      "icon": "fas-shrimp"
    },
    {
      "value": "mosquito",
      "text": "Mosquito",
      "icon": "fas-mosquito"
    },
    {
      "value": "horse",
      "text": "Horse",
      "icon": "fas-horse"
    },
    {
      "value": "cat",
      "text": "Cat",
      "icon": "fas-cat"
    }
  ]
}
```

**Vue 标签**

```xml
<TiSwitcher
  value="cow"
  :multi="true"
  :nowrap="false"
  item-size="m"
  item-gap="s"
  item-radius="m"
  default-item-type="info"
  :options="[{value: 'hippo', text: 'Hippo', icon: 'fas-hippo'}, {value: 'cow', text: 'Cow', icon: 'fas-cow'}, {value: 'spider', text: 'Spider', icon: 'fas-spider'}, {value: 'frog', text: 'Frog', icon: 'fas-frog'}, {value: 'bugs', text: 'Bugs', icon: 'fas-bugs'}, {value: 'otter', text: 'Otter', icon: 'fas-otter'}, {value: 'feather', text: 'Feather', icon: 'fas-feather'}, {value: 'fish', text: 'Fish', icon: 'fas-fish'}, {value: 'dragon', text: 'Dragon', icon: 'fas-dragon'}, {value: 'locust', text: 'Locust', icon: 'fas-locust'}, {value: 'dove', text: 'Dove', icon: 'fas-dove'}, {value: 'crow', text: 'Crow', icon: 'fas-crow'}, {value: 'dog', text: 'Dog', icon: 'fas-dog'}, {value: 'worm', text: 'Worm', icon: 'fas-worm'}, {value: 'shrimp', text: 'Shrimp', icon: 'fas-shrimp'}, {value: 'mosquito', text: 'Mosquito', icon: 'fas-mosquito'}, {value: 'horse', text: 'Horse', icon: 'fas-horse'}, {value: 'cat', text: 'Cat', icon: 'fas-cat'}]"
  @change="onChange"
/>
```

注册表源配置为 `value: 'cow'` + `multi: true`（标量初值被兼容包装出 1 个选中项），建议业务里多选初值写 `['cow']` 数组并受控回写。

### i18n:ti-switcher-example-icons（`icons`）

**JSON 配置**

```json
{
  "value": [
    "frog",
    "spider"
  ],
  "multi": true,
  "nowrap": false,
  "itemSize": "b",
  "itemGap": "t",
  "itemRadius": "none",
  "minChecked": 1,
  "maxChecked": 5,
  "itemStyle": {
    "borderRadius": "50%",
    "justifyContent": "center",
    "width": "50px",
    "height": "50px"
  },
  "defaultItemType": "text",
  "options": [
    {
      "value": "hippo",
      "icon": "fas-hippo"
    },
    {
      "value": "spider",
      "icon": "fas-spider"
    },
    {
      "value": "frog",
      "icon": "fas-frog"
    },
    {
      "value": "bugs",
      "icon": "fas-bugs"
    },
    {
      "value": "otter",
      "icon": "fas-otter"
    },
    {
      "value": "feather",
      "icon": "fas-feather"
    },
    {
      "value": "dragon",
      "icon": "fas-dragon"
    },
    {
      "value": "locust",
      "icon": "fas-locust"
    },
    {
      "value": "shrimp",
      "icon": "fas-shrimp"
    },
    {
      "value": "mosquito",
      "icon": "fas-mosquito"
    }
  ]
}
```

**Vue 标签**

```xml
<TiSwitcher
  :value="['frog', 'spider']"
  :multi="true"
  :nowrap="false"
  item-size="b"
  item-gap="t"
  item-radius="none"
  :min-checked="1"
  :max-checked="5"
  :item-style="{borderRadius: '50%', justifyContent: 'center', width: '50px', height: '50px'}"
  default-item-type="text"
  :options="[{value: 'hippo', icon: 'fas-hippo'}, {value: 'spider', icon: 'fas-spider'}, {value: 'frog', icon: 'fas-frog'}, {value: 'bugs', icon: 'fas-bugs'}, {value: 'otter', icon: 'fas-otter'}, {value: 'feather', icon: 'fas-feather'}, {value: 'dragon', icon: 'fas-dragon'}, {value: 'locust', icon: 'fas-locust'}, {value: 'shrimp', icon: 'fas-shrimp'}, {value: 'mosquito', icon: 'fas-mosquito'}]"
  @change="onChange"
/>
```

多选图标按钮组，配 `minChecked: 1`（至少保留一个）与 `itemStyle` 圆形样式。

### i18n:ti-switcher-example-buttons（`buttons`）

**JSON 配置**

```json
{
  "value": "info",
  "multi": true,
  "nowrap": false,
  "itemSize": "b",
  "itemGap": "b",
  "itemRadius": "b",
  "options": [
    {
      "value": "info",
      "text": "Info",
      "type": "info"
    },
    {
      "value": "warn",
      "text": "Warn",
      "type": "warn"
    },
    {
      "value": "danger",
      "text": "Danger",
      "type": "danger"
    }
  ]
}
```

**Vue 标签**

```xml
<TiSwitcher
  value="info"
  :multi="true"
  :nowrap="false"
  item-size="b"
  item-gap="b"
  item-radius="b"
  :options="[{value: 'info', text: 'Info', type: 'info'}, {value: 'warn', text: 'Warn', type: 'warn'}, {value: 'danger', text: 'Danger', type: 'danger'}]"
  @change="onChange"
/>
```

带 `type` 主题色的按钮组（`multi: true`，`value: 'info'` 单元素标量初态同 `multi` 示例说明）。

## 总结

`TiSwitcher` 适合少量选项的直观按钮排布：单选发出新标量值且点已选不取消，多选发出数组且清空为 `[]`。它不支持 `getOption*` 字段映射（数据请先整理成标准 `value`/`text` 字段），纵向列表单选选 `TiRadioList`、纵向多选选 `TiCheckList`。

## 延伸阅读

- **源码入口**
  - `src/lib/input/switcher/ti-switcher-index.ts` —— 注册表信息与示例配置。
  - `src/lib/input/switcher/ti-switcher-types.ts` —— `SwitcherProps`。
  - `src/lib/input/switcher/TiSwitcher.vue` —— 视图与按钮组接线。
  - `src/lib/input/switcher/use-switcher.ts` —— `SwitcherEmitter` 与选择逻辑。
- **相关文档**
  - 可选项与选择状态 hook：[use-options](../../40.features/options/use-options.md)、[use-selectable](../../40.features/interaction/use-selectable.md)。
  - 纵向单选 / 多选列表：[ti-radio-list](ti-radio-list.md)、[ti-check-list](ti-check-list.md)。
  - 共享 Props：[02-common-props.md](../../10.concepts/02-common-props.md)。
