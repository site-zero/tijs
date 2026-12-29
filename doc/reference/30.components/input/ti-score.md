---
title: TiScore 评分条
keywords: [评分, 星级, score, TiScore, 星级评分, 半星, INPUT]
status: done
---

# TiScore 评分条

## 介绍

`TiScore` 是输入类（`INPUT`）的星级评分条：一排星星，点击某颗星即把分值换算成对应数值
写回。分值区间与星星数量解耦——满分是 10 分也可以只画 5 颗星（每颗代表 2 分），画 10 颗
也行。支持半星。

使用时需要注意：

- **legacy 展示比例只封上限、不按 `minValue` 归一**：`PercentValue` 为 `maxValue < value ? 1 : Num.precise(value / maxValue, 2)`（`value` 解构默认 `0`、`maxValue` 默认 `10`）。低于 `minValue`（甚至负值）不会抬高到下限，只会显示更少或全空星；高于 `maxValue` 封顶 100%。星星数 `stars` 未传时由 hook 内 `?? 5` 兜底为 5。
- **legacy 点击公式**：先按点击位置得 `n`（非半星 `n = _index + 1`；半星模式左半 `n = _index + 0.5`、右半 `n = _index + 1`，中点由 `Rects.createBy($li).x` 判定），再算 `p = Math.min(1, n / stars)`、`v = Math.max(minValue, p * maxValue)`；非半星再执行 `Math.ceil(v)`。所以非零 `minValue` 下前几颗星可能都被 `Math.max` 钳到同一个 `minValue`，并不是「区间均分」。
- **legacy 清零条件（保持原样）**：非半星且 `star_val === 1`（当前星标为满 1 颗）时点第 0 颗，直接 `emit('change', 0)`——**即使 `minValue = 40` 也发 `0`**；半星分支要求 `star_val === 0.5 && n < 0.5`，但左半星 `n` 最小就是 `0.5`，`n < 0.5` **恒为假**，因此半星清零分支永远不会触发。
- **新用户可选线性区间模式**：传 `rangeLinear: true`（默认 `false`）启用按 `[minValue, maxValue]` 归一的展示比例与点击线性映射、双向 clamp，且不执行上述 `Math.ceil` 与清零特判（详见「行为」与「模式对照」）。
- 星星颜色由 `starColorType`（状态色）控制，描边颜色由 `starBorderColorType` 单独控制。
- **源码现状（未修复，使用前注意）**：`TiScore.vue` 的 `withDefaults` 把默认值键写成了
  `starts`、`allowHalfStart`，与类型声明的 `stars`、`allowHalf` 不对应。`stars` 在
  `use-score-api.ts` 内有 `?? 5` 兜底，默认 5 颗星仍生效；`allowHalf` 没有兜底，未显式传
  `allowHalf: true` 时运行时为假值，**半星默认实际关闭**。此处为源码缺陷，文档不替它补默认值。

源码目录：`src/lib/input/score/`。

## 例子

### JSON 配置

```json
{
  "value": 6.8
}
```

### Vue 标签调用

```xml
<TiScore :value="6.8" @change="onChange" />
```

## 控件参数

### 数据

- **`value`（`number`，公式解构默认 `0`）**：当前分值。legacy 展示不会把它钳到 `minValue`；`rangeLinear: true` 时展示比例按 `[minValue, maxValue]` 双向截断。
- **`minValue`（`number`，默认 `0`）**：分值下限（点击 `Math.max(minValue, ...)` 或 `rangeLinear` 区间下界）。
- **`maxValue`（`number`，默认 `10`）**：分值上限。
- **`stars`（`number`，运行时兜底为 `5`）**：用几颗星表示满分。

### 行为

- **`allowHalf`（`boolean`，类型注释为默认 `true`；当前运行时未兜底，不显式传值即为假）**：展示与取值时是否允许半星。受上文 `withDefaults` 错键现状说明影响；legacy 半星清零分支因 `n < 0.5` 恒假不可达。
- **`rangeLinear`（`boolean`，默认关闭 / falsy）**：开启后启用区间线性语义：
  - 展示比例：`maxValue <= minValue` 时返回 `0`；否则 `clamped = Math.min(maxValue, Math.max(minValue, value))`，比例 `(clamped - minValue) / (maxValue - minValue)`（不做 `Num.precise` 截断，星形内部的 `Num.round` 与满/半星划分两模式共用）。
  - 点击取值：按相同 `n`、`p = Math.min(1, n / stars)` 计算 `lv = minValue + p * (maxValue - minValue)` 并 clamp 到 `[minValue, maxValue]`，**不做 `Math.ceil`，也不走 legacy 清零分支**，因此 `change` 载荷恒落在 `[minValue, maxValue]` 内；`lv !== props.value` 才 emit。
  - 退化边界 `maxValue <= minValue`：若 `props.value !== minValue` 则 emit 一次 `minValue` 后返回（相等则不 emit）。

### 外观

- **`starFontSize`（`AspectSizeInput`，无默认值）**：星星字号分级。
- **`starGap`（`AspectSizeInput`，无默认值）**：星星间距分级。
- **`starItemPadding`（`AspectSizeInput`，无默认值）**：单个星星的内边距分级。
- **`starColorType`（`LogicType`，无默认值）**：星星填充状态色。
- **`starColorSuffix`（`LogicColorSuffix | null`，无默认值）**：填充色的后缀变体。
- **`starBorderColorType`（`LogicType`，无默认值）**：星星描边状态色。
- **`starBorderColorSuffix`（`LogicColorSuffix | null`，无默认值）**：描边色的后缀变体。
- **`starStyle` / `starIconStyle`（`Vars`，无默认值）**：整颗星 / 星图标的内联样式。

### 回调

本组件无此组参数。

### 嵌套

本组件未提供插槽，星星由组件内部按 `value` 换算渲染。

### 事件

- **`change`**：载荷为 `number`（`ScoreEmitter` 为 `(event: 'change', value: number) => void`）。点击星星时按公式换算：legacy 普通分支仅 `v !== props.value` 时发出（清零分支直接 emit `0`）；`rangeLinear` 分支发出前也做相等跳过，载荷保证在 `[minValue, maxValue]` 内（含退化边界回落的 `minValue`）。

> 本组件同时继承 `CommonProps`（`className`、`style`），字段含义见
> [共享 Props](../../10.concepts/02-common-props.md)。

## 更多例子

以下示例与注册表 `exampleProps` 一一对应。

### 简单评分（`simple`）

**JSON 配置**

```json
{
  "value": 6.8
}
```

**Vue 标签**

```xml
<TiScore :value="6.8" />
```

### 允许半星（`allow-half`）

**JSON 配置**

```json
{
  "value": 2.4,
  "allowHalf": true,
  "starColorType": "success"
}
```

**Vue 标签**

```xml
<TiScore :value="2.4" :allow-half="true" star-color-type="success" />
```

### 定制范围（`in-scope`）

**JSON 配置**

```json
{
  "value": 70,
  "allowHalf": true,
  "minValue": 40,
  "maxValue": 100,
  "starColorType": "info",
  "starColorSuffix": "r",
  "starBorderColorType": "info"
}
```

**Vue 标签**

```xml
<TiScore
  :value="70"
  :allow-half="true"
  :min-value="40"
  :max-value="100"
  star-color-type="info"
  star-color-suffix="r"
  star-border-color-type="info"
/>
```

### 10 星（`10stars`）

**JSON 配置**

```json
{
  "value": 70,
  "allowHalf": false,
  "maxValue": 100,
  "stars": 10,
  "starFontSize": "t"
}
```

**Vue 标签**

```xml
<TiScore
  :value="70"
  :allow-half="false"
  :max-value="100"
  :stars="10"
  star-font-size="t"
/>
```

## 总结

## 模式对照

**非零下限的线性区间对照（`rangeLinear: true`）**

```json
{
  "value": 40,
  "minValue": 40,
  "maxValue": 100,
  "stars": 5,
  "rangeLinear": true
}
```

```xml
<TiScore :value="40" :min-value="40" :max-value="100" :stars="5" :range-linear="true" @change="onChange" />
```

这组参数下展示比例为 `(40 - 40) / (100 - 40) = 0`，画 0 颗满星（全空）；点第 1 颗整星 `n = 1, p = 0.2`，`lv = 40 + 0.2 * 60 = 52`，发出 `52`；若加 `allowHalf: true` 点第 1 颗左半（`n = 0.5, p = 0.1`）发出 `46`；点最后一颗右端发出 `100`。对照同区间 legacy 行为：`value: 20` 时点第 1 颗会命中清零特判发出 `0`，`value: 40` 时初始反而画出 2 颗满星（legacy 比例 `40/100`）。

## 总结

`TiScore` 适合评价、满意度、打分类录入；需要 0~100 的滑杆式打分时它并不顺手，应改用数字
输入或滑杆控件。默认（legacy）保持 `value / maxValue` 展示比例与 `Math.max(minValue, p*maxValue)`、清零发 `0` 的既有行为以兼容旧消费者；需要非零 `minValue` 下真正按 `[minValue, maxValue]` 均分与双向 clamp 时，显式传 `rangeLinear: true`。

## 延伸阅读

- **源码入口**
  - `src/lib/input/score/ti-score-index.ts` —— 注册表信息与示例配置。
  - `src/lib/input/score/ti-score-types.ts` —— `ScoreProps`、`ScoreEmitter`、
    `ScoreStars`。
  - `src/lib/input/score/TiScore.vue` —— 星星列表视图。
  - `src/lib/input/score/use-score-api.ts` —— 分值到满 / 半 / 空星的换算与点击处理。
- **相关文档**
  - 状态色与尺度变量：[样式系统](../../10.concepts/05-style-system.md)。
  - 共享 Props：[共享 Props](../../10.concepts/02-common-props.md)。
