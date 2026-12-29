---
title: TiMultiDroplist 多选下拉框
keywords: [多选, 下拉框, multi-droplist, TiMultiDroplist, 标签多选, 选项过滤, INPUT, optionFilter, optionKeepRaw, 级联, 联动, 二级下拉]
status: done
---

# TiMultiDroplist 多选下拉框

## 介绍

`TiMultiDroplist` 是输入类（`INPUT`）的多选下拉框：已选值以标签（`TiTags`）的形式铺在
输入框里，非只读且存在字典 / 选项源（`_dict`）时点击输入区弹出选项浮层。在浮层里勾选或取消勾选
只更新内部暂存 `_it_values` 并刷新标签预览，**不会立即触发 `change`**。它适合「一个字段允许选
多个枚举值」的场景，比如多选标签、多选收件人、批量筛选条件。

三种「关闭 / 收尾」动作语义完全不同，务必区分（源码 `TiMultiDroplist.vue` 与 `use-multi-droplist-api.ts`）：

- **点击遮罩（`.part-mask`）＝提交暂存值并收起浮层**：调用 `tryNotifyChange()`（默认取 `_it_values`），只有当暂存值非 `undefined` 且与 `props.value` 按 `_.isEqual` 不等时才 `emit('change', vals ?? null)`；随后执行 `clearOptionsData()` 并将浮层状态置为 `'hide'`。在浮层内全取消勾选（暂存为 `[]`）后点遮罩，发出的是 **`[]` 空数组**（不是 `null`）；打开后未做任何勾选再点遮罩则不发 `change`。
- **点击浮层底部「清除」（footer 第 1 个 `<a>`）＝提交 `null`，但不收起浮层**：调用 `tryNotifyChange(null)`。当 `props.value` 本来就是 `null` 时因相等跳过、**0 次 emit**；当 `props.value` 为 `undefined` 或其他非空值时发出一次 `null`（`undefined` 与 `null` 在 `_.isEqual` 下不等）。它不调用 `clearOptionsData()`、也不改变浮层显隐，点完浮层仍然打开。
- **点击浮层底部「取消」（footer 第 2 个 `<a>`）＝丢弃暂存、回滚并收起，绝不 `emit`**：调用 `cancelChange()`，执行 `clearOptionsData()` + 置 `'hide'` + 按 `props.value` 原值重新加载标签项（`onPropsValueChange`）。实测勾选 `'cow'` 后点「取消」，`change` 0 次，浮层隐藏，标签文本从含 `Cow` 回滚为只显示原选的 `Otter`。

使用时需要注意：

- `value` 传单个 id（字符串 / 数字）也能工作，组件内部会把它包成单元素数组。`change` 载荷可能是 `null` 也可能是 `[]`：标签删到 0 个、清除按钮走 `null`；浮层内全取消勾选后点遮罩走 `[]`（见上）。
- 浮层顶部的关键字过滤框只是对**已加载到本地**的候选做前端过滤（见「行为」`showOptionKeyword` 的真实阈值规则），不影响已选标签，也不会触发远程关键字重查。
- 已选标签删除（`removeItem`）与拖拽排序（`changeItems`）立即调用 `tryNotifyChange`：删空发 `null`，非空发数组；拖拽排序若结果与 `props.value` 深比较相等也不 emit。

源码目录：`src/lib/input/multi-droplist/`。

## 例子

### JSON 配置

```json
{
  "value": ["otter", "locust"],
  "placeholder": "Choose one Animal",
  "options": [
    { "value": "otter", "text": "Otter" },
    { "value": "locust", "text": "Locust" },
    { "value": "dove", "text": "Dove" }
  ]
}
```

### Vue 标签调用

```xml
<TiMultiDroplist
  :value="['otter', 'locust']"
  placeholder="Choose one Animal"
  :options="[
    { value: 'otter', text: 'Otter' },
    { value: 'locust', text: 'Locust' },
    { value: 'dove', text: 'Dove' }
  ]"
  @change="onChange"
/>
```

## 控件参数

### 数据

- **`value`（`TableRowID | TableRowID[] | null`，无默认值）**：当前选中值的 id 集合；传单值会被 `_.concat([], props.value)` 转成数组处理；空集合对外是 `null` 还是 `[]` 取决于触发路径（见「介绍」三分支与「事件」）。
- **选项来源**：`options`、字典相关字段（`dictVars`、`getIcon`、`getText`、`getTip`、
  `getValue`）来自字典配置，选项数据的加载与翻译规则见
  [字典模型](../../10.concepts/06-dict-model.md)。
- **选项过滤与固定项（继承 `BoxOptionsDataProps` / `OptionsFilterProps`）**：候选列表按
  「清除项 → 固定项 → 过滤后的字典项」拼装；流水线规则见
  [use-options-filter](../../40.features/options/use-options-filter.md)，字段级级联的完整示例见
  [options-cascade](../../40.features/options/options-cascade.md)。
  - **`optionFilter`（`Record<string, any> | Record<string, any>[] | BoxOptionFilterMaker | "lookup"`，无默认值）**：
    候选过滤器。对象 / 数组按 `Match` 匹配描述过滤（如 `{ type: "VOLUME" }`）；函数接收
    `optionFilterVars` 返回 `(item) => boolean`；`"lookup"` 走 `lookup` 规则（本组件默认
    `lookup: ["*~value", "*~text"]`）。注意本组件传给 `useBoxOptionsData` 的 `setup` 只有 `{ dict }`、没有提供 `getHint`，`optionFilter` 的 `"lookup"` 形态拿不到浮层关键字 hint；浮层关键字
    输入框是在 `DisplayOptionsData` 里直接用 `_item_lookup.matchAny(it, _keyword)` 对候选做本地匹配，
    只有 `isShowOptionKeyword` 为真且 `_keyword` 非空时才生效。
  - **`optionFilterVars`（`Vars`，无默认值）**：过滤器上下文——函数形态作为入参，对象形态用于解释
    `optionFilter` 里的变量（`=键` 写法）。
  - **`fixedOptions`（`Vars[] | (() => Vars[])`，无默认值）**：置顶到候选列表前部的固定项；
    函数形态每次取列表现算。
  - **`optionKeepRaw`（`boolean`，默认 `false`）**：是否保留字典原始项。**按自定义字段
    （如 `type`）过滤时必须设为 `true`**，否则选项先被转成 `{icon,text,tip,value}` 标准项，
    自定义字段会被丢弃，过滤条件命中不了。
  - **`showCleanOption`（`boolean`，默认 `false`）**：是否在候选列表首部插入“清除”项（`value: null`）。
  - **`clearOptionItemIcon`（`IconInput | null`，无默认值）**：清除项图标；传 `null` 不显示图标。
    源码注释称缺省 `zmdi-delete`，但当前实现直接取传入值、未回填默认图标，需要时请显式传入。
  - **`clearOptionItemText`（`string`，默认 `"i18n:clear"`）**：清除项文字，支持 `i18n:` 写法。
  - **`clearOptionItemStyle`（`Vars`，默认 `{ color: "var(--ti-color-secondary)" }`）**：清除项内联样式。
- **`tags`（`TagsProps`，无默认值）**：已选标签组 `TiTags` 的透传配置，可以调整标签的
  类型、尺寸等。
- **`tagsStyle`（`Vars`，无默认值）**：标签组容器追加的内联样式。
- **`tipUseHint` / `forceCookHint`（`boolean`，默认均 falsy，来自 `BoxOptionsDataProps`）**：远程字典提示查询开关。底层 `useBoxOptionsData` 只有在 `tipUseHint && (hint || forceCookHint)` 时才调 `dict.queryData(cooked_hint, signal)`，否则调 `dict.getData(false, signal)`。**本组件打开选项的实情是始终拉全量候选**：
  - `openOptions` 调用 `opts.reloadOptioinsData()` 时**不传 hint**（`hint === undefined`）。因此默认 `{}` 或只开 `{ tipUseHint: true }` 都直接走 `getData` 全量。
  - 即使同时传 `{ tipUseHint: true, forceCookHint: true }` 进入 `queryData` 分支，传给 `dict.queryData` 的首参也是 `undefined`，`DictImpl.queryData` 因 `_.isEmpty(undefined)` 内部仍回退调用全量 `getData`（挂载命名远程字典实测：`queryData` spy 调用 1 次且首参 `undefined`、自定义 `query` 收到的 hints 仍是 `[]`、`getData` 调用 1 次）。
  - 因此在当前版本中，远程字典请按全量候选加载容量设计；关键字输入框只对这批本地候选做 `matchAny` 过滤，不会按输入关键字触发远程 `query`。字典加载与查询规则见 [字典模型](../../10.concepts/06-dict-model.md)。

### 行为

- **`showOptionKeyword`（`number | boolean`，默认 `7`）**：是否在浮层顶部显示关键字过滤框。**当前源码存在运算符优先级缺陷（保持 legacy 未改）**：数字分支表达式写的是 `FilteredOptionsData.value?.length || 0 >= props.showOptionKeyword`，由于 `>=` 先于 `||` 求值，等价于 `length || (0 >= threshold)`：
  - 加载后候选数 `length > 0` 时直接返回非零 `length`（真值），**不比较阈值**——默认 `7` 时 2 项候选也会显示过滤框（实测存在 `header .keyword input`）；未打开选项前 `_options_data` 未加载则 `length` 为 `0`。
  - 候选数为 `0` 时才比较 `0 >= threshold`：默认 `7` 时空候选不显示（实测不存在输入框）；传 `0` 且候选非空时也显示。
  - 布尔形态走 `_.isNumber` 之后的 `return props.showOptionKeyword`：`false` 恒不显示、`true` 恒显示；显式传 `null` 在开头 `_.isNil` 分支返回 `false`。
- **只读**：`readonly` 来自共享只读配置，`openOptions` 首行 `if (props.readonly) return` 直接拦截，只读状态下不弹出选项浮层，标签不可编辑、不可删除。
- **占位文本**：`placeholder` 为空值时显示，默认 `"i18n:no-selected"`；字段含义见
  [共享 Props](../../10.concepts/02-common-props.md)。

### 外观

- **`nowrap`（`boolean`，无默认值）**：已选标签是否强制单行不换行；透传给 `TiTags`。
- **状态色**：标签默认类型由 `type`（`LogicType`）决定，颜色变量来源见
  [样式系统](../../10.concepts/05-style-system.md)。
- **`width`（`string`，无默认值）**：控件固定宽度。

### 回调

本组件无此组参数。

### 嵌套

本组件未提供插槽，输入区与浮层内容全部由 `value`、`options` 与 `tags` 数据属性决定。

### 事件

- **`change`**：载荷为 `null | TableRowID[]`。触发分支清单：
  - 点遮罩提交暂存：暂存非 `undefined` 且与 `props.value` 深比较不等时触发（载荷为暂存 id 数组，全取消勾选时为 `[]`）；未改动暂存时不触发。
  - 点浮层「清除」按钮：调 `tryNotifyChange(null)`，`props.value` 不为 `null` 时触发载荷 `null`（`props.value === null` 时不触发）；该分支不收起浮层。
  - 标签删除 / 拖拽排序：删除最后一个标签时载荷为 `null`；删除部分标签或排序产生新数组时载荷为 `TableRowID[]`（同样与 `props.value` 相等则跳过）。
  - **不触发 `change` 的路径**：浮层内勾选本身（只更新暂存）和点「取消」按钮（回滚并收起）。

> 本组件同时继承 `CommonProps`、`DictProps`、`PlaceholderProps`、`ReadonlyProps`、
> `BoxAspectProps`、`BoxOptionsDataProps`、`BoxDropListProps`，字段含义见
> [共享 Props](../../10.concepts/02-common-props.md) 与
> [字典模型](../../10.concepts/06-dict-model.md)，本篇不再罗列。

## 更多例子

以下示例与注册表 `exampleProps` 一一对应。

### 简单多选（`simple`）

**JSON 配置**

```json
{
  "value": ["otter", "locust"],
  "placeholder": "Choose one Animal",
  "options": [
    { "value": "hippo", "text": "Hippo" },
    { "value": "cow", "text": "Cow" },
    { "value": "spider", "text": "Spider" },
    { "value": "frog", "text": "Frog" },
    { "value": "bugs", "text": "Bugs" },
    { "value": "otter", "text": "Otter" },
    { "value": "feather", "text": "Feather" },
    { "value": "fish", "text": "Fish" },
    { "value": "dragon", "text": "Dragon" },
    { "value": "locust", "text": "Locust" },
    { "value": "dove", "text": "Dove" },
    { "value": "crow", "text": "Crow" },
    { "value": "dog", "text": "Dog" },
    { "value": "worm", "text": "Worm" },
    { "value": "shrimp", "text": "Shrimp" },
    { "value": "mosquito", "text": "Mosquito" },
    { "value": "horse", "text": "Horse" },
    { "value": "cat", "text": "Cat" }
  ]
}
```

**Vue 标签**

```xml
<TiMultiDroplist
  :value="['otter', 'locust']"
  placeholder="Choose one Animal"
  :options="[
    { value: 'hippo', text: 'Hippo' },
    { value: 'cow', text: 'Cow' },
    { value: 'spider', text: 'Spider' },
    { value: 'frog', text: 'Frog' },
    { value: 'bugs', text: 'Bugs' },
    { value: 'otter', text: 'Otter' },
    { value: 'feather', text: 'Feather' },
    { value: 'fish', text: 'Fish' },
    { value: 'dragon', text: 'Dragon' },
    { value: 'locust', text: 'Locust' },
    { value: 'dove', text: 'Dove' },
    { value: 'crow', text: 'Crow' },
    { value: 'dog', text: 'Dog' },
    { value: 'worm', text: 'Worm' },
    { value: 'shrimp', text: 'Shrimp' },
    { value: 'mosquito', text: 'Mosquito' },
    { value: 'horse', text: 'Horse' },
    { value: 'cat', text: 'Cat' }
  ]"
/>
```

### 选项带图标（`with_icon`）

**JSON 配置**

```json
{
  "value": "otter",
  "placeholder": "Choose one Animal",
  "options": [
    { "value": "hippo", "text": "Hippo", "icon": "fas-hippo" },
    { "value": "cow", "text": "Cow", "icon": "fas-cow" },
    { "value": "spider", "text": "Spider", "icon": "fas-spider" },
    { "value": "frog", "text": "Frog", "icon": "fas-frog" },
    { "value": "bugs", "text": "Bugs", "icon": "fas-bugs" },
    { "value": "otter", "text": "Otter", "icon": "fas-otter" },
    { "value": "fish", "text": "Fish", "icon": "fas-fish" },
    { "value": "dragon", "text": "Dragon", "icon": "fas-dragon" },
    { "value": "locust", "text": "Locust", "icon": "fas-locust" },
    { "value": "dove", "text": "Dove", "icon": "fas-dove" },
    { "value": "crow", "text": "Crow", "icon": "fas-crow" },
    { "value": "dog", "text": "Dog", "icon": "fas-dog" },
    { "value": "worm", "text": "Worm", "icon": "fas-worm" },
    { "value": "shrimp", "text": "Shrimp", "icon": "fas-shrimp" },
    { "value": "mosquito", "text": "Mosquito", "icon": "fas-mosquito" },
    { "value": "horse", "text": "Horse", "icon": "fas-horse" },
    { "value": "cat", "text": "Cat", "icon": "fas-cat" }
  ]
}
```

**Vue 标签**

```xml
<TiMultiDroplist
  value="otter"
  placeholder="Choose one Animal"
  :options="[
    { value: 'hippo', text: 'Hippo', icon: 'fas-hippo' },
    { value: 'cow', text: 'Cow', icon: 'fas-cow' },
    { value: 'spider', text: 'Spider', icon: 'fas-spider' },
    { value: 'frog', text: 'Frog', icon: 'fas-frog' },
    { value: 'bugs', text: 'Bugs', icon: 'fas-bugs' },
    { value: 'otter', text: 'Otter', icon: 'fas-otter' },
    { value: 'fish', text: 'Fish', icon: 'fas-fish' },
    { value: 'dragon', text: 'Dragon', icon: 'fas-dragon' },
    { value: 'locust', text: 'Locust', icon: 'fas-locust' },
    { value: 'dove', text: 'Dove', icon: 'fas-dove' },
    { value: 'crow', text: 'Crow', icon: 'fas-crow' },
    { value: 'dog', text: 'Dog', icon: 'fas-dog' },
    { value: 'worm', text: 'Worm', icon: 'fas-worm' },
    { value: 'shrimp', text: 'Shrimp', icon: 'fas-shrimp' },
    { value: 'mosquito', text: 'Mosquito', icon: 'fas-mosquito' },
    { value: 'horse', text: 'Horse', icon: 'fas-horse' },
    { value: 'cat', text: 'Cat', icon: 'fas-cat' }
  ]"
/>
```

### 选项带备注（`with_tip`）

**JSON 配置**

```json
{
  "value": null,
  "placeholder": "Choose one Animal",
  "options": [
    { "value": "hippo", "text": "Hippo", "icon": "fas-hippo", "tip": "Hipo like water" },
    { "value": "cow", "text": "Cow", "icon": "fas-cow", "tip": "Cow is a domestic animal" },
    { "value": "spider", "text": "Spider", "icon": "fas-spider", "tip": "Spider has eight legs" },
    { "value": "frog", "text": "Frog", "icon": "fas-frog", "tip": "Frog can jump high" },
    { "value": "bugs", "text": "Bugs", "icon": "fas-bugs", "tip": "Bugs are small insects" },
    { "value": "otter", "text": "Otter", "icon": "fas-otter", "tip": "Otters live in water" },
    { "value": "feather", "text": "Feather", "icon": "fas-feather", "tip": "Feathers are soft" },
    { "value": "fish", "text": "Fish", "icon": "fas-fish", "tip": "Fish live in water" },
    { "value": "dragon", "text": "Dragon", "icon": "fas-dragon", "tip": "Dragons are mythical creatures" },
    { "value": "locust", "text": "Locust", "icon": "fas-locust", "tip": "Locusts can destroy crops" },
    { "value": "dove", "text": "Dove", "icon": "fas-dove", "tip": "Dove symbolizes peace" },
    { "value": "crow", "text": "Crow", "icon": "fas-crow", "tip": "Crow is a bird" },
    { "value": "dog", "text": "Dog", "icon": "fas-dog", "tip": "Dog is a loyal animal" },
    { "value": "worm", "text": "Worm", "icon": "fas-worm", "tip": "Worms live in soil" },
    { "value": "shrimp", "text": "Shrimp", "icon": "fas-shrimp", "tip": "Shrimps live in water" },
    { "value": "mosquito", "text": "Mosquito", "icon": "fas-mosquito", "tip": "Mosquitoes can bite" },
    { "value": "horse", "text": "Horse", "icon": "fas-horse", "tip": "Horses are fast runners" },
    { "value": "cat", "text": "Cat", "icon": "fas-cat", "tip": "Cats are independent animals" }
  ]
}
```

**Vue 标签**

```xml
<TiMultiDroplist
  :value="null"
  placeholder="Choose one Animal"
  :options="[
    { value: 'hippo', text: 'Hippo', icon: 'fas-hippo', tip: 'Hipo like water' },
    { value: 'cow', text: 'Cow', icon: 'fas-cow', tip: 'Cow is a domestic animal' },
    { value: 'spider', text: 'Spider', icon: 'fas-spider', tip: 'Spider has eight legs' },
    { value: 'frog', text: 'Frog', icon: 'fas-frog', tip: 'Frog can jump high' },
    { value: 'bugs', text: 'Bugs', icon: 'fas-bugs', tip: 'Bugs are small insects' },
    { value: 'otter', text: 'Otter', icon: 'fas-otter', tip: 'Otters live in water' },
    { value: 'feather', text: 'Feather', icon: 'fas-feather', tip: 'Feathers are soft' },
    { value: 'fish', text: 'Fish', icon: 'fas-fish', tip: 'Fish live in water' },
    { value: 'dragon', text: 'Dragon', icon: 'fas-dragon', tip: 'Dragons are mythical creatures' },
    { value: 'locust', text: 'Locust', icon: 'fas-locust', tip: 'Locusts can destroy crops' },
    { value: 'dove', text: 'Dove', icon: 'fas-dove', tip: 'Dove symbolizes peace' },
    { value: 'crow', text: 'Crow', icon: 'fas-crow', tip: 'Crow is a bird' },
    { value: 'dog', text: 'Dog', icon: 'fas-dog', tip: 'Dog is a loyal animal' },
    { value: 'worm', text: 'Worm', icon: 'fas-worm', tip: 'Worms live in soil' },
    { value: 'shrimp', text: 'Shrimp', icon: 'fas-shrimp', tip: 'Shrimps live in water' },
    { value: 'mosquito', text: 'Mosquito', icon: 'fas-mosquito', tip: 'Mosquitoes can bite' },
    { value: 'horse', text: 'Horse', icon: 'fas-horse', tip: 'Horses are fast runners' },
    { value: 'cat', text: 'Cat', icon: 'fas-cat', tip: 'Cats are independent animals' }
  ]"
/>
```

> 注册表 `exampleProps` 实际只启用 `simple`、`with_icon`、`with_tip` 三项。
> `ti-multi-droplist-index.ts` 的 `exampleProps` 数组末尾只有两行注释掉的引用
> `// example.multiWithIcon`、`// example.multiWithTip`；`example/index.ts` 与 `example/` 目录
> 都没有对应的 `multi-with-*` 导出或 `ex-multi-*.ts` 文件（目录里的
> `ex-multi-droplist-with-icon.ts` / `ex-multi-droplist-with-tip.ts` 分别是上面已启用的
> `with_icon` / `with_tip` 源文件）。无需按注释引用去寻找不存在的多选变体示例。

## 总结

`TiMultiDroplist` 适合「枚举多值 + 需要看清已选项」的录入：已选值以标签平铺、可删除、
可拖拽排序。只选一个值时用 `TiDroplist`；候选集很大、需要左右两栏穿梭式搬运时改用
`TiTransfer`；需要在输入过程中按文本模糊匹配并直接采纳输入串（而非必须命中选项）时，
选择 `TiInputCombo`。它的浮层交互是「勾选暂存、遮罩提交、取消回滚」：只有遮罩、清除和标签操作可能发 `change`，「取消」永不发 `change`。

## 延伸阅读

- **源码入口**
  - `src/lib/input/multi-droplist/ti-multi-droplist-index.ts` —— 注册表信息与示例配置。
  - `src/lib/input/multi-droplist/ti-multi-droplist-types.ts` —— `MultiDroplistProps`、
    `MultiDroplistEmitter`。
  - `src/lib/input/multi-droplist/TiMultiDroplist.vue` —— 视图、标签区与选项浮层接线。
  - `src/lib/input/multi-droplist/use-multi-droplist-api.ts` —— 选项加载、关键字过滤与
    变更确认。
  - `src/lib/input/multi-droplist/use-multi-droplist-actions.ts` —— 标签操作按钮。
- **相关文档**
  - 字典值到选项的翻译规则：[字典模型](../../10.concepts/06-dict-model.md)。
  - 选项过滤与固定项：[use-options-filter](../../40.features/options/use-options-filter.md)。
  - 字段级级联（动态选项 / 清空子字段）：[options-cascade](../../40.features/options/options-cascade.md)。
  - 共享 Props 与只读 / 占位字段：[共享 Props](../../10.concepts/02-common-props.md)。
  - 事件回写规则：[事件绑定](../../10.concepts/03-event-binding.md)。
  - 单值下拉框：[TiDroplist 下拉列表](./ti-droplist.md)。
