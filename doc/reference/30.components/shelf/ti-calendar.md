---
title: TiCalendar 日历
keywords: [日历, calendar, TiCalendar, 日期选择, 月视图, 日期格, SHELF]
status: done
---

# TiCalendar 日历

## 介绍

`TiCalendar` 渲染一整月的日期网格：顶部是年 / 月切换与「回到今日」，中间是星期头加日期格，
点某天就把那天作为新值发出来。它是一个纯日历视图，不自带弹层；弹层、输入框组合由上层
输入控件完成。

默认（`valueTypeStrict` 缺省 `false`）保持 legacy 输出规则（默认 `valueFormat` 下输出未补零 `yyyy-M-d` 字符串）；
传 `valueTypeStrict: true` 后才严格按 `valueType` 输出 `Date` / 毫秒时间戳 / 补零字符串。每个日期格还能
通过 `comType` + `comConf` 换成自定义控件，`comConf` 里可用模板拿到当天的
`isToday` / `isCurrent` / `isInMonth` 状态。

使用时需要注意：

- 它是受控视图：`value` 决定当前选中日，点格子后靠 `change` 把新值抛给外部，本身不回写。
- 日期格按 UTC 解析（`timezone` 可改），跨时区使用时留意 `valueFormat` 与 `timezone` 配合。
- 非当月补位日也会渲染（`is-in-month` / `is-out-of-month` 区分），点击同样会触发 `change`。
- 安装与全局标签：`ti-calendar-index.ts` 的 `install` 已在 T-INSTALL 中改为注册真实组件
  `TiCalendar`（`app.component(COM_TYPE, TiCalendar)`），当前基线下 `<TiCalendar>` 全局标签
  与 `comType: "TiCalendar"` 动态渲染均挂载出 `.ti-calendar`。

源码目录：`src/lib/shelf/calendar/`（race：`SHELF`）。

## 例子

### JSON 配置

```json
{
  "width": "280px",
  "height": "260px",
  "value": "2025-08-16",
  "cellRadius": "t"
}
```

上面 JSON 是动态渲染 / schema 场景使用的 `comConf`（纯 Props 对象）。

### Vue 标签调用

```xml
<TiCalendar
  width="280px"
  height="260px"
  value="2025-08-16"
  cell-radius="t"
  @change="onChange"
/>
```

两组写法中的 Props 名称与取值一一对应；Vue 标签上的 `@` 事件监听是外层宿主绑定，不属于 `comConf` Props（事件回写规则见[事件绑定](../../10.concepts/03-event-binding.md)）。

## 控件参数

### 数据

- **`value`（`any`，无默认值）**：当前选中日期，可传日期字符串、`Date` 或时间戳 `number`。
  `isCurrent` 高亮与 `CurrentDate` 视图定位由它决定（受控组件，点击不会修改 `props.value`）。
- **`valueType`（`"auto" | "date" | "str" | "ms"`，默认 `"auto"`）与 `valueTypeStrict`（`boolean`，默认 `false`）**：
  - **默认 legacy 行为（`valueTypeStrict: false`，保持不变）**：`toDateEmitValue` 先算
    `fmt = props.valueFormat ?? "yyyy-MM-dd"` 和未补零串 `str = [year, month, date].join("-")`；
    **`fmt === "yyyy-MM-dd"`（含默认未传 `valueFormat`）时立即 `return str` 短路**，后面的 `date` / `ms`
    分支根本走不到。因此默认格式下无论 `valueType` 是 `str` / `date` / `ms` / `auto`（含传 `Date` 输入）
    点击都返回**未补零字符串**（实测点 2025 年 3 月 8 日返回 `"2025-3-8"`）。只有 `valueFormat` 非默认值
    （如 `"yyyy/MM/dd"`）时才解析成 `Date` 并按 `ValueType` 返回：`date` 返回 `Date`、`ms` 返回毫秒时间戳、
    其余返回按 `valueFormat` 格式化的字符串。`auto` 推断规则：值 nil 为 `str`、`Date` 为 `date`、
    `number` 为 `ms`、其他为 `str`。
  - **可选严格模式 `valueTypeStrict: true`（本次新增，默认 `false` 不影响既有代码）**：跳过 legacy
    短路，严格按 `ValueType` 输出：先生成补零日期串 `ymd`（`yyyy-MM-dd`，月日 `padStart(2,'0')`）并用
    `timezone`（`ValueTimeZone`）解析为 `dStrict`；`date` 返回 `dStrict`（`Date` 对象），`ms` 返回
    `dStrict.getTime()`（number），`str` 在 `valueFormat` 为 `"yyyy-MM-dd"` 时直接返回 `ymd`、否则返回
    `DateTime.format(dStrict, { fmt, timezone })`。
- **`valueFormat`（`string`，默认 `"yyyy-MM-dd"`）**：见上；也是 legacy 短路条件的开关。
- **`timezone`（`DateParseOptionsZone`，无默认值）**：**只用于输出值转换时区 `ValueTimeZone`**
  （`props.timezone ?? DateTime.getDefaultTimezoneOffset(true) ?? "Z"`，传给 `DateTime.parse` / `format`），
  **不参与当前值 `CurrentDate` 与显式 `props.today` 的解析**，也不改变月历格子本地年月日构造。
  实测 `timezone: -10` 下 `value: "2025-01-01"` 解析出的 `CurrentDate` 仍为 `{year:2025, month:1, date:1, dayInWeek:3}`。
- **`today`（`any`，无默认值）**：传入时 `Today` 用 `DateTime.parse(props.today, { timezone: "Z" })` 后读
  UTC 年月日（实测 `today: "2025-06-07"`、`timezone: -10` 时 `Today` 为 `{year:2025, month:6, date:7, dayInWeek:6}`）；
  **不传时用 `new Date()` 本地系统时间**（`getFullYear`/`getMonth`/`getDate`/`getDay`），不用 `timezone`。
  同理 `CurrentDate` 也恒用 `timezone: "Z"` 解析 `props.value` 后读 UTC 字段。
- **`todayIndex`（类型声明为字面量 `0`，无默认值）**：类型已声明，但 `use-ti-calendar-api.ts` 与视图
  均未读取，未接线。
- **`comType` / `comConf`**：每个日期格的自定义控件；`comConf` 经 `Util.explainObj` 用当天上下文
  （`year / month / date / dayInWeek / isToday / isCurrent / isInMonth`）解释。注意：一旦传了 `comType`，
  模板渲染 `<component :is="cell.comType">` 而**不再渲染带 `@click.left="changeDate"` 的原生 `.cell-con`**，
  日期选择触发方式需由自定义单元格控件与宿主自行处理。

### 行为

- **`weekBegin`（`0 | 1`，默认 `0`）**：`0` 周日起始、`1` 周一开头；同时影响星期头顺序（`MonthHeads`
  循环与 `weekBegin === 1` 补 `dt-w0`）和补位偏移 `dayOffsetHead`。
- **`weekCount`（`0 | 6`，默认 `6`）**：默认 `6` 时 `Math.max(计算值, 6)` 恒为 6 周（42 格，行高稳定）；
  传 `0` 走 `createMonthItems` 的自动计算，但源码写的是
  `let weekCount = Math.ceil(dayOffsetHead + lastDate) / 7;`（`:194` 少一层括号），结果为小数周数，
  `for (w = 0; w < weekCount; w++)` 实际只跑 **4 或 5 整周（28 或 35 格）**而非 4–6 周全范围。默认不改源码，
  需要 6 行固定高度请保持默认 `6`。
- **`yearDropBegin`（`number`，默认 `0`）**：年份下拉起始年 = `new Date().getFullYear() + (yearDropBegin || 0)`，
  然后 `for (; year > 2000; year--)` 递减生成选项（最小到 2001）。下拉框 `minValue: 1900`、`maxValue: 2100`。
  另注意年/月输入框前缀箭头调 `gotoPrevYear`/`gotoNextYear` 等；月份选择项的 `value` 是 `1..12`，而
  `gotoMonth(month)` 内部写的是 `Math.max(Math.min(month, 11), 0)`（注释误写 `0-11`），因此从下拉里点
  value 为 `12` 的「12 月」会被夹到 `11`（跳到 11 月）；`gotoPrevMonth`/`gotoNextMonth` 按 Date 月份移动不受此夹取影响。
- **`i18nPrefix`（`"dt-w" | "dt-week"`，默认 `"dt-w"`）**：星期头 i18n 键前缀（空值兜底 `'dt-w'`），
  `dt-w0`..`dt-w6` 为短名，`dt-week` 前缀对应完整名。

### 外观

- **`width` / `height`（`string`，无默认值）**：日历整体宽高。
- **`mainPadding`（`AspectSize`，无默认值）**：主体内边距分级。
- **`cellGap`（`AspectSize | string`，无默认值）**：日期格间距。
- **`cellRadius`（`AspectSize | string`，无默认值）**：日期格圆角。
- **`headBg` / `headColor` / `headFontSize`（`LogicType | AspectSize`）**：星期头背景色、文字
  色、字号。
- **`cellBg` / `cellFontSize`**：普通日期格背景与字号。
- **`cellTodayBg` / `cellTodayColor`**：今日格背景与文字色。
- **`cellCurrentBg` / `cellCurrentColor`**：当前选中格背景与文字色。
- **`yearBox` / `monthBox`（`InputNumProps`）**：顶部年 / 月切换输入框的附加配置。

### 回调

本组件无用户注入的渲染回调；日期格自定义渲染走数据属性 `comType` / `comConf`。

### 嵌套

- **`head` / `tail`（`TextFragment`）与 `#head` / `#tail` 插槽**：
  - `<header>` 内的 `#head` 插槽：不传插槽时，若给了 `props.head` 则渲染 `TiTextSnippet`（**替代**默认的
    年/月切换 + 今日链接切换条），否则渲染默认切换条（年份输入、月份输入、`今日` 链接）。
  - `<footer>` 的 `#tail` 插槽：外层 `<footer>` **始终渲染**；不传插槽且给了 `props.tail` 时内部渲染
    `TiTextSnippet`，两者都没给时 `<footer>` 为空元素（`tail` 没有默认切换条内容）。

### 事件

- **`change`**：点击原生日期格 `.cell-con`（`@click.left`）调用 `changeDate(cell)`，先用
  `toDateEmitValue(cell)` 算出 `val`，再做**宽松判等 `val != props.value`**：不等才 `emit("change", val)`
  并把 `_view_date` 设为 `{ ...cell, date: 1 }`（视图定位到该月，日高亮 `is-current` 仍由 `props.value` 决定）。

  **默认 legacy（`valueTypeStrict` 缺省 `false`）返回值实测表**（点击 2025-03-08，`timezone: "Z"` 或默认时区同路径）：

  | `valueType` | `valueFormat`（缺省 `"yyyy-MM-dd"`） | `change` 载荷 |
  | --- | --- | --- |
  | `str` / `auto`（`value` 为字符串） | 默认 | `"2025-3-8"`（字符串、月日不补零） |
  | `date` / `ms` / `auto`（`value` 为 Date/ms） | 默认 | 同为 `"2025-3-8"` 字符串（短路） |
  | `str` | `"yyyy/MM/dd"` | `"2025/03/08"` |
  | `date` | `"yyyy/MM/dd"` | `Date`，ISO 为 `2025-03-08T00:00:00.000Z`（按 `timezone` 解析零点） |
  | `ms` | `"yyyy/MM/dd"` | `1741392000000`（number，同上时区零点毫秒） |

  **`valueTypeStrict: true` 返回值实测表**（同样点 2025-03-08）：

  | `valueType` | `valueFormat` / `timezone` | `change` 载荷 |
  | --- | --- | --- |
  | `str`（含 `auto` 为 str） | 默认 `"yyyy-MM-dd"` | `"2025-03-08"`（补零） |
  | `str` | `"yyyy/MM/dd"` | `"2025/03/08"` |
  | `date` | 默认 `"yyyy-MM-dd"`、`timezone: "Z"` | `Date`（ISO `2025-03-08T00:00:00.000Z`） |
  | `ms` | 默认 `"yyyy-MM-dd"`、`timezone: "Z"` | `1741392000000` |
  | `ms` | 默认 `"yyyy-MM-dd"`、`timezone: 8` | 对应 ISO `2025-03-07T16:00:00.000Z` 的时间戳 |

  **因 `val != props.value` 是宽松不等**：当 `props.value` 是 `Date`（如 `2025-03-05`）而默认格式返回字符串
  时，`val != props.value` 恒为真——即使点击的就是当前选中的 3 月 5 日也会再发一次 `"2025-3-5"`（已实测）；
  传 `valueTypeStrict: true` 时若返回的字符串与字符串 `props.value` 相同则不再重发。自定义 `comType`
  模式下原生 `.cell-con` 不渲染，点击它不会触发 `change`。


> 本组件同时继承 `CommonProps` 与 `ComRef`（`comType` / `comConf`），共享 Props 见
> [共享 Props](../../10.concepts/02-common-props.md)。

## 更多例子

注册表 `exampleProps` 仅含一个内联示例。

### 简单日历（`simple`）

**JSON 配置**

```json
{
  "width": "280px",
  "height": "260px",
  "value": "2025-08-16",
  "cellRadius": "t"
}
```

**Vue 标签**

```xml
<TiCalendar
  width="280px"
  height="260px"
  value="2025-08-16"
  cell-radius="t"
  @change="onChange"
/>
```

## 总结

`TiCalendar` 是受控的月视图日历，负责「选哪一天」。需要带输入框 + 弹层的完整日期录入时，
由上层日期类输入控件组合它；需要按周排程时看 `TiWeeks`（目前为骨架占位），编辑一天内的
连续时间块时段看 `TiTimeSlots`。它不处理范围选择、多选，单日选中才是其边界。

## 延伸阅读

- **源码入口**
  - `src/lib/shelf/calendar/ti-calendar-index.ts` —— 注册表信息与内联示例。
  - `src/lib/shelf/calendar/ti-calendar-types.ts` —— `CalendarProps`、`CalendarEmitter`。
  - `src/lib/shelf/calendar/TiCalendar.vue` —— 月视图渲染与首尾插槽。
  - `src/lib/shelf/calendar/use-ti-calendar-api.ts` —— 月份格子、今日 / 当前判定与值输出。
  - `src/lib/shelf/calendar/use-drop-config.ts` —— 年 / 月下拉配置。
- **相关文档**
  - 按周的排程视图（骨架）：[TiWeeks 周视图](./ti-weeks.md)。
  - 日时间块轨道编辑：[TiTimeSlots 日时间槽](./ti-time-slots.md)。
  - 共享 Props：[共享 Props](../../10.concepts/02-common-props.md)。
