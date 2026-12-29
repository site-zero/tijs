---
title: TiInputDate 日期选择
keywords: [日期, 日历, date, TiInputDate, 日期选择, 日历浮层, INPUT]
status: done
---

# TiInputDate 日期选择

## 介绍

`TiInputDate` 是输入类（`INPUT`）的日期选择框：一个文本输入框，后缀图标默认为日历，
点击后缀图标弹出日历浮层选一天；也可以直接在输入框里手打日期，解析失败会弹出警告提示。
存储格式默认是 `"yyyy-MM-dd"` 字符串，也可以切换成时间戳。

它与 `TiInputDatetime` 共用同一套内部 API（`use-input-datetime-api`），只是默认格式
只到天；浮层里只渲染日历、不带时间输入区。

使用时需要注意：

- 时区分三个阶段使用，不要只看「输入串是否带时区后缀」（truthy `timezone` 默认 `overrideTimezone: true`，会覆盖自带后缀）：
  - 阶段 1「外部 `props.value` → 内部 Date」：用 `valueTimezone`（缺省回退 `timezone`）调普通 `DateTime.parse`，**初始值解析不走 `quickInputMode`**。
  - 阶段 2「手打 / 日历输入 → 内部 Date」：`quickParse` 或 `parse` 都用 **`timezone`（`TimeZone`）**，不用 `valueTimezone`；解析失败弹警告 `Alert` 且不 emit。
  - 阶段 3「内部 Date → `change` 字符串」：按 `valueFormat` + **`timezone`（`TimeZone`）** 格式化（`valueType: 'timestamp'` 则发毫秒时间戳）。
  - `timezone` / `valueTimezone` 都会经 `DateTime.getDefaultTimezoneProp` 读取（也受组件默认配置 `tiGetDefaultComPropValue` 影响）；后缀覆盖细则见 [DateTime 工具](../../20.core-utils/110-datetime.md)。
- `quickInputMode` 只对**手打输入变更**生效。`"dmy"` 快速模式真正接管的是纯数字日期段：长度 `4`（`DDMM`，当年）、`6`（`DDMMYY`）、`8`（`DDMMYYYY`），例如手打 `'25052024'` 解析为 `2024-05-25`；有第二段空白后的时间部分则拼接时间，没有时间部分补午夜 `00:00:00.000`。若日期段含 `-` 等非数字字符（如 `'2024-05-1'`），`quickParse` 直接回退普通 `parse`——而普通 `parse` 本来就接受 1～2 位月日，不开 `quickInputMode` 也能把 `'2024-05-1'` 解析为 `'2024-05-01'`。
- 清空输入框会向外发 `change` 载荷 `null`；计算出的值与 `props.value` 宽松相等（`val != props.value` 为假）时不重复 emit。

源码目录：`src/lib/input/date/`（内部 API 复用 `src/lib/input/datetime/`）。

## 例子

### JSON 配置

```json
{
  "value": "2024-05-25",
  "format": "d MMM yyyy: E"
}
```

### Vue 标签调用

```xml
<TiInputDate
  value="2024-05-25"
  format="d MMM yyyy: E"
  @change="onChange"
/>
```

## 控件参数

### 数据

- **`value`（`number | Date | string`，无默认值）**：当前日期；支持时间戳、`Date` 对象
  或日期字符串。
- **`valueType`（`"string" | "timestamp"`，默认 `"string"`）**：向外回写的形态——
  `"string"` 按 `valueFormat` 格式化，`"timestamp"` 发毫秒时间戳。
- **`valueFormat`（`string`，默认 `"yyyy-MM-dd"`）**：`valueType` 非 `"timestamp"` 时 `change` 输出的格式化模板（经 `_dft_prop('valueFormat', dftFormat)`，可被组件默认配置覆盖）。必须写 `yyyy` / `MM` / `dd` 等占位符，不能写字面日期。
- **`format`（`string`，无默认值）**：输入框内的显示格式串，未指定时回退组件显示默认格式 `dftFormat`（Date 为 `"yyyy-MM-dd"`，同样可被组件默认配置覆盖），**不回退自定义 `valueFormat`**——`format` 与 `valueFormat` 相互独立。格式符区分大小写：`Mmm` 输出 `May`、`MMM` 输出大写 `MAY`；`E` 在数值时区与宿主本地时区不一致时可能按本地星期取值，精确格式建议用 `yyyy-MM-dd` 等纯数字组合。
- **前后缀图标**：`prefixIcon`、`prefixHoverIcon`、`suffixIcon`、`suffixHoverIcon`，
  其中 `suffixIcon` 默认 `"fas-calendar-days"`。

### 行为

- **`autoSelect`（`boolean`，默认 `true`）**：聚焦输入框时自动全选文本。
- **`prefixIconForClean`（`boolean`，无默认值）**：开启后前缀图标作为清除按钮，点击清空值。
- **`quickInputMode`（`DateTimeQuickParseMode`，无默认值）**：手打输入的快速解析模式（组件默认 `''`，可用 `DateTime.isDateTimeQuickParseMode` 识别的模式名）。仅在手打变更时参与，输入框显示与初始 `value` 不受它影响；规则见「介绍」与 [DateTime 工具](../../20.core-utils/110-datetime.md)。
- **`timezone`（`DateParseOptionsZone`，无默认值）**：手打解析与显示 / 输出格式化共用的时区 `TimeZone`（缺省取系统默认时区）。
- **`valueTimezone`（`DateParseOptionsZone`，无默认值）**：只用于初始 `props.value` 字符串解析的时区，缺省回退 `TimeZone`；手打和 `change` 输出都不用它。
- **`timeInput`（来自共用 `InputDatetimeProps`）**：类型在共用接口上声明，但 `TiInputDate.vue` 的纯日历浮层不消费它（仅 `TiInputDatetime` 的时间区使用）。
- **`readonly`（来自 `ReadonlyProps`，无默认值）**：只读时不弹日历、不可手打。
- **占位文本**：`placeholder` 字段见 [共享 Props](../../10.concepts/02-common-props.md)。

### 外观

`InputDatetimeProps` 未继承 `BoxAspectProps`；`getInputConfig()` 只按正则 Pick `readonly`、`placeholder`、`canInput`、`autoSelect` 及 `prefix` / `suffix` 开头的图标字段（并排除 `prefixIconForClean` / `suffixIconForClean` 后单独映射 `prefixIconFor = 'clear'`）传给内部 `TiInput`。主要外观定制是前后缀图标（`prefixIcon`、`suffixIcon` 默认 `'fas-calendar-days'` 等），样式变量见 [样式系统](../../10.concepts/05-style-system.md)。

### 回调

本组件无此组参数。

### 嵌套

内部在 `TiInput` 的 `tail` 插槽里渲染日历浮层；该插槽为组件自用，外部不提供业务插槽。

### 事件

- **`change`**：载荷为 `string | number | null`；选中日期、手打解析成功或清空时触发，形态
  由 `valueType` 决定。

> 本组件同时继承 `CommonProps`、`ReadonlyProps`、`PlaceholderProps`，并从输入框基类
> 继承前后缀图标字段，含义见 [共享 Props](../../10.concepts/02-common-props.md)。

## 更多例子

以下示例与注册表 `exampleProps` 一一对应。

### 简单日期（`simple`）

**JSON 配置**

```json
{
  "value": "2024-05-25",
  "format": "d MMM yyyy: E"
}
```

**Vue 标签**

```xml
<TiInputDate
  value="2024-05-25"
  format="d MMM yyyy: E"
/>
```

### 快速输入模式（`quickinput`）

**JSON 配置**

```json
{
  "value": "2024-05-01",
  "format": "yyyy-MM-dd",
  "quickInputMode": "dmy"
}
```

**Vue 标签**

```xml
<TiInputDate
  value="2024-05-01"
  format="yyyy-MM-dd"
  quick-input-mode="dmy"
/>
```

初始值 `'2024-05-01'` 走普通 `parse`（与 quick 无关）；打开后在输入框手打 `'25052024'` 提交，`change` 载荷为 `'2024-05-25'`（上述示例 `timezone` 未指定时随宿主本地时区，写测试断言时可显式加 `timezone: 'Z'`）。

## 总结

`TiInputDate` 适合只关心「哪一天」的字段；需要精确到时分秒时改用 `TiInputDatetime`；
需要起止区间时改用 `TiInputDateRange`；只需要时间点（不绑日期）时用 `TiInputTime`。
它的日历浮层是固定 240×240 的紧凑日历，需要月 / 年视图编排的场景请直接使用 `TiCalendar`。

## 延伸阅读

- **源码入口**
  - `src/lib/input/date/ti-input-date-index.ts` —— 注册表信息与示例配置。
  - `src/lib/input/date/TiInputDate.vue` —— 输入框 + 日历浮层视图。
  - `src/lib/input/datetime/ti-input-datetime-types.ts` —— 共用的 `InputDatetimeProps`、
    `InputDateTimeEmitter`。
  - `src/lib/input/datetime/use-input-datetime-api.ts` —— 日期解析、格式化与回写计算。
- **相关文档**
  - 日期时间完整控件：[ti-input-datetime](ti-input-datetime.md)。
  - 日期区间：[ti-input-date-range](ti-input-date-range.md)。
  - 日期时间解析 / 格式化与后缀覆盖规则：[DateTime 工具](../../20.core-utils/110-datetime.md)。
  - 共享 Props：[共享 Props](../../10.concepts/02-common-props.md)。
