---
title: TiTimeSlots 日时间槽
keywords: [日时间槽, time slots, TiTimeSlots, 时间段拖拽, 排班时段, 预约时段, 时间块重叠, step, overlap, SHELF]
status: done
---

# TiTimeSlots 日时间槽

## 介绍

想在一个班次或营业时段里直接拖动排班块、预约占用段：拖动中间调整时段位置、拖上边带着后面紧贴的块一起顺延、拖下边改变时长并顺手推动相邻块的交界——这正是 `TiTimeSlots` 要解决的问题。**它是一条纵向（上早下晚）连续时间轨道上的时间块编辑器，不是静态按钮格子列表，也不做跨天时间块。**

- 控件按指定分钟步长 `step` 吸附所有拖动位移；`overlap=false`（默认）时拖拽被钳制在不与其他块重叠的范围内（允许首尾相接贴住），`overlap=true` 时允许重叠并用不同的左侧缩进像素区分重叠层。
- 它是受控组件：`value` 是唯一数据源，控件绝不直接改写 `props.value` 或其元素。拖拽过程只用本地预览数组实时渲染，**松手确认时才 emit 一次 `change`**，且仅在块起止时间相对 `value` 真正变化时发出；按 `Esc` 或收到 `pointercancel` 会取消本次预览并恢复原显示。需要界面跟随修改，请监听 `change` 并回写 `value`（在 Playground 中 `exampleModel: { change: "value" }` 已自动回写）。
- `readonly=true` 时整轨不响应拖拽；单块设置 `disabled: true` 时该块不可拖、也不进入相邻块的连续吸附链（但仍作为静止块参与 `overlap=false` 的碰撞阻挡与轨道碰撞判断）。
- 它是 `TiWeeks` 周视图下半区每天列内复用的候选子控件，自身不依赖 `TiWeeks`。

源码目录：`src/lib/shelf/time-slots/`（race：`SHELF`，加载分组 `schedule`）。

## 例子

### JSON 配置

```json
{
  "step": 30,
  "startTime": "08:00",
  "endTime": "20:00",
  "value": [
    { "id": "a", "start": "09:00", "end": "10:00", "text": "早班准备" },
    { "id": "b", "start": "10:00", "end": "11:00", "text": "现场巡检" }
  ]
}
```

上面 JSON 是动态渲染 / schema 场景使用的 `comConf`（纯 Props 对象）。不加 `value` 也能安全渲染一条空轨道；但外部若不回写 `value`，松手后视图会恢复显示原受控值。

### Vue 标签调用

```xml
<TiTimeSlots
  :step="30"
  start-time="08:00"
  end-time="20:00"
  :value="[
    { id: 'a', start: '09:00', end: '10:00', text: '早班准备' },
    { id: 'b', start: '10:00', end: '11:00', text: '现场巡检' }
  ]" />
```

两组写法中的 Props 名称与取值一一对应；Vue 标签上的 `@change` 事件监听是外层宿主绑定，不属于 `comConf` Props（事件回写规则见[事件绑定](../../10.concepts/03-event-binding.md)）。例如 `<TiTimeSlots v-model:value="blocks" />` 之外也可显式写 `:value="blocks" @change="blocks = $event"`。

## 控件参数

本组件仅继承 `CommonProps`（`className` / `style` 均真实合并到根元素 `.ti-time-slots`），机械共享 Props 详见 [共享 Props](../../10.concepts/02-common-props.md)。没有内建按钮、弹窗编辑表单或数据修改回调函数。

### 数据

- **`value`（`TiTimeSlotBlock[]`，默认 `() => []`）**：时间块数组，受控数据源。`TiTimeSlotBlock` 结构为：
  - `id?: string | number`：可选业务标识；缺省时内部用数组索引辅助标识，不改动原对象。
  - `start: string`：开始时间 `"HH:mm"`（兼容 `"H:mm"`），按距 `00:00` 的分钟整数计算。
  - `end: string`：结束时间 `"HH:mm"`，必须晚于 `start`，允许 `"24:00"`（1440 分钟）。时间格式非法或 `end <= start` 的块不渲染为可视块，并在拖拽输出排序时排在有效块之后。
  - `text?: string`：块主体显示的主标题；缺省时主体只显示起止时间文本。
  - `disabled?: boolean`：为 `true` 时该块不可拖拽、不进吸附链；显示 `.is-disabled` 状态样式。
  - `raw?: Vars`：业务自定义数据容器。
  - 业务额外字段：拖拽更新时使用 `{ ...oldBlock, start, end }` 克隆，原块上的额外字段与 `id` / `raw` 都会保留；`change` 输出前按 `start` 升序稳定排序。

### 行为

- **`step`（`number`，默认 `30`）**：拖动位移吸附步长（分钟）与网格刻度间隔，单位为分钟。非有限正数（`0`、负数、`NaN`、`Infinity`）回退 `30`；正的小数步长取整并至少为 `1`。
- **`minDuration`（`number`，默认取有效 `step`）**：时间块最小长度（分钟）。非有限正数回退有效 `step`。
- **`overlap`（`boolean`，默认 `false`）**：是否允许块重叠。`false` 时三种拖拽都把位移或新交界钳制到不与轨道内其他静止块/链外块重叠的范围（半开区间 `[start, end)`，首尾相接允许）；`true` 时只钳制轨道上下界，重叠块按左缩进展示。若外部初始数据本身已重叠导致某方向合法区间上下限倒置，纯计算安全回退原位置不报错，也不制造新的重叠。
- **`readonly`（`boolean`，默认 `false`）**：为 `true` 时整个轨道所有拖拽部位都不响应指针拖拽；根元素带 `.is-readonly` 状态类。
- **`startTime`（`string`，默认 `"00:00"`）**：轨道时间下界。限制在 `00:00`–`24:00` 内的合法 `"HH:mm"`，非法值回退 `"00:00"`；若最终 `endTime` 不大于 `startTime`，整个轨道范围安全回退 `"00:00"`–`"24:00"`。
- **`endTime`（`string`，默认 `"24:00"`）**：轨道时间上界，允许 `"24:00"`。非法值回退 `"24:00"`；若最终不大于 `startTime`，整个轨道范围回退 `"00:00"`–`"24:00"`。

### 外观

- **`width`（`string`，默认 `"100%"`）**：根容器 CSS 宽度。
- **`height`（`string`，默认 `"100%"`）**：根容器 CSS 高度。块位置用相对轨道高度的百分比 `top` / `height` 定位，容器高度变化时块自动按比例缩放。
- **`showLabels`（`boolean`，默认 `true`）**：是否渲染左侧刻度栏 `.part-ruler` 与时间标签。为 `false` 时左栏不渲染，轨道占满宽度；步长网格线不受影响。
- **`indentStep`（`number`，默认 `14`）**：重叠时每层重叠增加的左侧缩进像素数，非正数或非有限数回退 `14`。实际左缩进为 `min(level * indentStep, maxLeftIndentPx)`，其中 `maxLeftIndentPx` 为 `min(轨道宽度 * 30%, 48px)`（轨道宽度未测量到时按 `48px` 上限）。
- **`className` / `style`**：合并到根元素 `.ti-time-slots`；内部区块使用 `.part-ruler`、`.part-track`、`.part-block`、`.part-drag-top`、`.part-block-body`、`.part-drag-bottom` 等 `part-*` 类名与 `is-*` / `has-*` 状态类。样式变量使用 `--ti-color-*`、`--ti-measure-*`、`--ti-fontsz-*`。

### 回调

本组件无此组参数。

### 嵌套

本组件未提供插槽，内容由 `value` 数据属性决定。

### 事件

- **`change`**：载荷为 `TiTimeSlotBlock[]`——松手确认时生成的全新块数组（每个元素都是 `{ ...oldBlock, ... }` 克隆，不引用原数组元素），已按 `start` 分钟升序稳定排序（同 `start` 平局保持原输入相对顺序，不再按 `end`/`id` 二次重排）。仅在按规范化起止分钟与 `id` 做多重集比较后与当前 `props.value` 真正不同时发出一次；同 `start` 平局顺序互换或 `"9:00"`/`"09:00"` 书写差异不视为值变化。矮块（高度不超过约 `44px`）只显示主标题一行、自动隐藏起止时间副行（无标题块仍显示时间），上下把手为绝对定位热区不占文字高度。按 `Esc` 或 `pointercancel` 取消拖拽不发出。

## 拖拽手势契约

内部把时间统一换算为距 `00:00` 的分钟整数；所有拖拽都采用 Pointer Events（`pointerdown` → `setPointerCapture`（不支持时由 window 监听兜底）→ `pointermove` → `pointerup` / `pointercancel`），并在拖拽开始记录原始块快照，拖拽中每次按**位移增量**取整：

`deltaMin = Math.round(rawDeltaMin / step) * step`（`rawDeltaMin` 由指针像素位移除以当前 `.part-track` 实测高度再乘轨道总分钟数得到）。

设有效轨道下界 `T0 = startTime`、上界 `T1 = endTime`（分钟数）。

### 拖中间 `.part-block-body`：只移动当前块

- `start` 与 `end` 同加 `deltaMin`（时长不变），**只移动这一块，不带动相邻块**。
- `overlap=false`：把 `deltaMin` 钳制在「不与其他任何块重叠且不越出 `[T0, T1]`」的共同范围内。例：`A=09:00–10:00`、`B=10:00–11:00`、`step=15`，拖 A 往下走会被钳在 `09:00–10:00`（`delta<=0`），往上移 15 分钟则变为 `A=08:45–09:45`、`B` 不动。
- `overlap=true`：只钳制 `start` 与 `end` 落在 `[T0, T1]`，允许压过相邻块。上例往下拖 30 分钟得到 `A=09:30–10:30`、`B` 不动。

### 拖上部 `.part-drag-top`：当前块带着下方连续吸附链平移

- 从当前块尾部向下找连续满足 `next.start === prev.end`（首尾相接）且 `disabled !== true` 的后续块链；当前块与链上所有块加**同一个** `deltaMin` 一起平移（各自时长不变、链内相对吸附间距不变）。
- `overlap=false`：整链统一钳制在「链内块不越出 `[T0, T1]` 且不与链外所有静止块重叠」的共同区间——上方外部块限制链首不越过其 `end`，下方外部块（含 disabled 块）限制链尾不超过其 `start`。
- `overlap=true`：吸附链仍整体加同一个 `deltaMin`，只受 `[T0, T1]` 钳制，与链外块可重叠。
- 若下方原本没有贴紧的块，拖上部就等价于保持时长平移当前单块。
- 例：`A=09:00–10:00`、`B=10:00–11:00` 紧贴，`step=15`，拖 A 上部往下 30 分钟 → `A=09:30–10:30`、`B=10:30–11:30`；若后面还紧贴 `C=11:00–12:00`，C 也顺延为 `11:30–12:30`。

### 拖下部 `.part-drag-bottom`：上边不动改长度，同步公共交界

- `start` 不动，只改 `end`：`desiredEnd = 原 end + deltaMin`，最小不小于 `start + minDuration`，最大不超过 `T1`。
- **下方有紧贴的非 disabled 块 `B`**：移动的是 A 与 B 的公共交界，`newEnd` 同时作为 `A.end` 与 `B.start`（B 的 `end` 不变），并保证 A 长度 `>= minDuration` 且 B 剩余长度 `>= minDuration`（即 `newEnd <= B.end - minDuration`）。B 后面的块 C 不需要动。
  - 例：`A=09:00–10:00`、`B=10:00–11:00`、`step=15`、`minDuration=15`，拖 A 下沿到 `10:30` → `A=09:00–10:30`、`B=10:30–11:00`；继续往下拖最迟到 `10:45`（B 至少保留 15 分钟）。
- **下方没有贴紧的非 disabled 块**：
  - `overlap=false`：`newEnd` 还不能越过下一个会重叠的静止块（含 disabled 块）的 `start`——伸入空隙时最多填满到该静止块的 `start`（`min(下一静止块.start, T1)`）。
  - `overlap=true`：只受 `[start + minDuration, T1]` 限制。

### 重叠展示规则

- 用贪心最小着色（按起点升序分配最小未占用层号，半开区间相交才算同层冲突）计算每块的 `level`：同时相交的块 `level` 不同，互不重叠的块可复用 `level=0`。
- `left = min(level * indentStep, maxLeftIndentPx)`，`right` 固定 `8px`（右缘对齐、左侧露出下层边条）；`z-index` 随 `level` 递增，当前悬停块与正在拖拽块提到更高 `z-index`。

## 更多例子

以下示例均定义在 `ti-time-slots-meta.ts` 的 `exampleProps` 中，默认在 Playground 占据满视口内容区。

### 默认半小时步长与连续块（`simple`）

**JSON 配置**

```json
{
  "startTime": "08:00",
  "endTime": "20:00",
  "step": 30,
  "value": [
    { "id": "a", "start": "09:00", "end": "10:00", "text": "早班准备" },
    { "id": "b", "start": "10:00", "end": "11:00", "text": "现场巡检" },
    { "id": "c", "start": "11:00", "end": "12:00", "text": "午间交接" },
    { "id": "d", "start": "14:00", "end": "15:30", "text": "下午例会" }
  ]
}
```

**Vue 标签**

```xml
<TiTimeSlots
  start-time="08:00"
  end-time="20:00"
  :step="30"
  :value="[
    { id: 'a', start: '09:00', end: '10:00', text: '早班准备' },
    { id: 'b', start: '10:00', end: '11:00', text: '现场巡检' },
    { id: 'c', start: '11:00', end: '12:00', text: '午间交接' },
    { id: 'd', start: '14:00', end: '15:30', text: '下午例会' }
  ]" />
```

> `src/lib/shelf/time-slots/ti-time-slots-meta.ts`（exampleProps key：`simple`，内联于 `ti-time-slots-meta.ts`）

### 允许重叠与左缩进（`overlap`）

**JSON 配置**

```json
{
  "overlap": true,
  "indentStep": 16,
  "startTime": "08:00",
  "endTime": "20:00",
  "step": 30,
  "value": [
    { "id": "o1", "start": "09:00", "end": "10:30", "text": "会议 A" },
    { "id": "o2", "start": "09:30", "end": "11:00", "text": "会议 B" },
    { "id": "o3", "start": "10:00", "end": "11:30", "text": "会议 C" }
  ]
}
```

**Vue 标签**

```xml
<TiTimeSlots
  :overlap="true"
  :indent-step="16"
  start-time="08:00"
  end-time="20:00"
  :step="30"
  :value="[
    { id: 'o1', start: '09:00', end: '10:30', text: '会议 A' },
    { id: 'o2', start: '09:30', end: '11:00', text: '会议 B' },
    { id: 'o3', start: '10:00', end: '11:30', text: '会议 C' }
  ]" />
```

> `src/lib/shelf/time-slots/ti-time-slots-meta.ts`（exampleProps key：`overlap`，内联于 `ti-time-slots-meta.ts`）

### 15 分钟步长与禁用块（`custom-step`）

`minDuration` 设为 `30` 分钟，中间块为 `disabled: true`：它不参与上方或下方块的联动，且在 `overlap=false` 时像墙一样挡住相邻块伸入。

**JSON 配置**

```json
{
  "step": 15,
  "minDuration": 30,
  "startTime": "08:00",
  "endTime": "20:00",
  "value": [
    { "id": "s1", "start": "08:30", "end": "09:30", "text": "晨间调度" },
    { "id": "s2", "start": "09:30", "end": "10:30", "text": "锁定时段", "disabled": true },
    { "id": "s3", "start": "11:00", "end": "12:00", "text": "弹性工作" }
  ]
}
```

**Vue 标签**

```xml
<TiTimeSlots
  :step="15"
  :min-duration="30"
  start-time="08:00"
  end-time="20:00"
  :value="[
    { id: 's1', start: '08:30', end: '09:30', text: '晨间调度' },
    { id: 's2', start: '09:30', end: '10:30', text: '锁定时段', disabled: true },
    { id: 's3', start: '11:00', end: '12:00', text: '弹性工作' }
  ]" />
```

> `src/lib/shelf/time-slots/ti-time-slots-meta.ts`（exampleProps key：`custom-step`，内联于 `ti-time-slots-meta.ts`）

### 整体只读（`readonly`）

**JSON 配置**

```json
{
  "readonly": true,
  "startTime": "08:00",
  "endTime": "20:00",
  "value": [
    { "id": "r1", "start": "09:00", "end": "10:00", "text": "已发布班次" },
    { "id": "r2", "start": "10:00", "end": "12:00", "text": "已锁定班次" }
  ]
}
```

**Vue 标签**

```xml
<TiTimeSlots
  :readonly="true"
  start-time="08:00"
  end-time="20:00"
  :value="[
    { id: 'r1', start: '09:00', end: '10:00', text: '已发布班次' },
    { id: 'r2', start: '10:00', end: '12:00', text: '已锁定班次' }
  ]" />
```

> `src/lib/shelf/time-slots/ti-time-slots-meta.ts`（exampleProps key：`readonly`，内联于 `ti-time-slots-meta.ts`）

## 总结

`TiTimeSlots` 适合编辑一天之内的连续占用时段：它把步长吸附、三种拖拽手势（单块平移、下方吸附链顺延、下沿交界同步）、可选重叠左缩进与轨道边界约束封装在一条纵向轨道里。边界上要记住三点：它是受控组件，不回写 `value` 时松手后界面会回到原值；块必须落在同一天 `00:00`–`24:00` 内，不支持跨天；本组件不提供删除按钮与编辑弹窗，也不负责周维度的排布（周视图 `TiWeeks` 由上层组合）。

## 延伸阅读

- **源码入口**
  - `src/lib/shelf/time-slots/ti-time-slots-index.ts` —— 注册表信息与安装器（`TiTimeSlotsInfo`）。
  - `src/lib/shelf/time-slots/ti-time-slots-meta.ts` —— 纯元数据、`exampleProps` 与 `exampleModel`。
  - `src/lib/shelf/time-slots/ti-time-slots-types.ts` —— `TiTimeSlotBlock`、`TiTimeSlotsProps`、`TiTimeSlotsEmitter`、`TiTimeSlotsApi`。
  - `src/lib/shelf/time-slots/TiTimeSlots.vue` —— 刻度栏、网格线、时间块视图与 `watch` 接线。
  - `src/lib/shelf/time-slots/use-ti-time-slots-api.ts` —— 预览状态、Pointer Events 拖拽生命周期与 `change` 去重发射。
  - `src/lib/shelf/time-slots/support/index.ts` —— 纯函数模块统一导出（时间换算、位移吸附与钳制、吸附链、三种拖拽、重叠 level 与左缩进）。
  - `src/lib/shelf/time-slots/support/time-slots-core.ts` —— 时间/步长/轨道归一化、刻度生成、重叠 level 与左缩进上限。
  - `src/lib/shelf/time-slots/support/time-slots-drag.ts` —— 吸附链查找与三种拖拽纯计算。
  - `src/lib/shelf/time-slots/ti-time-slots.scss` —— 轨道与块样式。
- **相关文档**
  - 月视图日期选择：[TiCalendar 日历](./ti-calendar.md)。
  - 周视图组合宿主（当前仍为骨架）：[TiWeeks 周视图](./ti-weeks.md)。
  - 根元素 `className` / `style` 等横切属性：[共享 Props](../../10.concepts/02-common-props.md)。
