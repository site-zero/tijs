---
title: TiInputNumRange 数字区间
keywords: [数字区间, 范围, range, TiInputNumRange, 大小区间, 比较对象, 区间选择]
status: done
---

# TiInputNumRange 数字区间

## 介绍

`TiInputNumRange` 把「最小值 / 最大值（含是否包含边界）」封装成一个输入展示框，点开弹窗编辑，输出区间字符串、数组、比较对象或区间信息对象。
**弹窗有两种编辑模式：默认 `range`（上下界双输入）与 `value`（精确单值输入）；可通过 `defaultEditMode: 'value'` 指定初始模式，弹窗内也有 `TiSwitcher` 切换模式。**
- 组件 `race` 为 `INPUT`，源码目录为 `src/lib/input/num-range/`（区间共享逻辑在 `src/lib/_features/range/`）。
- **只读契约**：`readonly` 为真时组件只渲染只读文本 `<span>`，不渲染编辑与清空链接（无 `a.for-edit` / `a.for-del`），`editRange` 内部也有只读守卫，点击不发 `change`。

## 例子

先给一份最小可用配置，同时给出 schema / `comConf` 的 JSON 形态与 Vue 模板形态（两者配置项等价，Vue 片段附 `@change` 监听入口）：

### JSON 配置

```json
{
  "value": "[1,50]"
}
```

`value: '[1,50]'` 是区间字符串初态（默认未指定 `valueType` 时按值形态推断为字符串区间）。

### Vue 标签调用

```xml
<TiInputNumRange
  :value="'[1,50]'"
  @change="onChange"
/>
```

（Vue 标签片段的 props 绑定与上面的 JSON `comConf` 一一对应；`@change` 为可选事件监听示例。）

## 控件参数

> 机械共享 Props（尺寸、颜色、样式、提示、禁用等横切字段）不在此逐一复制，见 [共享 Props](../../10.concepts/02-common-props.md)。`readonly` 因涉及本组只读契约在本篇「行为」单列。

### 数据

- **`value`（`string | number[] | Vars | RangeInfo | undefined`，默认 `undefined`（组件 `withDefaults(..., {})`））**：当前区间值，形态由 `valueType` 决定（见下）；不传时为空区间状态。
- **`valueType`（`'auto' | 'str' | 'array' | 'obj' | 'info'`（按声明），默认 未显式设置时按输入值推断）**：决定显示与 `change` 载荷结构：`'str'` 区间串（如 `'[1,23]'`）；`'array'` 二元数组；`'obj'` 比较操作符对象（如 `{$gte: 1, $lte: 99}`）；`'info'` 区间信息对象 `{hasMinValue, minValue, minValueIncluded, hasMaxValue, maxValue, maxValueIncluded}`。legacy 边界：`array` 输出在区间无效或缺左/右任一边（`invalid || !left || !right`）时返回 **`[]`**，所以单边区间配 `'array'` 会得到空数组。
- **`valueComType`（声明为泛型 `V`（在 `InputNumRangeProps` 即 `InputNumProps`），**运行时实际消费为组件名字符串**，默认 运行时默认 `'TiInputNum'`）**：声明类型在 `core-type-range.ts:205` 写成 `valueComType?: V`，但 `open-range-editor.ts:28` 执行 `props.valueComType || setup.valueComType()` 并把它交给弹窗内控件的 `comType`（`use-inrange-api.ts:17` 默认返回 `'TiInputNum'`）。声明类型与实际消费存在源码漂移，本任务不改公共类型；要用字符串指定值编辑器需类型断言（见下方 `ts` 示例），一般省略它用默认 `TiInputNum` 即可。
- **`valueComConf`（泛型 `V`（`InputNumProps`），默认 无）**：弹窗内值输入控件真正合并的配置对象：`open-range-editor.ts:39` 用 `_.assign({}, props.valueComConf, conf)` 合并后传给子控件 `comConf`。想改值输入框的 `precision`、`minValue`/`maxValue` 等写在这里。
- **`checkComConf`（泛型 `C`（`CheckProps` 等），默认 无）**：只传给区间两个「包含边界」勾选框（`minValueIncluded` / `maxValueIncluded` 的 `TiCheck`）的配置合并（`open-range-editor.ts:43-44` `checkbox_config` 与 `:138`）。它**不是**「区间校验/比较方式选择控件」配置；弹窗顶部切换 `rangeEditMode` 的 `TiSwitcher` 配置是内部固定的，不受 `checkComConf` 控制。

相关 TypeScript 参考片段（可直接编译）：

```ts
import type { InputNumProps } from '@site0/tijs';

// valueComType 的声明类型是泛型 V（InputNumProps），但运行时 open-range-editor
// 把它当组件名字符串 comType 消费；如确需显式传组件名，可用断言对齐运行时语义：
const runtimeComType = 'TiInputNum' as unknown as InputNumProps;
export const rangeConf = {
  valueComType: runtimeComType,
  valueComConf: { precision: 100 } satisfies InputNumProps,
};
```

### 行为

- **`defaultEditMode`（`'range' | 'value'`，默认 `"range"`）**：初始编辑模式（`core-type-range.ts:203`，初始 `_edit_mode = props.defaultEditMode || 'range'`）。`'range'` 显示 `minValue`/`maxValue` 上下界与包含勾选框；`'value'` 只显示单值字段 `min_max_value`（用于精确值匹配，确认时输出精确值结果）。弹窗内用户可再用 `TiSwitcher` 切换，打开弹窗时 `result.rangeEditMode` 初值取当前模式。
- **`readonly`（`boolean`（`RangeApiProps` 本地布尔字段），默认 `false`（未设））**：只读时只显示文本 `<span>`，无编辑/删除链接，`editRange` 函数内也拦截弹窗打开。
- **dialog（声明未消费）**：`core-type-range.ts:208` 虽声明 `dialog`，但弹窗打开逻辑只读取 `setup.editDialog?.()`（`open-range-editor.ts:237`），而数字区间的 `use-inrange-api.ts` 未提供 `editDialog`——传 `dialog`（标题、尺寸等）**当前不生效**。不要把 `dialog` 与 `valueComConf`（子输入框配置）混淆。
- **isEmpty 的 legacy 误判边界（本组件未开启 strictIsEmpty）**：区间共享 hook `src/lib/_features/range/use-input-range-api.ts:73-77` 在 `setup.strictIsEmpty` 为真时按 `!hasMinValue && !hasMaxValue` 判断空区间，未传时为 legacy 的 `!Info.value.hasMinValue && !Info.value.hasMinValue`（重复判断 `hasMinValue` 两次）。本组件经 `use-inrange-api.ts` 调用共享 hook 时**未传 `strictIsEmpty`**（仅 `TiInputDateRange` 经 `use-daterange-api.ts:26` 传入 `true`），因此本组件与独立 hook 默认仍是 legacy 行为：只有上界、没有下界（如 `{hasMinValue: false, hasMaxValue: true, maxValue: 10}` 配 `valueType: 'info'`）会被误判为空——根节点带 `is-empty` 类、显示占位文本并隐藏 `.for-del` 清空按钮。
- **`autoI18n`（`boolean`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.autoI18n`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。
- **`dialog`（`Omit<AppModalProps, "comType" | "comConf">`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.dialog`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。

### 外观

- **`placeholder`（`string`，默认 无）**：空区间（含上述 `isEmpty` 误判场景）时显示的占位文本。
- **className / style 等外观**：展示态根节点按区间格式化结果与 `type`/状态类渲染；`RangeApiProps` 的 `range` 外观开关以共享 Props 文档为准。

### 回调

- **valueComConf / checkComConf 内的函数**：作为子控件配置的一部分传给 `TiInputNum` 或 `TiCheck`（例如 `onValueChange` 或自定义事件配置是否生效取决于对应子组件自身契约）。

### 嵌套

本组件未向外部提供插槽，展示文本、编辑与清空链接以及弹窗子表单由组件内部生成。

### 事件

- **`change`**（载荷随 `valueType` 变化：`string | number[] | Vars | RangeInfo | null`）：共有三条触发路径：
  1. **弹窗确认且两个边界都取消勾选/取消**：直接 `emit('change', null)`（不经深比较守卫）。
  2. **弹窗确认普通编辑结果**：经 `tryNotifyChange` 与 `props.value` 深比较不等时发出规范化后的区间值。
  3. **点击展示态清空按钮 `a.for-del`**：`clearRange()`（`use-input-range-api.ts:206`）**直接发 `null`，不做相等判断**（`.for-del` 只在非空时渲染）。

## 更多例子

下面逐个对应 `ti-xxx-index.ts` 中的 `exampleProps`（示例名与注册表 `name` 保持一致，JSON 为 `comConf` 原文，Vue 为等价标签写法）。

### i18n:simple（`simple`）

**JSON 配置**

```json
{
  "value": "[1,23]"
}
```

**Vue 标签**

```xml
<TiInputNumRange
  :value="'[1,23]'"
  @change="onChange"
/>
```

### i18n:ti-input-num-range-example-as-info（`as-info`）

**JSON 配置**

```json
{
  "value": {
    "hasMinValue": true,
    "minValue": 1,
    "minValueIncluded": true,
    "hasMaxValue": true,
    "maxValue": 99,
    "maxValueIncluded": true
  },
  "valueType": "info"
}
```

**Vue 标签**

```xml
<TiInputNumRange
  :value="{hasMinValue: true, minValue: 1, minValueIncluded: true, hasMaxValue: true, maxValue: 99, maxValueIncluded: true}"
  value-type="info"
  @change="onChange"
/>
```

输出完整区间信息对象 `valueType: 'info'`，含 `hasMinValue` / `minValueIncluded` 等布尔位。

### i18n:ti-input-num-range-example-as-obj（`as-obj`）

**JSON 配置**

```json
{
  "value": {
    "$gte": 1,
    "$lte": 99
  },
  "valueType": "obj"
}
```

**Vue 标签**

```xml
<TiInputNumRange
  :value="{$gte: 1, $lte: 99}"
  value-type="obj"
  @change="onChange"
/>
```

### i18n:ti-input-num-range-example-as-array（`as-array`）

**JSON 配置**

```json
{
  "value": [
    1,
    99
  ],
  "valueType": "array"
}
```

**Vue 标签**

```xml
<TiInputNumRange
  :value="[1, 99]"
  value-type="array"
  @change="onChange"
/>
```

### i18n:ti-input-num-range-example-mode-value（`mode-value`）

**JSON 配置**

```json
{
  "value": "[1,50]",
  "valueType": "str",
  "defaultEditMode": "value"
}
```

**Vue 标签**

```xml
<TiInputNumRange
  :value="'[1,50]'"
  value-type="str"
  default-edit-mode="value"
  @change="onChange"
/>
```

注册表第 5 个示例（`ti-input-num-range-index.ts:159`）：`defaultEditMode: 'value'` 初始即精确单值编辑模式，`value` 为 `'[1,50]'` 字符串。

## 总结

需要表达「≥a 且 ≤b」「开闭区间」或精确值区间混排时用 `TiInputNumRange`。选择 `valueType` 时留意 `'array'` 在单边区间下输出 `[]`；只用上界的配置会被 `isEmpty` 误判隐藏清空按钮；`dialog` 未接线，`valueComType` 需按运行时组件名理解（声明类型仍是 `V`）。

## 延伸阅读

- **源码入口**
  - `src/lib/input/num-range/ti-input-num-range-index.ts` —— 注册表信息与示例配置。
  - `src/lib/input/num-range/inrange-types.ts` —— `InputNumRangeProps`、`InputNumRangeEmitter`。
  - `src/lib/input/num-range/TiInputNumRange.vue` —— 视图与弹窗接线。
  - `src/lib/input/num-range/use-inrange-api.ts` —— 区间值四种形态互转。
  - `src/lib/_features/range/use-input-range-api.ts` —— 区间公共 hook。
- **相关文档**
  - 区间 API 与输出规范化机制：[use-input-range-api](../../40.features/range/use-input-range-api.md)。
  - 区间模型与概念总览：[range-overview](../../40.features/range/range-overview.md)。
  - 单值数字输入控件（弹窗内默认编辑器）：[ti-input-num](ti-input-num.md)。
  - 共享 Props：[02-common-props.md](../../10.concepts/02-common-props.md)。
