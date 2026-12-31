---
title: TiWeeks 周视图
keywords: [周视图, weeks, TiWeeks, 周日程, 周排程, weekBegin, allDayCom, 全天事项拖拽, showTimeSlots, 拼月历]
status: done
---

# TiWeeks 周视图

## 介绍

想把一周 7 天横向铺开，每列上面放全天待办事项、下面放当天的日内时间块轨道——这正是 `TiWeeks` 要解决的问题。**`TiWeeks` 是一个受控的周日程视图：上半区按日分组展示扁平 `items`，支持拖动调序、跨天移动与删除并发出事件；下半区在每一列内直接复用真实的 [TiTimeSlots 日时间槽](./ti-time-slots.md)。** 关闭下半区后，每列只剩「日期头 + 上半区」，可用多行拼成月历。

- 源码目录：`src/lib/shelf/weeks/`（race：`SHELF`，加载分组 `schedule`）。
- **受控数据边界（先读再用）**：`TiWeeks` 绝不直接改写 `props.items`、`props.value` 或 `props.dayTimeSlots`。上半区拖动时，组件在 Sortable `onEnd` 里先把被移动的真实 DOM 节点还原回原父原索引，再 emit `item-move`；删除按钮 emit `item-remove`；下半区每个 `TiTimeSlots` 的 `change` 转发为 `time-slots-change`。外层不回写对应数据时，下半区时间块松手后会回到原位置、被拖事项也会回到原列（demo Playground 已通过 `exampleModel` 自动回写）。
- 数据分工严格分离：上半区数据只来自 `items`（配 `getItemDate` / `getItemText`），下半区每天的时间块与配置只来自 `timeSlotsProps` 与 `dayTimeSlots[date]`，上半区 `items` 永远不会被当作 `TiTimeSlots` 的 `value` 传入。
- 覆盖上半区默认行列表时（`#all-day` 插槽或 `allDayCom`），对应列渲染调用方内容而不渲染默认列表与删除按钮，也不再为默认行挂载 Sortable 拖拽——自定义内容的拖动/删除由调用方组件自行处理。日期列头与下半区 `TiTimeSlots` 不受影响。

## 例子

### JSON 配置

```json
{
  "value": "2027-01-06",
  "weekBegin": 1,
  "today": "2027-01-08",
  "items": [
    { "id": "m1", "date": "2027-01-04", "text": "周计划对齐" },
    { "id": "m2", "date": "2027-01-06", "text": "版本评审" }
  ],
  "timeSlotsProps": { "startTime": "08:00", "endTime": "20:00", "step": 30 },
  "dayTimeSlots": {
    "2027-01-06": {
      "value": [{ "start": "09:00", "end": "10:30", "text": "晨间开发" }]
    }
  }
}
```

上面 JSON 是动态渲染 / schema 场景使用的 `comConf`（纯 Props 对象）。给定高度建议放在有明确高度的父容器里（demo 中 `liveStyle` 已给 `100% × 100%`）。

### Vue 标签调用

```xml
<TiWeeks
  value="2027-01-06"
  :week-begin="1"
  today="2027-01-08"
  :items="[
    { id: 'm1', date: '2027-01-04', text: '周计划对齐' },
    { id: 'm2', date: '2027-01-06', text: '版本评审' }
  ]"
  :time-slots-props="{ startTime: '08:00', endTime: '20:00', step: 30 }"
  :day-time-slots="{ '2027-01-06': { value: [{ start: '09:00', end: '10:30', text: '晨间开发' }] } }" />
```

两组写法中的 Props 名称与取值一一对应；`@change`、`@item-move` 等事件监听是外层宿主绑定，不属于 `comConf`（事件回写规则见[事件绑定](../../10.concepts/03-event-binding.md)）。最小可用的事件回写形态是：

```xml
<TiWeeks
  :value="selectedDate"
  :items="allDayItems"
  :day-time-slots="daySlotsMap"
  @change="selectedDate = $event"
  @time-slots-change="onTimeSlotsChange" />
```

## 控件参数

本组件继承 `CommonProps`（`className` 与 `style` 真实合并到根元素 `.ti-weeks`；原生 `class` 也会正常合并），机械共享 Props 详见 [共享 Props](../../10.concepts/02-common-props.md)。

### 数据

- **`value`（`any`）**：当前选中/基准日期，支持 `Date`、字符串（`"yyyy-MM-dd"` / ISO 日期时间）或毫秒时间戳。决定当前展示哪一周并高亮选中日；未传或无法解析时回退 `today` 或系统今天。
- **`valueType`（`"auto" | "date" | "str" | "ms"`，默认 `"auto"`）**：`change` 输出值的类型。`"date"` 输出本地零点 `Date`，`"ms"` 输出对应毫秒时间戳，`"str"` 按 `valueFormat` 输出字符串；`"auto"` 按 `props.value` 类型推断（`Date` → `date`、数字 → `ms`、其余含空值回退 `"str"`）。
- **`valueFormat`（`string`，默认 `"yyyy-MM-dd"`）**：`valueType` 为 `"str"` 时的格式化模板（复用 `core/datetime` 的 `DateTime.format`，如 `"yyyy/MM/dd"`）。
- **`today`（`any`）**：指定今日日期，用于「今天」高亮与「今天」导航按钮的目标日期；未传时用系统当前日期。传固定值便于测试与截图复现。
- **`items`（`Vars[]`，默认 `() => []`）**：上半区扁平全天事项数组。组件按每项归属日期分到 7 天列，不在当前 7 天内或日期非法的事项不显示在本周列中（原数组不动，也不从数组删除）。
- **`timeSlotsProps`（`Partial<TiTimeSlotsProps>`，默认 `() => ({})`）**：传给 7 个下半区 `TiTimeSlots` 的共享配置（如 `step`、`overlap`、`startTime`、`endTime`、`minDuration` 等）。合并优先级为 **`{ value: [] }` 基础值 < `timeSlotsProps` < `dayTimeSlots[date]`**，最终 `readonly` 还会被外层 `readonly` 强制置为 `true`。
- **`dayTimeSlots`（`Record<string, Partial<TiTimeSlotsProps>>`，默认 `() => ({})`）**：按天独立供给的 `TiTimeSlots` props，key 必须是 `"yyyy-MM-dd"`（如 `"2027-01-05"`），通常用来放当天的 `value: TiTimeSlotBlock[]`，也可覆盖当日的 `step` 等配置。若单日配置未提供 `value` 键，则继承 `timeSlotsProps.value`（其也缺省时回退 `[]`）；合并后 `value` 非数组时一律回退为 `[]`。

### 行为

- **`weekBegin`（`0 | 1 | 2 | 3 | 4 | 5 | 6`，默认 `0`）**：一周开始的日子，`0` 周日、`1` 周一 … `6` 周六，支持任意一天作为一周开始。非整数或越界值回退 `0`。周日期加减基于 UTC 正午做整日偏移，不受夏令时与本地时区跨日影响。
- **`showHead`（`boolean`，默认 `true`）**：是否显示顶部周导航栏。默认顶栏含上一周、今天、下一周按钮（图标/文案走组件 i18n）与当前周范围文案（`yyyy-MM-dd ~ yyyy-MM-dd`）。点上一周/下一周将当前基准日期 `-7` / `+7` 天、切到目标周并 emit `change`；点今天切到 `today` 所在周（若与当前基准日不同）并 emit `change`。
- **`draggable`（`boolean`，默认 `true`）**：上半区默认行是否允许拖动（同天调序与跨天移动）。`readonly=true` 时强制禁止拖动。
- **`deletable`（`boolean`，默认 `true`）**：默认行是否显示删除按钮。`readonly=true` 时不显示。
- **`readonly`（`boolean`，默认 `false`）**：只读模式。禁止上半区 Sortable 拖动（`disabled` 实时联动）并隐藏删除按钮，同时强制下半区每个 `TiTimeSlots` 的 `readonly` 为 `true`（优先级高于 `timeSlotsProps` 与 `dayTimeSlots[date]` 中的 `readonly: false`）。
- **`showTimeSlots`（`boolean`，默认 `true`）**：是否渲染下半区 `TiTimeSlots`。为 `false` 时不渲染任何 `.ti-time-slots` / `.part-day-slots`，上半区独占列头以下整列高度。

### 外观

- **`width`（`string`，默认 `"100%"`）**：根容器宽度，写入根元素内联 `style.width`。
- **`height`（`string`，默认 `"100%"`）**：根容器高度，写入根元素内联 `style.height`。
- **`i18nPrefix`（`"dt-w" | "dt-week"`，默认 `"dt-w"`）**：日期列头星期文案的 i18n 前缀。`"dt-w"` 显示短名（如「日」/「Sun」），`"dt-week"` 显示全名（如「星期日」/「Sunday」）。
- 布局与窄列行为：根 `.ti-weeks` 纵向 flex，列区 `.part-body` 用 `repeat(7, minmax(0, 1fr))` 七等分铺满宽度。列内上半区 `.part-all-day`（`flex: 1 1 0`）与下半区 `.part-day-slots`（`flex: 1.6 1 0`）分配列头以下的剩余高度（下半区 `TiTimeSlots` 左侧刻度栏在 `TiWeeks` 内收窄为 38px 以留出块文本宽度）；`showTimeSlots=false` 时上半区独占全部剩余高度。事项文本单行省略号；上半区内容超高时局部纵向滚动；下半区 `TiTimeSlots` 在容器高度内按百分比伸缩铺满轨道，不撑破外层容器。所有颜色使用 `--ti-color-*` 主题变量，未使用 `color-mix`。
- 状态类：根 `.ti-weeks`；列 `.part-day`（含 `is-today` / `is-selected` / `is-weekend` 与 `data-date`、`data-day-index`）；日期头 `.part-day-head`；默认列表 `.part-all-day-list`；默认行 `.part-all-day-item`；删除按钮 `.part-item-remove`。

### 回调

- **`getItemDate`（`(item: Vars) => string`，可选）**：提取事项归属日期。未传时默认取 `item.date` 并规范化为 `"yyyy-MM-dd"`（兼容 `Date`、时间戳与 `"yyyy-M-d"` 等可解析日期）。返回值若不在当前 7 天内则不显示。
- **`getItemText`（`(item: Vars) => string`，可选）**：默认行的展示文本。未传时依次取 `item.text ?? item.title` 转字符串（均缺省为空串）。若 `item.icon` 为非空字符串（如图标 class `fas-users`），行内还会渲染对应小图标 `<i>`。
- **`allDayCom`（`ComRef | ((ctx: TiWeeksDayContext) => ComRef)`，可选）**：schema / JSON 场景自定义上半区渲染器，优先级低于 `#all-day` 插槽、高于默认行列表。
  - 解析时机：函数形式的 `allDayCom` 每天先以 `TiWeeksDayContext` 调用得到 `{ comType, comConf }`；对象形式直接使用。
  - `comConf` 合并规则：`comConf` 为函数时以 `ctx` 调用求值；为对象时经 `Util.explainObj(ctx, comConf)` 解释（因此对象里的 `"value": "=items.length"`、`"tag": "=date"` 这类取值表达式会按当天上下文求值）；最终合并为 `{ ...ctx, ...解析后的 comConf }` 作为 props 传给自定义组件。默认上下文 `date` / `items` / `dayIndex` / `isToday` / `isSelected` 始终作为基础键存在，调用方同名键可显式覆盖。
  - 组件解析规则：`comType` 先用 `tiGetComponent(comType, "")` 查包内组件注册表，命中则渲染其真实 SFC；未命中则把 `comType` 字符串交给 Vue `<component :is>` 解析（因此也可传应用内全局注册的组件名）。`comType` 必须是真实已注册或应用内可用的组件，包内示例用的是 `TiLabel`。
  - 上半区自定义子项默认样式：`.part-all-day` 直接子元素应用 `flex: 0 0 auto`（顶对齐按自然高度堆叠，避免 `TiLabel` 等自带 `flex: 1` 的子组件被拉满整列高度）；若自定义组件希望占满上半区，可在其根节点内联 `style` 中显式写 `flex: 1`。

### 嵌套

- **`<head>`**：覆盖默认顶部导航栏（覆盖后默认按钮不渲染，切周需自行调用作用域函数）。作用域参数：`{ rangeText: string, prevWeek: () => void, nextWeek: () => void, goToday: () => void }`。上半区、日期列头与下半区仍在插槽外部照常渲染。
- **`<all-day>`**：覆盖上半区默认行列表（优先级高于 `allDayCom`）。作用域参数为 `TiWeeksDayContext`：
  - `date: string`：当天日期键 `"yyyy-MM-dd"`。
  - `items: Vars[]`：当天过滤后的事项数组（顺序与 `props.items` 中相对顺序一致）。
  - `dayIndex: number`：列索引 `0..6`（按 `weekBegin` 排好的列顺序）。
  - `isToday: boolean`：是否今日。
  - `isSelected: boolean`：是否当前选中/基准日期。
  - 注意：使用该插槽后，默认 `.part-all-day-list` 与删除按钮不再渲染，这些自定义列也不会挂载 Sortable。

### 事件

- **`change`**：载荷为 `string | Date | number`（由 `valueType` / `valueFormat` 决定，`date`/`ms` 为本地零点 `Date`/时间戳）。触发时机：点击与当前基准日不同的日期列头、上一周/下一周切换、点击「今天」切到不同日期。**同值去重**：目标日期键与当前基准日期键（内部视图基准或规范化后的 `props.value` 日期键，未传 `value` 时为今日）相同时不发出。组件内部 `_view_date_key` 使界面在外层未立即回写 `props.value` 时也先响应切周与选中高亮；外部 `props.value` 一旦变化，内部覆盖会被清回并跟随外部值。
- **`item-move`**：载荷 `TiWeeksItemMovePayload`，即 `{ item: Vars, fromDate: string, toDate: string, fromIndex: number, toIndex: number }`。Sortable `onEnd` 时先还原 DOM 再计算载荷；`fromDate === toDate && fromIndex === toIndex`（同位置未变）或索引越界时不 emit。`item` 保留原 `props.items` 元素引用，`fromIndex` / `toIndex` 是对应日期当天过滤后数组内的索引；跨天更新归属日期（把该项副本 `date` 改为 `toDate`）由外层在回写 `items` 时完成。
- **`item-remove`**：载荷 `TiWeeksItemRemovePayload`，即 `{ item: Vars, date: string, index: number }`。点击默认行内删除按钮触发（按钮带 i18n `aria-label` / `title`，点击事件已阻止冒泡与拖拽启动），不直接修改 `props.items`。`readonly` 或 `deletable=false` 时按钮不渲染，即使外部调用内部处理也不会发出。
- **`time-slots-change`**：载荷 `TiWeeksTimeSlotsChangePayload`，即 `{ date: string, value?: TiTimeSlotBlock[] }`（`value` 类型即 `TiTimeSlotsProps["value"]`）。由某一列下半区 `TiTimeSlots` 发出的 `change` 原样向上转发并附上该列日期；`TiWeeks` 不修改 `dayTimeSlots`。外层需把 `value` 写回 `dayTimeSlots[date].value`（保留该日其他 props），下半区块才会保持在新时间。

> 组件内置 `i18n`：`en_us` / `en_uk` 为英文（`Weeks`、`Previous week`、`Next week`、`Today`、`Remove`），`zh_cn` / `zh_hk` 为中文（`周视图`、`上一周`、`下一周`、`今天`、`删除`）；键名均以 `ti-weeks-` 前缀注入全局字典。

## 更多例子

以下源例的 `comConf` 内联在 `src/lib/shelf/weeks/ti-weeks-meta.ts` 的 `exampleProps` 中。demo Playground 的 `exampleModel` 已为这些示例配置好回写（`item-move`/`item-remove` 回写按默认 `item.date` 字段分组定位；业务若自定义日期字段，请在业务侧监听事件自行回写）：

- `change: "value"`；
- `item-move` / `item-remove` 的纯函数目标：按 `fromDate`/`fromIndex` 定位当天第几项，跨天时把移动项副本 `date` 改为 `toDate` 后重排扁平 `items`；
- `time-slots-change` 的纯函数目标：把 `payload.value` 写入 `next.dayTimeSlots[payload.date].value` 并保留该日其余 props。

### 周日程完整视图（`simple`）

`defaultProps` 默认示例：周日开头（`weekBegin: 0`），上半区多天全天事项（其中一天两项便于测试调序），下半区共享 `step: 30`、`overlap: true` 并在多天配置了相邻/重叠时间块。

**JSON 配置**

```json
{
  "value": "2027-01-06",
  "weekBegin": 0,
  "items": [
    { "id": "w-a1", "date": "2027-01-03", "text": "周计划制定", "icon": "fas-clipboard-list" },
    { "id": "w-a2", "date": "2027-01-04", "text": "客户方案评审", "icon": "fas-users" },
    { "id": "w-a3", "date": "2027-01-04", "text": "设计稿走查", "icon": "fas-pen-ruler" },
    { "id": "w-a4", "date": "2027-01-05", "text": "版本发布准备", "icon": "fas-rocket" }
  ],
  "timeSlotsProps": {
    "startTime": "08:00",
    "endTime": "20:00",
    "step": 30,
    "overlap": true,
    "indentStep": 14
  },
  "dayTimeSlots": {
    "2027-01-04": {
      "value": [
        { "id": "t1", "start": "09:00", "end": "10:30", "text": "晨会同步" },
        { "id": "t2", "start": "10:00", "end": "11:30", "text": "方案讨论" }
      ]
    },
    "2027-01-05": {
      "value": [{ "id": "t4", "start": "09:30", "end": "11:00", "text": "需求评审" }]
    }
  }
}
```

**Vue 标签**

```xml
<TiWeeks
  value="2027-01-06"
  :week-begin="0"
  :items="[
    { id: 'w-a1', date: '2027-01-03', text: '周计划制定', icon: 'fas-clipboard-list' },
    { id: 'w-a2', date: '2027-01-04', text: '客户方案评审', icon: 'fas-users' },
    { id: 'w-a3', date: '2027-01-04', text: '设计稿走查', icon: 'fas-pen-ruler' },
    { id: 'w-a4', date: '2027-01-05', text: '版本发布准备', icon: 'fas-rocket' }
  ]"
  :time-slots-props="{ startTime: '08:00', endTime: '20:00', step: 30, overlap: true, indentStep: 14 }"
  :day-time-slots="{
    '2027-01-04': { value: [
      { id: 't1', start: '09:00', end: '10:30', text: '晨会同步' },
      { id: 't2', start: '10:00', end: '11:30', text: '方案讨论' }
    ] },
    '2027-01-05': { value: [{ id: 't4', start: '09:30', end: '11:00', text: '需求评审' }] }
  }" />
```

> `src/lib/shelf/weeks/ti-weeks-meta.ts`（exampleProps key：`simple`，内联于 `ti-weeks-meta.ts`；文档保留源例 4 项全天事项与 2 天部分时间块作精简示意，其余结构一致）

### 周一开始·关闭时间槽（`compact`）

`weekBegin: 1` 从周一开始，`showTimeSlots: false` 隐藏下半区，只保留日期头 + 全天事项，适合紧凑周视图或作为月历的一行。源例为周一到周日各配了事项。

**JSON 配置**

```json
{
  "value": "2027-01-06",
  "weekBegin": 1,
  "showTimeSlots": false,
  "items": [
    { "id": "c-a1", "date": "2027-01-04", "text": "周一晨会与排期" },
    { "id": "c-a3", "date": "2027-01-05", "text": "版本发布准备" }
  ]
}
```

**Vue 标签**

```xml
<TiWeeks
  value="2027-01-06"
  :week-begin="1"
  :show-time-slots="false"
  :items="[
    { id: 'c-a1', date: '2027-01-04', text: '周一晨会与排期' },
    { id: 'c-a3', date: '2027-01-05', text: '版本发布准备' }
  ]" />
```

> `src/lib/shelf/weeks/ti-weeks-meta.ts`（exampleProps key：`compact`，内联于 `ti-weeks-meta.ts`；文档保留前 2 项事项作精简示意）

### `allDayCom` 自定义上半区（`custom-all-day`）

源例使用 `allDayCom` 返回 `comType: "TiLabel"`，并按天函数 `comConf` 生成「N 项：第一条摘要 …」文案。下面文档示例给出纯对象形式（JSON 与 Vue 等价），用 `"=items.length"` 表达式把当天事项数传给 `TiLabel` 的 `value`：

**JSON 配置**

```json
{
  "value": "2027-01-06",
  "weekBegin": 0,
  "timeSlotsProps": { "startTime": "08:00", "endTime": "20:00", "step": 30 },
  "items": [
    { "id": "w-a2", "date": "2027-01-04", "text": "客户方案评审" },
    { "id": "w-a3", "date": "2027-01-04", "text": "设计稿走查" }
  ],
  "allDayCom": {
    "comType": "TiLabel",
    "comConf": { "value": "=items.length" }
  }
}
```

**Vue 标签**

```xml
<TiWeeks
  value="2027-01-06"
  :week-begin="0"
  :time-slots-props="{ startTime: '08:00', endTime: '20:00', step: 30 }"
  :items="[
    { id: 'w-a2', date: '2027-01-04', text: '客户方案评审' },
    { id: 'w-a3', date: '2027-01-04', text: '设计稿走查' }
  ]"
  :all-day-com="{ comType: 'TiLabel', comConf: { value: '=items.length' } }" />
```

> `src/lib/shelf/weeks/ti-weeks-meta.ts`（exampleProps key：`custom-all-day`，内联于 `ti-weeks-meta.ts`；源例用 `comConf` 函数展示「N 项：摘要」文本并配 `boxColorMode: "no-bg"` 与左对齐样式，此处改为纯 JSON 可表达的 `value: "=items.length"` 形式）

如果业务有自己的卡片组件（接收 `date`、`items` 等 props），可在 Vue 中用 `#all-day` 插槽获得完全自由的模板与事件处理（`#all-day` 优先级最高）：

```xml
<TiWeeks :value="selected" :items="weekItems" :week-begin="1" @change="selected = $event">
  <template #all-day="{ date, items, isToday }">
    <ul class="my-all-day-cards" :class="{ 'is-today': isToday }" :data-date="date">
      <li v-for="(it, i) in items" :key="it.id ?? i">{{ it.text }}</li>
    </ul>
  </template>
</TiWeeks>
```

### 用 `showTimeSlots=false` 多行拼月历

用多行 `TiWeeks` 拼月历时有一个关键点：**每一行要绑定属于自己的「行锚点」`value`（该行周内任意一天），不要让所有行共享同一个 `value` 字符串**——否则 5～6 行都会按同一个日期算出同一周，叠成重复的一行。

`TiWeeks` 是受控组件，只发出 `change` 事件（不发 `update:value`），因此用 `:value` 配合 `@change` 回写，而不是 `v-model:value`。正确做法（下面完整可运行）：按月把 7 天一组拆成 4～6 个行锚点 `weekValues`，每行 `:value="weekValues[r]"`。点某行某一天时，`@change` 把该行锚点 `weekValues[r]` 改成同一周内的被点日期（该行 7 天列不变、选中高亮移到被点日），同时同步全局 `selectedDate`；外层用自己的月份切换条重算 `weekValues`，因此各行统一关掉内置周导航 `:show-head="false"`。

**Vue 模板**

```xml
<template>
  <div class="month-grid-demo">
    <div class="month-bar">
      <button type="button" @click="shiftMonth(-1)">上个月</button>
      <strong>{{ monthLabel }}</strong>
      <button type="button" @click="shiftMonth(1)">下个月</button>
      <span>已选：{{ selectedDate || '未选择' }}</span>
    </div>
    <div class="month-weeks" style="height: 560px; display: flex; flex-direction: column">
      <TiWeeks
        v-for="(anchor, r) in weekValues"
        :key="monthStr + '-' + r"
        :value="weekValues[r]"
        :week-begin="1"
        :today="todayStr"
        :show-head="false"
        :show-time-slots="false"
        :items="monthItems"
        style="flex: 1 1 0"
        @change="onRowChange(r, $event)" />
    </div>
  </div>
</template>
```

**脚本逻辑**

```ts
import { computed, ref } from "vue";

const todayStr = "2027-01-08";
const cursor = ref("2027-01-15"); // 当前月份内任意一天
const selectedDate = ref<string | null>("2027-01-08");
const weekBegin = 1; // 与各行 :week-begin 保持一致

const monthStr = computed(() => cursor.value.slice(0, 7)); // "2027-01"
const monthLabel = computed(() => monthStr.value);

// 把整月覆盖到的每一周起始日（周一）算出来作为各行的行锚点 value
const weekValues = ref<string[]>(buildMonthWeekStarts("2027-01", 1));

// 示意业务事项：跨整月传入，TiWeeks 每行只显示落在本行 7 天内的事项
const monthItems = [
  { id: "a1", date: "2027-01-04", text: "月初排期" },
  { id: "a2", date: "2027-01-15", text: "月中里程碑" },
  { id: "a3", date: "2027-01-29", text: "月末复盘" },
];

function ymdOf(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function buildMonthWeekStarts(ym: string, wb: number): string[] {
  const [y, m] = ym.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1, 12));
  const lastDay = new Date(Date.UTC(y, m, 0, 12)).getUTCDate();
  const firstDow = first.getUTCDay();
  const offset = (firstDow - wb + 7) % 7;
  const starts: string[] = [];
  for (let dayOffset = -offset; dayOffset <= lastDay - 1; dayOffset += 7) {
    const dt = new Date(Date.UTC(y, m - 1, 1 + dayOffset, 12));
    starts.push(dt.toISOString().slice(0, 10));
  }
  return starts;
}

function rebuildWeeks() {
  weekValues.value = buildMonthWeekStarts(monthStr.value, weekBegin);
}

function shiftMonth(delta: number) {
  const [y, m] = monthStr.value.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1, 12);
  cursor.value = ymdOf(d);
  rebuildWeeks();
}

function onRowChange(rowIndex: number, val: string | Date | number) {
  // 行内点击只会把该行锚点移到本行周内的一天；受控回写该行锚点并同步全局选中日期
  const day = typeof val === "string" ? val.slice(0, 10) : ymdOf(val instanceof Date ? val : new Date(val));
  weekValues.value[rowIndex] = day;
  selectedDate.value = day;
}
```

在 schema / JSON 配置场景下，每一行对应一个 `TiWeeks` 的 `comConf`（由外层布局容器如 `TiLayoutGrid` 或循环渲染按行展开，`value` 放该行自己的周起始日）：

```json
{
  "value": "2027-01-04",
  "weekBegin": 1,
  "showHead": false,
  "showTimeSlots": false,
  "today": "2027-01-08",
  "items": [
    { "id": "a1", "date": "2027-01-04", "text": "月初排期" },
    { "id": "a2", "date": "2027-01-15", "text": "月中里程碑" }
  ]
}
```

> 说明：上面 `buildMonthWeekStarts` 是业务侧的月份切周辅助函数，只服务于多行拼装示例；`TiWeeks` 自身只负责按给定基准日期渲染它所在的一周。`weekValues` 在 `rebuildWeeks()` 后替换为新数组时，Vue 会按 `:key` 更新各行的 `value`，`TiWeeks` 内部 `watch(props.value)` 会同步到新基准日所在周。

## 总结

`TiWeeks` 适合「一周七列、上半区全天事项 + 下半区日时间轨道」的排程场景，也能通过 `showTimeSlots=false` 退化成纯全天事项的紧凑周行来拼月历。选型边界：单月选一天用 [TiCalendar](./ti-calendar.md)；单独编辑一天内的时间块轨道用 [TiTimeSlots](./ti-time-slots.md)；需要跨天连续时间块、自动重复规则展开或内置新增事项弹窗时，`TiWeeks` 不提供，需业务在外层处理 `items` 与事件回写。使用自定义 `#all-day` / `allDayCom` 覆盖上半区时，默认拖拽与删除不再自动生效。

## 延伸阅读

- **源码入口**
  - `src/lib/shelf/weeks/ti-weeks-index.ts` —— 注册表信息、安装器与类型统一导出（`TiWeeksInfo`）。
  - `src/lib/shelf/weeks/ti-weeks-meta.ts` —— 纯元数据、`en_us`/`zh_cn` 语言包、`exampleProps` 与 `exampleModel`。
  - `src/lib/shelf/weeks/ti-weeks-types.ts` —— `TiWeeksProps`、`TiWeeksEmitter`、`TiWeeksApi`、`TiWeeksDayContext` 与各事件载荷类型。
  - `src/lib/shelf/weeks/TiWeeks.vue` —— 顶栏插槽、7 列网格、上半区覆盖优先级、下半区 `TiTimeSlots` 接线与 Sortable 生命周期接线。
  - `src/lib/shelf/weeks/use-ti-weeks-api.ts` —— 周视图计算、基准日与 `valueType` 转换、事件去重与 props 合并。
  - `src/lib/shelf/weeks/support/index.ts` —— support 成员统一导出。
  - `src/lib/shelf/weeks/support/weeks-date.ts` —— 日期解析、`weekBegin` 0–6 周日期键计算与输出格式化纯函数。
  - `src/lib/shelf/weeks/support/weeks-items.ts` —— 事项分组、文本提取与 Sortable DOM 还原 / `onEnd` 纯处理。
  - `src/lib/shelf/weeks/support/weeks-model.ts` —— `exampleModel` 三个回写纯函数。
  - `src/lib/shelf/weeks/support/use-weeks-sortable.ts` —— 实例级唯一 group 的 Sortable 创建、同步与 `destroy()` 清理。
  - `src/lib/shelf/weeks/ti-weeks.scss` —— 七等分网格与上下半区布局样式（`--ti-color-*` 主题变量）。
- **相关文档**
  - 日内时间块轨道子控件：[TiTimeSlots 日时间槽](./ti-time-slots.md)。
  - 月视图日期选择（`weekBegin` 与 `valueType` 语义参照）：[TiCalendar 日历](./ti-calendar.md)。
  - 动态组件与事件绑定机制：[组件模型](../../10.concepts/01-component-model.md)、[事件绑定](../../10.concepts/03-event-binding.md)。
