---
title: range 区间编辑对话框与消息键
keywords: [range, open_range_editor, get_range_info_msg_key, RangeInfo, RangeInfoMsgKey, 区间对话框, eq ne gtlt gte lte, RangeApiProps]
status: draft
---

# `range/` 区间编辑对话框与消息键

## 解决什么问题

[use-input-range-api](./use-input-range-api.md) 负责把任意值解析成区间、算出展示文案；
真正"弹出一个表单让用户改上下界与是否包含端点"这件事，以及"当前区间该用哪句国际化文案"
的判断，不在那个 hook 里，而在本目录的另外两个模块里。它们合起来让所有区间控件共用同一套
编辑对话框布局与同一套文案键命名，不用每个控件各画一遍表单。

## 编辑对话框的两种模式（先选型）

区间编辑对话框内部是一张 `TiForm`（`open-range-editor.ts` 构建）。第一行是 `rangeEditMode`
模式的 `TiSwitcher` 切换开关，选项为 `'range'`（双端区间）与 `'value'`（精确单值），开关文案
受 `msgPrefix` 下的 `i18n:<prefix>-mode-as-range` 与 `i18n:<prefix>-mode-as-value` 语言键控制：

- **`'range'` 模式（双端区间）**：显示 `min`（`minValue` 录入控件 + `minValueIncluded` 复选框）
  与 `max`（`maxValue` 录入控件 + `maxValueIncluded` 复选框）两组，两组字段的可见性由
  `visible: { rangeEditMode: 'range' }` 控制。
- **`'value'` 模式（精确单值）**：只显示单个精确值字段 `min_max_value`（字段 `type` 取
  `setup.editFieldType`，`comType` 取 `props.valueComType || setup.valueComType()`），
  可见性为 `visible: { rangeEditMode: 'value' }`。
  - `min_max_value` 的 `linkFields` 在用户改动它时，把 `minValue`、`maxValue` 同步成该值、
    `hasMinValue` / `hasMaxValue` 置 `true`、两端 `included` 都置 `true`（若清空成 nil 则改用
    `defaultValue` 同步）。
  - 对话框里的 `rangeEditMode` 开关**本身没有挂 `linkFields`**；`minValue` / `maxValue` 各自
    输入时的 `linkFields` 负责同步 `min_max_value` 与对应 `hasXxxValue`（如实按源码理解：
    单值字段的改动会同步两端，开关本身的切换不做额外字段联动）。
- **默认进入模式与确认/取消**：
  - 初始 `result` 里 `rangeEditMode` 来自 `setup.getRangeEditMode()`（在 `useInputRangeApi` 内
    就是 `_edit_mode.value`，初值取 `props.defaultEditMode || 'range'`）；`min_max_value` 初值取
    `info.minValue ?? info.maxValue ?? defaultValue`。
  - 用户确认后按 `minValue` / `maxValue` 是否为 nil 重算 `hasMinValue` / `hasMaxValue` 并返回
    更新后的区间信息（`toRangeInfo`），取消返回 `undefined`。

## 对外导出

先说明导出边界：`range/index.ts` barrel **只** `export * from './use-input-range-api'`。
`open_range_editor` 与 `get_range_info_msg_key` 分别是各自文件里的命名导出，由
`use-input-range-api.ts` 内部以相对路径引用，**不从 barrel 或 `'@site0/tijs'` 根包导出**；
`RangeInfoMsgKey` 类型则在包根类型导出中可用。普通业务代码通过 `useInputRangeApi` 间接使用它们即可。

- **`open_range_editor(props, info, setup): Promise<RangeInfo<T> | undefined>`**
  （`open-range-editor.ts`）—— 打开区间编辑对话框。内部用 `openAppModal` 挂一个 `TiForm`，
  对话框标题使用 `i18n:<prefix>-expt-<msgKey>` 和 `i18n:<prefix>-scope` 等语言键拼出期望值与区间
  描述；表单第一行是 `rangeEditMode` 模式开关，下面按模式显隐 `'range'` 双端组或 `'value'` 单值字段
  `min_max_value`（见上节）。`linkFields` 在端值/单值变化时同步 `min_max_value`、`hasXxxValue`
  与端点包含标志。用户取消返回 `undefined`，确认返回更新后的区间信息（按 `minValue`/`maxValue`
  是否为 nil 重算 `hasMinValue` / `hasMaxValue`）。
- **`get_range_info_msg_key(info): RangeInfoMsgKey`**（`range-msg-key.ts`）—— 纯函数：按
  `minValue`/`maxValue` 是否为 nil 重新推导是否有端值（**忽略传入的 `hasMinValue`/`hasMaxValue`**），
  返回消息键供拼文案。取值规则：
  - **两端都有值**（`minValue`/`maxValue` 非 nil）且相等（`===`）：
    - 双闭（两端 `included` 均真）→ `'eq'`；双开（均假）→ `'ne'`；
    - 混合开闭继续按下面不等分支走：`minValueIncluded` 为真（`min: true, max: false`）返回
      `'gtelt'`，`maxValueIncluded` 为真（`min: false, max: true`）返回 `'gtlte'`。
  - **两端都有值且不等**：双闭 `'gtelte'`、左闭右开（`min` 含、`max` 不含）`'gtelt'`、
    左开右闭（`min` 不含、`max` 含）`'gtlte'`、双开 `'gtlt'`。（源码先判 `minValueIncluded` 再判
    `maxValueIncluded`，两端不等时两分支互斥，顺序不影响结果。）
  - **只有下界**：`included` 真为 `'gte'`、假为 `'gt'`；**只有上界**：`included` 真为 `'lte'`、
    假为 `'lt'`；**都没有**：`'NA'`。
  - `RangeInfoMsgKey` 就是上述 **11 个字面量**的联合类型（完整清单见下方代码块）：

```ts
import type { RangeInfoMsgKey } from '@site0/tijs';

// RangeInfoMsgKey 联合类型的全部 11 个字面量（含混合开闭相等端点落入的 gtelt / gtlte）
export const ALL_RANGE_MSG_KEYS: RangeInfoMsgKey[] = [
  'eq', 'ne', 'gtelte', 'gtlte', 'gtelt', 'gtlt',
  'gte', 'gt', 'lte', 'lt', 'NA',
];
```

## 模块职责分组

```text
use-input-range-api.ts  ──editRange()──▶  open_range_editor.ts
                                              │ 构造 TiForm 对话框（range / value 模式）
                                              │ 调用 get_range_info_msg_key
                                              ▼
                                        range-msg-key.ts
                                          返回 11 种 RangeInfoMsgKey
```

- **`open-range-editor.ts`**：对话框布局、`valueComConf / checkComConf` 合并、`msgPrefix`
  经 `_.kebabCase` 后拼 `i18n:<prefix>-...` 文案键，以及模式切换与端点同步的 `linkFields`。
- **`range-msg-key.ts`**：纯函数，只做区间形态 → 消息键的映射，不碰 UI。

## 配合使用

- **被 `useInputRangeApi` 调用**：`editRange()` 用 `open_range_editor` 弹框（并把内部
  `() => _edit_mode.value` 作为 `setup.getRangeEditMode()` 注入）；`InfoText` 用
  `get_range_info_msg_key` 取键后拼 `i18n:<kebabCase(msgPrefix)>-info-<msgKey>`。
- **被区间控件消费**：`TiInputNumRange`、`TiInputDateRange` 的内部 api（`use-inrange-api.ts`、
  `use-daterange-api.ts`）经由 `useInputRangeApi` 间接使用本目录。

## 注意事项

- **对话框文案键带 `msgPrefix`**：除区间信息展示用的 `<prefix>-info-<msgKey>`（`msgPrefix` 经
  kebab-case 后拼接）外，业务还需为对话框提供 `<prefix>-expt-<msgKey>`、`<prefix>-scope`、
  `<prefix>-mode-as-range`、`<prefix>-mode-as-value` 以及最小/最大值与包含端点相关的语言键，
  以 `open-range-editor.ts` 中实际拼接的键名为准；缺失时展示原文 key。
- **`get_range_info_msg_key` 会按 `minValue/maxValue` 是否为 nil 重新推导 `hasXxxValue`**，
  传入的 `hasMinValue/hasMaxValue` 字段不参与判断。
- **`index.ts` 当前没有 barrel 导出这两个内部模块**：业务代码不要从包根或 barrel 导入它们，
  通过 `useInputRangeApi` 使用对话框与文案能力即可。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/range/open-range-editor.ts` —— 编辑对话框。
  - `src/lib/_features/range/range-msg-key.ts` —— 消息键映射。
  - `src/lib/_features/range/index.ts` —— 当前 barrel。
- **相关文档**
  - 上层 hook：[use-input-range-api](./use-input-range-api.md)。
  - 消费组件：[ti-input-num-range](../../30.components/input/ti-input-num-range.md)、
    [ti-input-date-range](../../30.components/input/ti-input-date-range.md)。
  - 按任务找入口：[任务索引](../../TASK-INDEX.md)。
