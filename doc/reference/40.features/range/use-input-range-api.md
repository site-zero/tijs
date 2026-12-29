---
title: use-input-range-api 区间输入 API
keywords: [hook, useInputRangeApi, use-input-range-api, 区间, range, RangeInfo, RangeValue, editRange, clearRange, 数值区间, 日期区间]
status: draft
---

# `use-input-range-api` 区间输入 API

## 解决什么问题

数值区间、日期区间这类控件（`TiInputNumRange`、`TiInputDateRange`）对外存的值形态很多：
字符串 `"[1,10)"`、数组 `[1, 10]`、区间对象、区间信息对象都可能；点一下还要弹出对话框编辑
上下界与是否包含端点，编辑完再按声明的输出形态回写。

每种区间控件都要重复实现"输入值 → 解析成区间 → 算出展示文案 → 打开编辑对话框 → 回写"。
`useInputRangeApi` 把这段链路固定下来，数字区间控件（`input/num-range/use-inrange-api.ts`）
与日期区间控件（`input/date-range/use-daterange-api.ts`）都通过它接上层。

## 输入 Props

签名：`useInputRangeApi<T, C extends Vars, V extends Vars>(props, setup)`。

- **`props: RangeApiProps<T, C, V>`** —— 区间控件的 Props，hook 实际读取：
  - **`value?: RangeValue<T>`** —— 当前值，任意区间形态；缺省（falsy）按 `"()"`（空区间）处理。
  - **`valueType?: 'auto' | RangeValueType`** —— 声明输出形态；未传或为 `'auto'` 时按
    `InputValueType`（未推断出时回退 `'str'`）取 `OutputValueType`。
  - **`defaultEditMode?: RangeEditMode`** —— `'range' | 'value'`，缺省 `'range'`。作为初值赋给
    内部 `_edit_mode` ref；构造 hook 时**不会**因此发出值通知。`readonly` 为真时 `editRange`
    跳过弹框。
  - **`readonly?: boolean`** —— 为真时 `editRange()` 直接 resolve `undefined`，不打开编辑框。
  - **`valueComType` / `valueComConf` / `checkComConf`** —— 编辑对话框控件配置：`props.valueComType`
    在 `open-range-editor.ts` 按 `props.valueComType || setup.valueComType()` 取录入控件组件类型
    字符串（尽管 `RangeApiProps` 泛型把 `valueComType` 声明为 `V`，此处按运行时组件类型字符串使用；
    TS 示例里直接提供 `setup.valueComType` 即可避免 `props` 上的泛型冲突）；`valueComConf`、`checkComConf`
    分别合并进编辑输入框与「包含端点」复选框。模式与对话框结构详见
    [range 概述](./range-overview.md)。
  - **`dialog` 字段注意区分**：`props.dialog` 虽在 `RangeApiProps` 类型里声明，但当前
    `open-range-editor.ts` **并未读取它**；对话框自定义配置实际读的是 `setup.editDialog?.()`，
    不要与 `props.dialog` 混淆。
- **`setup: Omit<InputRangeApiSetup<T>, 'getRangeEditMode'>`** —— 由区间控件自身提供的适配。
  入参类型 Omit 掉了 `getRangeEditMode`，因此**调用方无需也不能在传入对象里提供 `getRangeEditMode`**：
  `editRange` 内部会自动注入 `() => _edit_mode.value`。
  - **`valueComType: () => string`** —— 编辑框里录入上下界/精确值所用的组件类型字符串（如 `'TiInputNum'`）。
  - **`valueToRange: (value) => AnyRange<T>`** —— 把输入值解析成区间对象。数字区间用
    `(v) => new NumRange(v)`（**不存在 `NumRange.parse` 静态方法**）；内部输出转换也会对区间信息
    调用它，以支持 `new NumRange(v)` 直接接收区间信息对象。
  - **`emit: (event: 'change', payload: RangeValue<T> | null) => void`** —— 回写函数，签名固定
    两个参数。组件里把 `defineEmits` 的 `emit` **直接传入**即可，内部会以 `emit('change', val)`
    双参调用；**不要包成 `(val) => emit('change', val)`**（否则内层 `'change'` 会被当成 `val` 参数，
    真正的值被当成事件名转发出去）。
  - **`isMatchType: MatchValueType<T>`** —— 判断值是否匹配该区间端点类型（数字区间用根导出的
    `is_number`）。
  - **`msgPrefix: string`** —— 文案国际化前缀（如数字区间 `'ti-input-num-range'`、日期区间
    `'ti-input-date-range'`，不是 `'ti-input-num'`），用于拼提示语与对话框语言键。
  - **`defaultValue: T`** —— 某一端未填时的兜底值。
  - **`editFieldType: FieldValueType`（TS 类型必填）** —— 编辑框字段类型。运行时 `open-range-editor.ts`
    有 `setup.editFieldType || 'String'` 兜底，但公开入参类型里它是必填（没有 `?`），TS 调用不可省略。
  - **`editDialog?: () => AppModalProps`** —— 自定义对话框细节：`open-range-editor.ts` 读取
    `setup.editDialog?.()`，把返回的 `comConf` 合并进默认表单配置、其余 modal 属性合并进弹窗配置。

## 返回值 API

调用形态为 `const range = useInputRangeApi(props, setup)`。返回对象的键固定为下面 6 个计算属性与
3 个函数（**不包含 `Placeholder`**，`Placeholder` 是内部计算值，不直接放在返回对象上）：

- **`_range`** —— 解析出的底层 `AnyRange` 计算属性（`valueToRange(props.value || "()")`）。
- **`InputValueType`** —— 推断出的输入值形态：`'str' | 'array' | 'obj' | 'info' | null`。
- **`OutputValueType`** —— 最终输出形态：取 `valueType`（若传入且非 `'auto'`），否则取
  `InputValueType || 'str'`（例如 `value` 为 nil 时 `InputValueType` 为 `null` → 回退 `'str'`）。
- **`Info`** —— 当前区间的 `RangeInfo<T>`（含 `hasMinValue/hasMaxValue/minValue/maxValue/
  minValueIncluded/maxValueIncluded`）。
- **`InfoText`** —— 当 `isEmpty` 为真时直接返回占位文案 `Placeholder.value`；否则按
  `get_range_info_msg_key` 的消息键拼 `i18n:<kebabCase(msgPrefix)>-info-<msgKey>` 展示文案。
- **`isEmpty`** —— 当前是否为空区间（默认 `strictIsEmpty` falsy 时保持重复判断 `hasMinValue` 的旧行为；传 `setup.strictIsEmpty: true` 时按 `!hasMinValue && !hasMaxValue`，见「注意事项」）。
- **`setEditMode(mode: RangeEditMode): void`** —— 修改内部 `_edit_mode`；切到 `'value'` 时
  会基于调用时的 `Info` 快照尝试把两端值对齐（具体行为与两次 `change` 见下方专节）；切到 `'range'`
  只改模式 ref，不发值通知。
- **`editRange(): Promise<void>`** —— 打开区间编辑对话框：
  - `props.readonly` 为真直接返回（resolve `undefined`），不弹框也不回写。
  - 用户取消（弹窗结果为 falsy）直接返回，不发 `change`。
  - 确认结果按 `hasMinValue` / `hasMaxValue` 处理空端：`has` 为真但值为 nil 时回退另一端或
    `defaultValue`；两端都 `hasXxxValue` 为假则 `emit('change', null)` 并返回。
  - 非两端空时经 `tryNotifyChange` 用 `valueToRange` 转区间、再按 `OutputValueType` 转成输出值
    `val`（`'str'` 用 `rv.toString()`；`'array'` 在 `rv.invalid || !rv.left || !rv.right` 时返回 `[]`，
    否则 `[rv.left?.value, rv.right?.value]`；`'obj'` 用 `toRangeObj()`；`'info'` 用 `toRangeInfo()`），
    **仅当 `!_.isEqual(props.value, val)` 时才 `emit('change', val)`**。
- **`clearRange(): void`** —— 直接 `emit('change', null)`（**即使当前值已为空也会发出**）。

## 配合使用

- **与区间编辑对话框**：`editRange` 内部调用 [range 概述](./range-overview.md) 中的
  `open_range_editor`，对话框字段布局、range/value 两种模式与 `msgPrefix` 文案由该模块统一提供。
- **与具体区间控件**：数字/日期区间控件各自实现 `valueToRange` 与 `emit` 后复用本 hook
  （`use-inrange-api.ts` 即按 `valueToRange: (v) => new NumRange(v)`、`emit` 直传、`isMatchType: is_number`、
  `msgPrefix: 'ti-input-num-range'` 接入）。

典型调用片段（`setup` 内自包含声明 `props` 与 `emit`；`editRange` 可在模板里绑到点击事件，
`clearRange` 绑到清除按钮）：

```ts
import { useInputRangeApi, NumRange, is_number } from '@site0/tijs';
import type { CheckProps, InputNumProps, RangeApiProps, RangeValue } from '@site0/tijs';

// 区间控件 setup 内：emit 直接来自组件 defineEmits / setup 参数，签名是 (event, payload)
const emitted: Array<[string, RangeValue<number> | null]> = [];
const emit = (event: 'change', payload: RangeValue<number> | null) => {
  emitted.push([event, payload]);
};

const props: RangeApiProps<number, CheckProps, InputNumProps> = {
  value: '[1,10)',
  valueType: 'auto',
};
const range = useInputRangeApi<number, CheckProps, InputNumProps>(props, {
  valueComType: () => 'TiInputNum',
  valueToRange: (v) => new NumRange(v),
  emit, // 直接传 emit，内部会以 emit('change', value) 调用；不要包成 (val) => emit('change', val)
  isMatchType: is_number,
  msgPrefix: 'ti-input-num-range',
  defaultValue: 0,
  editFieldType: 'Number',
});

range.clearRange(); // 直接 emit('change', null)
void emitted;
```

### 区间模式（range / value）与单值模式切换

`defaultEditMode` 决定 hook 构造时的初始 `_edit_mode`（缺省 `'range'`），`setEditMode(mode)`
用于运行中切换模式。根据 `use-input-range-api.ts` 的实现，切换时的行为精确如下：

- **先把 `_edit_mode` 置成传入的 `mode`**：切 `'range'` 时只改模式 ref，不发值通知。
- **mode 为 `'value'` 时基于调用时的 `Info` 快照依次做两段独立的 `if`**（注意：第二段判断读的是
  **同一个原 `info` 快照对象**重新 `cloneDeep`，不是第一段改完后的结果）：
  1. `if (info.hasMinValue)` 且 `info.minValue != info.maxValue` → 克隆 `info` 令 `maxValue = minValue`、
     `maxValueIncluded = minValueIncluded`，调 `tryNotifyChange`；
  2. `if (info.hasMaxValue)` 且 `info.minValue != info.maxValue` → 再克隆原 `info` 令
     `minValue = maxValue`、`minValueIncluded = maxValueIncluded`，调 `tryNotifyChange`。
- **因此两端都有值且不相等时，若两次输出都与 `props.value` 不同，会先后发出两次 `change`**。
  下面示例 `props = { value: '[1,10)', defaultEditMode: 'value', valueType: 'array' }`：构造时
  `emitted` 为 `[]`；执行 `setEditMode('range')` 仍为空，再执行 `setEditMode('value')` 后
  `emitted` 深等于 `[[1, 1], [10, 10]]`（第一次发 `max` 跟随 `min` 得 `[1,1]`，第二次基于原区间快照
  发 `min` 跟随 `max` 得 `[10,10]`）。只有一端有值时只可能触发对应的一段分支。

```ts
import { useInputRangeApi, NumRange, is_number } from '@site0/tijs';
import type { CheckProps, InputNumProps, RangeApiProps } from '@site0/tijs';

const props: RangeApiProps<number, CheckProps, InputNumProps> = {
  value: '[1,10)',
  defaultEditMode: 'value', // 初始编辑模式为单值模式；缺省为 'range'
  valueType: 'array',
};
const emitted: unknown[] = [];
const range = useInputRangeApi<number, CheckProps, InputNumProps>(props, {
  valueComType: () => 'TiInputNum',
  valueToRange: (v) => new NumRange(v),
  emit: (_event, val) => { emitted.push(val); },
  isMatchType: is_number,
  msgPrefix: 'ti-input-num-range',
  defaultValue: 0,
  editFieldType: 'Number', // 类型上必填；运行时 open_range_editor 有 'String' 兜底
});

range.setEditMode('range'); // 只切回区间端点编辑模式，不改值
range.setEditMode('value'); // 切到单值模式时会尝试把两端对齐（详见下文注意事项）
void emitted;
```

## 注意事项

- **输出形态由 `OutputValueType` 决定**：选 `'array'` 且区间非法或缺端时返回 `[]`，不是空字符串。
  每次 `tryNotifyChange` 只在结果与当前 `props.value` 深比较不等时才 `emit('change', ...)`；但
  `clearRange()` 不做这个比较，始终发 `null`。
- **两端都清空（或编辑确认时两端 `has` 均为假）会回写 `null`**，而不是空串；接收方要把 `null`
  当作"未设区间"。
- **`isEmpty` 默认路径（未传 `strictIsEmpty`）仍为 `!Info.value.hasMinValue && !Info.value.hasMinValue`**：
  独立 hook 与 `TiInputNumRange` 未传该开关，因此它们只要**没有下界**（即使上界有值，例如 `'(,10]'`）
  就把 `isEmpty` 判为 `true`，`InfoText` 返回占位文案 `Placeholder.value`。
- **`setup.strictIsEmpty` 是 T-INPUT-B 新增的可选参数（缺省 falsy 保持上述 legacy）**：传 `true` 时
  `isEmpty` 改为 `!Info.value.hasMinValue && !Info.value.hasMaxValue`；消费组件 `TiInputDateRange`
  已传入 `strictIsEmpty: true`，所以它的 max-only 区间按非空处理并显示清除按钮。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/range/use-input-range-api.ts` —— 本 hook 实现。
- **相关文档**
  - 对话框与消息键：[range 概述](./range-overview.md)。
  - 消费组件手册：[ti-input-num-range](../../30.components/input/ti-input-num-range.md)、
    [ti-input-date-range](../../30.components/input/ti-input-date-range.md)。
  - 按任务找入口：[任务索引](../../TASK-INDEX.md)。
