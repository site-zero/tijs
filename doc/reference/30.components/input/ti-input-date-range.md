---
title: TiInputDateRange 日期范围
keywords: [日期范围, 区间, date-range, TiInputDateRange, 起止日期, 比较条件, INPUT]
status: done
---

# TiInputDateRange 日期范围

## 介绍

`TiInputDateRange` 是输入类（`INPUT`）的日期区间控件：界面上只显示一段区间描述文字
（如「从 2026-03-01(包括) 至 2026-03-31 (不包括)」），点击后打开编辑对话框，在对话框里
设定起止日期、是否包含端点，再确认写回。它解决的是「一个筛选条件要表达 ≥ / ≤ 这种带开闭
区间的日期范围」。

同一个值支持四种互转形态，由 `valueType` 指定回写格式：

- `"str"`：字符串，保留区间开闭括号，如闭区间 `"[2026-03-01,2026-03-31]"`、半开区间 `"[2026-03-01,2026-03-31)"`；
- `"array"`：二元数组 `["2026-03-01", "2026-03-31"]`；
- `"info"`：范围信息对象 `{ hasMinValue, minValue, minValueIncluded, ... }`；
- `"obj"`：比较对象 `{ $gte, $lte, ... }`，可直接喂给查询条件。

`valueType` 缺省或传 `"auto"` 时按传入 `props.value` 形态推断（字符串 → `'str'`、数组 → `'array'`、`RangeObj` → `'obj'`、`RangeInfo` → `'info'`），`value` 为空或无法识别时回退 `'str'`。

使用时需要注意：

- **空区间显示占位、无清除按钮**：`isEmpty` 为真时 `InfoText` 直接返回 `placeholder`（`usePlaceholder` 取 `props.placeholder ?? ''` 并按 `autoI18n` 处理，**默认是空串 `""`**，不是固定文案「未指定日期范围」），根节点带 `is-empty` 类，且模板 `v-if="!isEmpty"` 使 `.for-del` 清除按钮不渲染。只有非空区间才有 `has-value` 类和清除按钮。
- **只有上限的 max-only 区间已正确识别为非空**：组件经 `useTiInputDateRangeApi` 向 `useInputRangeApi` 传了 `strictIsEmpty: true`，`isEmpty` 按 `!hasMinValue && !hasMaxValue` 判断。因此只含 `$lte` / `$lt`（如「5 月底前」）的条件会正常显示 `lte` 区间摘要并显示清除按钮（修复前 `isEmpty` 重复判断 `hasMinValue` 把它误判为空，现在该缺陷已在本组件修复；独立 hook `useInputRangeApi` 不传 `strictIsEmpty` 时仍保持旧默认）。
- **编辑对话框宽度固定 `640px`，`dialog` 配置当前不生效**：`use-daterange-api.ts` 的 `editDialog` 写死返回 `{ width: '640px' }`，而 `open_range_editor` 只读 `setup.editDialog?.()`、不读 `props.dialog`。实测给组件传 `dialog: { width: '999px' }` 打开弹窗宽度仍为 `'640px'`。
- 区间两端的默认录入控件由 `setup.valueComType()` 提供（`'TiInputDate'`），可通过 `valueComConf` 调整其 Props。

源码目录：`src/lib/input/date-range/`。

## 例子

### JSON 配置

```json
{
  "value": "[2026-03-01,2026-03-31]",
  "valueType": "str"
}
```

### Vue 标签调用

```xml
<TiInputDateRange
  value="[2026-03-01,2026-03-31]"
  value-type="str"
  @change="onChange"
/>
```

## 控件参数

### 数据

- **`value`（`RangeValue<string> | null`，无默认值）**：区间值；可以是字符串
  `"[2026-03-01,2026-03-31]"`、二元数组、`RangeInfo` 对象或 `RangeObj` 比较对象。
- **`valueType`（`"str" | "array" | "info" | "obj" | "auto"`，组件无 `withDefaults` 默认，行为按 `'auto'`）**：向外回写的值形态。`'array'` 在区间缺任一端（开放单端区间）或非法时返回 **`[]` 空数组**（不是含 `undefined` 的二元组），因此单端区间用 `'str'` 或 `'obj'` 更稳妥；`'str'` 保留实际开闭括号（如 `$lte` 闭合时输出含 `]` 的串，max 不含为 `)`）。
- **`placeholder`（`string`，来自 `PlaceholderProps`，默认空串 `""`）**：空区间时显示在摘要区的占位文本（`autoI18n` 默认开启，可自动翻译 `i18n:` 键）。

### 行为

- **`readonly`（`boolean`，无默认值）**：只读时模板只渲染一个 `<span>{{ InfoText }}</span>`，不渲染编辑（`.for-edit` / `.for-val`）和清除（`.for-del`）锚点；`editRange` 内部也有 `if (props.readonly) return`。
- **`defaultEditMode`（`"range" | "value"`，默认 `"range"`）**：编辑对话框初始打开的编辑方式——`'range'` 起止区间模式，`'value'` 精确日期（单值）模式。它只是把初始模式传给对话框，**改变的是编辑方式而不是新增 `valueType`**；组件模板只调用 `editRange()` / `clearRange()`，不会调用带副作用的 `setEditMode()`，因此挂载组件或打开对话框本身**不会连发 `change`**。
- **`valueComConf`（`InputDatetimeProps`，无默认值）**：区间两端日期录入控件（默认 `TiInputDate`）的附加配置。
- **`checkComConf`（`CheckProps`，无默认值）**：「包含端点」勾选框的附加配置。
- **`dialog`（`Omit<AppModalProps, "comType" | "comConf">`，无默认值）**：类型已声明，但当前对话框宽度固定读 `setup.editDialog()` 的 `'640px'`，`props.dialog` 未接入 `open_range_editor`，传入宽度等覆盖配置不生效。
- **`valueComType` 泛型类型提示**：`RangeApiProps<T, C, V>` 里 `valueComType?: V` 的泛型实参被写成了 `InputDatetimeProps` 而非 `string`（与 `use-input-range-api.md` 记录的类型现状一致），TypeScript 中不要直接给组件传字符串 `valueComType`，改用 `valueComConf` 定制 `TiInputDate`。

### 外观

外观由根节点的 `className` / `style`（`CommonProps`）控制，变量来源见
[样式系统](../../10.concepts/05-style-system.md)。

### 回调

本组件无此组参数。

### 嵌套

本组件未提供插槽，区间描述文字与操作图标由组件内部渲染。

### 事件

- **`change`**：载荷为 `RangeValue<string> | null`；
  - 对话框取消（未返回结果）或 `readonly` 下调用 `editRange`：不触发。
  - 对话框确认且两端 `hasMinValue` / `hasMaxValue` 均为假：显式 `emit('change', null)`；确认有有效端点时按 `valueType` 转换，且仅 `!_.isEqual(props.value, val)` 时触发。
  - 点击 `.for-del` 清除按钮（`clearRange`）：无条件 `emit('change', null)`（即使当前值已等于某状态也不做相等跳过）。

> 本组件同时继承 `CommonProps`，共享字段含义见
> [共享 Props](../../10.concepts/02-common-props.md)。

## 更多例子

以下示例与注册表 `exampleProps` 一一对应。

### 简单区间（`simple`）

**JSON 配置**

```json
{
  "value": "[2026-03-01,2026-03-31]",
  "valueType": "str"
}
```

**Vue 标签**

```xml
<TiInputDateRange
  value="[2026-03-01,2026-03-31]"
  value-type="str"
/>
```

### 表单信息对象（`as-info`）

**JSON 配置**

```json
{
  "value": {
    "hasMinValue": true,
    "minValue": "2026-04-01",
    "minValueIncluded": true,
    "hasMaxValue": true,
    "maxValue": "2026-04-30",
    "maxValueIncluded": true
  },
  "valueType": "info"
}
```

**Vue 标签**

```xml
<TiInputDateRange
  :value="{
    hasMinValue: true,
    minValue: '2026-04-01',
    minValueIncluded: true,
    hasMaxValue: true,
    maxValue: '2026-04-30',
    maxValueIncluded: true
  }"
  value-type="info"
/>
```

### 比较对象（`as-obj`）

**JSON 配置**

```json
{
  "value": {
    "$gte": "2026-05-01",
    "$lte": "2026-05-31"
  },
  "valueType": "obj"
}
```

**Vue 标签**

```xml
<TiInputDateRange
  :value="{ $gte: '2026-05-01', $lte: '2026-05-31' }"
  value-type="obj"
/>
```

### 数组值（`as-array`）

**JSON 配置**

```json
{
  "value": ["2026-06-01", "2026-06-30"],
  "valueType": "array"
}
```

**Vue 标签**

```xml
<TiInputDateRange
  :value="['2026-06-01', '2026-06-30']"
  value-type="array"
/>
```

### 精确日期模式（`mode-value`）

**JSON 配置**

```json
{
  "value": "[2026-03-01,2026-03-31]",
  "valueType": "str",
  "defaultEditMode": "value"
}
```

**Vue 标签**

```xml
<TiInputDateRange
  value="[2026-03-01,2026-03-31]"
  value-type="str"
  default-edit-mode="value"
/>
```

此例与注册表 `mode-value` 一致：点开对话框默认进入精确日期（`'value'`）模式，而回写形态仍由 `valueType: "str"` 决定。

## 总结

## 模式对照

**只有上限的单端区间（max-only，`strictIsEmpty` 修复后正常显示与清除）**

```json
{
  "value": { "$lte": "2026-05-31" },
  "valueType": "obj",
  "placeholder": "选择截止日期前"
}
```

```xml
<TiInputDateRange
  :value="{ $lte: '2026-05-31' }"
  value-type="obj"
  placeholder="选择截止日期前"
  @change="onChange"
/>
```

该例只有 `$lte`（`hasMaxValue: true`、`hasMinValue: false`）：修复后根节点为 `has-value` 而非 `is-empty`，摘要区显示上限文案并渲染清除按钮，点击清除发出 `change` 载荷 `null`。若需用字符串形态表达单端开放区间，建议配 `valueType: "str"`（避免 `'array'` 缺端返回 `[]`）。通用区间转换与编辑器机制见 [use-input-range-api](../../40.features/range/use-input-range-api.md)。

## 总结

`TiInputDateRange` 适合筛选条 / 查询表单里的日期区间条件，尤其当后端查询直接接受
`$gte / $lte` 比较对象时；只需要单个日期值时用 `TiInputDate`。它的交互是「文字摘要 +
对话框编辑」，不是内联双日期框，版面占用小但需要一次弹窗确认。支持 `defaultEditMode: "range" | "value"` 选择初始编辑方式（不新增 `valueType`），max-only 单端区间已按非空处理；注意对话框宽度当前固定 `640px`，`props.dialog` 覆盖未生效。

## 延伸阅读

- **源码入口**
  - `src/lib/input/date-range/ti-input-date-range-index.ts` —— 注册表信息与示例配置。
  - `src/lib/input/date-range/daterange-types.ts` —— `InputDateRangeProps`、
    `InputDateRangeEmitter`。
  - `src/lib/input/date-range/TiInputDateRange.vue` —— 区间摘要视图。
  - `src/lib/input/date-range/use-daterange-api.ts` —— 接入通用区间编辑 API。
  - `src/lib/_features/range/use-input-range-api.ts` —— 区间值解析 / 输出与编辑对话框。
- **相关文档**
  - 单日日期控件：[ti-input-date](ti-input-date.md)。
  - 通用区间 API（`strictIsEmpty`、`valueType` 与编辑器细节）：[use-input-range-api](../../40.features/range/use-input-range-api.md)。
  - 共享 Props：[共享 Props](../../10.concepts/02-common-props.md)。
