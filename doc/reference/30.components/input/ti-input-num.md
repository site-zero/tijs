---
title: TiInputNum 数字输入框
keywords: [数字输入, number, TiInputNum, 金额格式化, 千分位, 数字分段, 精度]
status: done
---

# TiInputNum 数字输入框

## 介绍

`TiInputNum` 基于**原生 `<input type="text" class="part-input">`** 实现「千分位/分段格式化 + 提交时数值化、精度处理与上下界夹取」，适合金额、数量输入。
不再内嵌 `TiInput`（box3），而是自带统一边框容器 `.part-main`（输入框、步进按钮与滑杆在同一个外框里一体化呈现），输入文字默认使用 `$f_fixed` 等宽字体。
它支持 `mode` 三种形态：默认普通输入（`input`）、步进按钮（`spin`，可放右侧上下或首尾左右）和滑杆（`slider`，纵向浮动在输入框右侧，横向内嵌贴底）。
**普通录入前并不限制只能打数字：它内部是文本输入框，数字过滤发生在提交瞬间；默认 `precision: 0` 在 `Num.round` 中是「原样返回、不取整」。**
- 组件 `race` 为 `INPUT`，源码目录为 `src/lib/input/num/`。
- 只读时原生输入框 `readOnly`，`change` 提交被拦截并恢复原值，清除图标、步进按钮与滑杆均不改值；外部受控 `value` 更新仍刷新显示。

## 例子

先给一份最小可用配置，同时给出 schema / `comConf` 的 JSON 形态与 Vue 模板形态（两者配置项等价，Vue 片段附 `@change` 监听入口）：

### JSON 配置

```json
{
  "value": 500.32,
  "precision": 100
}
```

`precision: 100` 是**精度倍率**（保留两位小数），不是「100 位小数」；初值显示会按分隔规则格式化，提交值默认是数值类型。

### Vue 标签调用

```xml
<TiInputNum
  :value="500.32"
  :precision="100"
  @change="onChange"
/>
```

（Vue 标签片段的 props 绑定与上面的 JSON `comConf` 一一对应；`@change` 为可选事件监听示例。）

## 控件参数

> 机械共享 Props（尺寸、颜色、样式、提示、禁用等横切字段）不在此逐一复制，见 [共享 Props](../../10.concepts/02-common-props.md)。`readonly` 因涉及本组只读契约在本篇「行为」单列。

### 数据

- **`value`（`number | string`，默认 `null`）**：当前值。显示层按 `partSep` / `partWidth` / `partTo` / `decimalPlaces` 等做千分位与分段格式化；提交层输出类型由 `valueType` 决定。与字符串初值/数值初值的显示格式化区别开：初值 `'4008 - ...'` 是分好段的展示初态。
- **`valueType`（`'auto' | 'num' | 'str' | 'fixed' | string`，默认 `"auto"`（可经全局 env 默认配置覆盖））**：`valueType` 经 `tiGetDefaultComPropValue(COM_TYPES.InputNum, 'ValueType', 'auto')` 读取，可被全局 env 覆盖。`'auto'` 下 `props.value` 为非空字符串走 `'str'`（输出字符串），否则走 `'num'`（输出数值，实测初值 `'12'` 输入 `'34'` 发出字符串 `'34'` 因为初值是字符串 `'12'` 触发 str 模式）。`'fixed'` 在 `decimalPlaces > 0` 时返回 `v.toFixed(decimalPlaces)` 字符串。
- **`options`（`InputBoxProps['options']`，默认 无（声明了但未透传））**：`ti-input-num-types.ts:23` 从 `InputBoxProps` Pick 了 `options`，但 `TiInputNum.vue:139` 起的内部 `<TiInput>` 模板没有绑定 `options`：配置后不会建立字典候选、点开无 `.part-options`（0 个），本篇不支持数字字典下拉候选。
- **`padStart`（`number`，默认 无（未设默认））**：左填充目标宽度：显示格式化后若 `props.padStart` 为真，执行 `_.padStart(re, props.padStart, props.padChar || '0')`（`TiInputNum.vue:73-76`）。只作用于显示文本，提交前仍按去分隔符与数值化链处理。
- **`padChar`（`string`，默认 `'0'`（源码 `props.padChar || '0'`））**：`padStart` 的填充占位字符，默认补 `'0'`；`padStart` 未配置时单独传 `padChar` 不触发填充。
- **`precision`（`number`，默认 `0`）**：`Num.round(v, precision)` 的第二个参数（`src/core/num/num-util.ts:98`）：为 `0` 时**原样返回不取整**（`'2.5678'` 提交仍为 `2.5678`）；为 `1` 时四舍五入到个位（发 `3`）；其他值按倍率四舍五入（`100` → `Math.round(n*100)/100`，`'2.5678'` 发 `2.57`）。
- **`decimalPlaces`（`number`，默认 `0`）**：显示小数位数，并在 `valueType: 'fixed'` 且 `decimalPlaces > 0` 时调用 `v.toFixed(decimalPlaces)`。注意 legacy 细节：fixed 分支用的是 **未 round 的原数值 `v`**（`TiInputNum.vue:111`）而不是 round 后的 `v2`——实测 `precision: 10, decimalPlaces: 2` 输入 `'3.4567'` 发出 `'3.46'`（不是 `'3.50'`）。
- **`minValue` / `maxValue`（`number`，默认 无）**：提交时在数值转换与 round **之后**做的最小/最大值夹取（如 `maxValue: 50` 输 `'88'` 发 `50`）。
- **`partSep` / `partWidth` / `partTo`（`string` / `number` / `'left' | 'right'`，默认 `","` / `3` / `"left"`）**：千分位分隔符、每段位数与分隔方向（用于显示格式化与提交前去分隔符）。提交前会把文本中的 `partSep` 全部去掉再转数，所以字符串分段初值（如 `'4008 - ...'`）不会把分隔符带进数值。

### 行为

- **`readonly`（`boolean`，默认 无（假值））**：原生输入框 `readOnly`；`onNativeChange` 在只读时恢复显示不 emit；`useBoxPrefixSuffix` 拦截清除图标；步进按钮与滑杆 `:disabled`。
- **`autoSelect`（`boolean`，默认 `true`）**：原生输入框 `focus` 且非只读时调用 `select()` 自动选中全文。
- **提交转换边界（非数字与空值）**：提交链为：trim → 空串直接发 `null` → 移除 `partSep` → `(str as any) * 1` 数值化 → `Num.round` → `minValue`/`maxValue` 夹取 → 按 `valueType` 包装（`num` 或 `auto` 数值模式直接发数；`str` 用模板串 `${v2}`）。**非数字输入（如 `'abc'`）没有拒绝分支**：`num` 模式发数值 `NaN`（`Number.isNaN` 为真），`str` 模式发字符串 `'NaN'`；表单业务请自行判 `Number.isNaN`。输入过程 `@input` 仅同步内部文本，原生 `change`（失焦/Enter）时才格式化并 emit。
- **`autoFocus`（`boolean`，默认 无）**：`onMounted` 时若 `props.autoFocus` 为真则聚焦原生输入框。
- **`autoI18n`（`boolean`，默认 未设默认（`undefined`））**：类型链继承声明字段；改为原生 `<input>` 后未消费，`placeholder` 原样显示（如需翻译由调用方传入前处理）。
- **`mode`（`InputNumMode`，即 `'input' | 'spin' | 'slider'`，默认 `'input'`）**：录入模式：
  - `'input'`：普通文本输入模式，行为与原有契约完全一致。
  - `'spin'`：按 `stepPlacement` 在 `.part-main` 内部渲染步进按钮（见下）。点击一次按 `step` 增减；组件内按 `ArrowUp` / `ArrowDown` 也可步进（`input` 普通模式不拦截方向键）。
    结果先按 `minValue` / `maxValue` 夹取，再按 `precision`（非 0 时 `Num.round`；为 0 时按 `step` 的小数位数四舍五入，
    避免 `0.1+0.2` 浮点长尾）处理并更新显示，按 `valueType` 输出 `change`；夹取后数值与当前输入值相同（如已到上界）时不重复 emit。
    `readonly` 时按钮禁用、键盘步进忽略。所有内部按钮强制 `appearance: none; border-radius: 0`（覆盖全局 `button` 的圆角与背景），
    圆角只由最外层输入框容器承担，内部上下或左右分隔均为 1px 直线。
  - `'slider'`：输入行 `.part-main` 外再包一层统一外框（根节点 `.ti-input-num.mode-slider` 持边框），按 `sliderOrientation`
    放置 `<input type="range" class="part-slider">`（纵向聚焦后浮动停靠，横向始终内嵌在输入行底部）。
    滑杆 `:min="minValue ?? 0"`、`:max="maxValue ?? 100"`、`:step="StepValue"`（正数 `step`，否则 `1`）；拖动触发 `input` 事件即按
    `step`/`precision`/`minValue`/`maxValue` 提交并刷新输入框显示，`readonly` 时滑杆 `:disabled`。可通过模板 ref 调用
    `applyStep(dir)`（`dir` 为 `1` 或 `-1`）触发一次步进，或调用 `refreshDisplay()` 强制用当前 `props.value` 重算并回写
    原生输入框文本（同步写 `input.value`，不受 Vue 同值跳过影响）。
- **`stepPlacement`（`InputNumStepPlacement`，即 `'left' | 'right' | 'ends'`，默认 `'right'`）**：仅 `mode="spin"` 生效，三种模式互斥只渲染对应按钮组：
  - `'right'`：在输入框右侧渲染上下排列的 `.part-spin.is-right` 按钮列（`.part-step.is-up` 增、`.part-step.is-down` 减），左侧带 `1px` 分隔竖线。
  - `'left'`：在输入框最左侧渲染上下排列的 `.part-spin.is-left` 按钮列，右侧带 `1px` 分隔竖线（与输入文本隔开）。
  - `'ends'`：在原生输入框前放减按钮 `.part-step-btn.is-dec`（`fa-minus` 图标，右侧 `1px` 分隔线），后放加按钮 `.part-step-btn.is-inc`
    （`fa-plus` 图标，左侧 `1px` 分隔线），形成输入框左侧减、右侧加的首尾步进器。
- **`sliderOrientation`（`InputNumSliderOrientation`，即 `'vertical' | 'horizontal'`，默认 `'vertical'`）**：仅 `mode="slider"` 生效：
  - `'vertical'`：**仅聚焦时显示**（根组件监听 `focusin`/`focusout` 维护内部焦点态；未聚焦不渲染滑杆）。显示时通过 `useDocking`
    根据控件在窗口中的位置自动停靠到右侧（`position: fixed; left: rect.right + 4px`，带细边框胶囊底与轻阴影，不占文档流高度）：
    - 控件在窗口上半部（`genDockingStyle()` 返回含 `top`）→ 滑杆**上沿与控件上沿对齐**（`top = rect.top`），向下展开。
    - 控件在窗口下半部（返回含 `bottom`）→ 滑杆**下沿与控件下沿对齐**（`bottom = window.innerHeight - rect.bottom`），向上展开。
    - 焦点从文本框移到滑杆自身（`relatedTarget` 仍在组件根内）时保持打开；焦点移出组件、按 `Escape` 时关闭，并监听窗口 `resize`/`scroll` 刷新位置。
    - CSS `writing-mode: vertical-lr; direction: rtl`（上高下低），高度由内联样式取 `sliderHeight`；外层 `.part-slider-wrap` 内边距 `1em 0.6em`（上下头尾各留 `1em` 空白）。
  - `'horizontal'`：横向滑杆**始终显示**、在输入行底部正常文档流内嵌（不浮动），`.part-slider-wrap` 高 `1.5em`、顶部 1px 细分隔线、左右内边距 `0.8em`，滑杆宽 `100%`、
    CSS `writing-mode: horizontal-tb`（默认横向），不内联 `sliderHeight` 高度。

### 外观

- **`align`（`string`，默认 `"right"`）**：输入框文本对齐方向，数字默认右对齐。
- **`step`（`number`，默认 `1`）**：`spin` 与 `slider` 模式的步长；非正数或非有限值回退按 `1` 处理。`slider` 的 `input[type=range]` `:step` 也使用该值。
- **`sliderHeight`（`number | string`，默认 `120`）**：`slider` 且 `sliderOrientation="vertical"` 时纵向滑杆的高度；数字按 px 转为像素值（如 `120` → `'120px'`），字符串原样作为 CSS 长度（如 `'10rem'`）。横向滑杆忽略该字段。
- **inheritAttrs 与根节点**：组件 `inheritAttrs: false`，根节点为 `<div class="ti-input-num">`（合并 `$attrs.class`、`props.className`、模式/焦点/只读状态类与 `makeBoxAspectStyle` 计算的 CSS 变量/`style`/`width`）。内部结构为 `.part-main`（可选 `.is-dec` 按钮、`.icon-part.at-prefix`、原生 `input.part-input`、`.icon-part.at-suffix`、可选 `.is-inc` 按钮或 `.part-spin`）+ 可选 `.part-slider-wrap`；**不再渲染 `.ti-input-box`**。
- **`hideBorder`（`boolean`，默认 无）**：为真时 `.part-main` 及 `mode-slider` 根外框边框色设为透明（保留 1px 占位不跳动）。
- **`inputStyle`（`Vars`，默认 无）**：合并到原生 `<input class="part-input">` 的内联 `:style`。
- **`width`（`string`，默认 无）**：经 `makeBoxAspectStyle` 写入根节点 `style.width`；原生输入框 `.part-input` 以 `width: 100%` 自适应输入行宽度。
- **`prefixIcon` / `prefixHoverIcon` / `suffixIcon` / `suffixHoverIcon`（`IconInput | null`）**：交给 box3 的 `useBoxPrefixSuffix` 生成 `.icon-part.at-prefix` / `.at-suffix` 图标节点（`v-html` 输出图标 HTML），支持 hover 切换图标与旋转动画样式。
- **`prefixIconFor` / `suffixIconFor`**（`BoxIconFor`，默认 无）：支持 `'clear'`（即使不传 `prefixIcon` 也会显示默认清除图标；非只读点击清空 `_input_val` 并 emit `change(null)`，只读不响应）、`'copy'`、`'open'`、`'load-options'`（本组件无字典，空操作）、`'click'`（触发对应组件事件）或自定义处理函数。
- **`boxFontSize` / `boxPadding` / `boxRadius`（`AspectSize`）**：支持 `BoxAspectProps` 全套尺寸外观字段，经 `makeBoxAspectStyle` 分别写入根节点 `--box-fontsz` / `--box-padding` / `--box-radius` CSS 变量（`boxPadding` 默认 `--ti-box-pad-m`，`boxRadius: 'none'` 对应 `--ti-measure-r-none` = `0`）。
- **`BoxAspectProps` 支持一览**：`className`/`style`/`width`/`hideBorder`/`inputStyle`/`partMainStyle`/`mainBodyStyle`/`align`/`boxFontSize`/`boxPadding`/`boxRadius`/`type`/`flexAuto` 均已实际接线消费（`tipListMinWidth`/`tipListWidth` 因本组件无字典下拉提示框而不适用）。其中 `align` 写入 `--box-align` 控制输入文字对齐。
- **`flexAuto`（`boolean`，默认 `true`）**：根节点加 `.flex-auto`（`flex: 1 1 auto`）或 `flex: 0 1 auto`，与 box3 一致。
- **`mainBodyStyle` / `partMainStyle`（`Vars`）**：合并到内部 `.part-main` 行容器的内联 `:style`（`mainBodyStyle` 在前、`partMainStyle` 在后）；`hideBorder` 为真时再写入 `border: 0px; borderRadius: 0px`。
- **`align`（`CssAlignment`，默认 `'right'`）**：写入 `--box-align`，原生 `.part-input` `text-align: var(--box-align)`。
- **随字号自然跟随（纯 `em` 尺寸链）**：根节点 `font-size: var(--box-fontsz)`（`--box-fontsz` 默认 `inherit`，跟随环境字号或 `boxFontSize`）。按钮与滑杆内部元素统一用纯 `em` 而非 `calc(var(--box-fontsz) * ...)`，避免自定义属性值为 `inherit` 时乘法 `calc` 失效退化为默认宽度：
  - 步进按钮列 `.part-spin` 宽 `1.8em`、箭头字号 `0.85em`；首尾加减按钮 `.part-step-btn` 宽 `2.8em`（`font-size: inherit`），内部图标缩小为 `0.65em`；前后缀图标为 `1.1em`。
  - 横向滑杆槽容器高 `1.5em`、左右内边距 `0.8em`；纵向浮动容器内边距 `1em 0.6em`（上下头尾各 `1em`，约 `14px` 留白，滑柄到极端值也不局促）；滑钮直径统一 `--thumb-d: 1.333em`，滑杆元素 `font-size: inherit`。
- **滑杆视觉与动效**：`<input type="range">` 使用 `appearance: none` 自定义绘制，原生轨道透明只负责滑钮与交互；轨道外观由 `.part-range` 内的独立 `.part-track`（含 `.part-track-fill` 进度色带与 `::after` 凹槽光影层）绘制：
  - **进度色带（已滑过区域着色）**：按 `(当前值 - minValue) / (maxValue - minValue)` 计算 `--fill-p`（写入 `.part-range` 内联样式，范围 `0..1`，随拖动实时更新，不依赖外部回写 `value`）。已滑过部分填充 `--ti-color-primary` 主题色，未触及部分保持 `--ti-color-border-thin` 槽底：横向自左向右（`direction: ltr`）、纵向自下向上（对应 `direction: rtl` 的上高下低）填满至滑钮中心，长度公式为 `(100% - var(--thumb-d)) * var(--fill-p) + var(--thumb-d) / 2`（补偿滑钮两端半径内缩，色带边缘精确停在滑钮中心下方）。
  - **横向轨道**：凹槽厚度 `--track-h: max(3px, 0.3em)`，槽底 `--ti-color-border-thin`，`.part-track::after` 用零模糊 `inset` 画 **上沿 1px 暗线**（`--ti-color-border-dark`）+ **下沿 1px 明线**（`--ti-color-card`），覆盖在底色与色带之上保持凹槽光影连续；滑钮用 `margin-top: calc((var(--track-h) - var(--thumb-d)) / 2)` 垂直居中。
  - **纵向轨道（细缝凹槽）**：与横向同款凹槽光影旋转 90°，厚度 `--track-w: max(4px, 0.3em)`（14px 字号下约 `4.2px`），槽底 `--ti-color-border-thin`，`::after` 画 **左内沿 1px 暗线**（`--ti-color-border-dark`）+ **右内沿 1px 明线**（`--ti-color-card`），不再是单色灰柱；滑钮用 `margin-left: calc((var(--track-w) - var(--thumb-d)) / 2)` 相对细缝水平居中。
  - **滑钮**：直径 `1.333em`（14px 字号下约 `18.7px`）的圆形滑柄，`--ti-color-card` 白底、`2px` `--ti-color-primary` 蓝环描边、轻投影。
  - **滑柄动效**：`cubic-bezier(0.34, 1.56, 0.64, 1)` 带回弹的过渡；悬停放大 `scale(1.15)` 并出现 `4px` 外晕（`--ti-color-primary-r`），按住拖动放大 `scale(1.3)` 并扩展到 `6px` 外晕，键盘 `:focus-visible` 也显示外晕；只读时整体半透明。
- **Focus 样式（与 `TiInputBox` 一致）**：根节点 `is-focused` 时应用 box3 同款三件套——`border-color: var(--box-color-focus-border)`（默认 `--ti-color-primary`）、`background-color: var(--box-color-focus-bg)`（默认 `--ti-color-highlight`）、`color: var(--box-color-focus-text)`（默认 `--ti-color-highlight-f`），作用于输入外框（input/spin 在 `.part-main`，slider 在根外框），输入框与内部按钮文字继承该颜色。
- **`type`（`LogicType`）**：经 `makeBoxAspectStyle` 写入 `--box-color-border`、`--box-color-text` 以及 `--box-color-focus-border` / `--box-color-focus-bg`（`--ti-color-<type>-r`）/ `--box-color-focus-text`，焦点配色与 box3 `type` 规则一致。
- **`placeholder`（`string`，默认 未设默认（`undefined`））**：原样绑定到原生 `<input class="part-input">` 的 `placeholder` 属性。
- **`tipListMinWidth` / `tipListWidth`（`string`）**：类型链继承声明字段，本组件无字典下拉提示框，不适用未消费。

### 回调

本组件无专属回调参数（继承自底座的值回调请通过公开 `change` 事件处理）。

### 嵌套

本组件未向外部提供插槽，模板只渲染内部 `<TiInput>` 承载数值文本。

### 事件

- **`change`**（载荷 `number | string | null`）：内部输入失焦提交（`change`）或清除图标触发，且结果与 `props.value` 深比较不等时发出。清空输入发 `null`；非数字按上文发 `NaN` 或 `'NaN'`；`precision` 与 `minValue`/`maxValue` 生效顺序为「先数值化、再 round、后 clamp」。

## 更多例子

下面逐个对应 `ti-xxx-index.ts` 中的 `exampleProps`（示例名与注册表 `name` 保持一致，JSON 为 `comConf` 原文，Vue 为等价标签写法）。

### i18n:simple（`simple`）

**JSON 配置**

```json
{
  "value": 500.32,
  "precision": 100
}
```

**Vue 标签**

```xml
<TiInputNum
  :value="500.32"
  :precision="100"
  @change="onChange"
/>
```

### i18n:ti-input-num-example-partly（`partly`）

**JSON 配置**

```json
{
  "value": "4008 - 9934 - 5792 - 865",
  "precision": 1,
  "partTo": "right",
  "partSep": " - ",
  "partWidth": 4
}
```

**Vue 标签**

```xml
<TiInputNum
  value="4008 - 9934 - 5792 - 865"
  :precision="1"
  part-to="right"
  part-sep=" - "
  :part-width="4"
  @change="onChange"
/>
```

`partSep: ' - '`、`partWidth: 4` 把长串数字按 4 位一段展示，`value` 初态本身也是分段字符串。

### i18n:ti-input-num-example-amount（`amount`）

**JSON 配置**

```json
{
  "value": "3167894.78",
  "precision": 1,
  "partSep": ",",
  "partWidth": 3
}
```

**Vue 标签**

```xml
<TiInputNum
  value="3167894.78"
  :precision="1"
  part-sep=","
  :part-width="3"
  @change="onChange"
/>
```

`precision: 1` 是四舍五入到个位的倍率参数；金额两位小数展示场景通常配 `precision: 100`（见 `simple`）。

### i18n:ti-input-num-example-spin（`spin`）

**JSON 配置**

```json
{
  "value": 10,
  "mode": "spin",
  "step": 5,
  "minValue": 0,
  "maxValue": 100,
  "width": "120px"
}
```

**Vue 标签**

```xml
<TiInputNum
  :value="10"
  mode="spin"
  :step="5"
  :min-value="0"
  :max-value="100"
  width="120px"
  @change="onChange"
/>
```

右侧上下步进按钮（`stepPlacement` 默认 `'right'`），左侧带分隔竖线，每次点击增减 `5`，范围 `0..100`。

### i18n:ti-input-num-example-spin-left（`spinLeft`）

**JSON 配置**

```json
{
  "value": 10,
  "mode": "spin",
  "stepPlacement": "left",
  "step": 5,
  "minValue": 0,
  "maxValue": 100,
  "width": "120px"
}
```

**Vue 标签**

```xml
<TiInputNum
  :value="10"
  mode="spin"
  step-placement="left"
  :step="5"
  :min-value="0"
  :max-value="100"
  width="120px"
  @change="onChange"
/>
```

左侧上下步进按钮，右侧带分隔竖线与输入文本隔开，每次点击增减 `5`。

### i18n:ti-input-num-example-spin-ends（`spinEnds`）

**JSON 配置**

```json
{
  "value": 50,
  "mode": "spin",
  "stepPlacement": "ends",
  "step": 10,
  "minValue": 0,
  "maxValue": 100,
  "width": "140px"
}
```

**Vue 标签**

```xml
<TiInputNum
  :value="50"
  mode="spin"
  step-placement="ends"
  :step="10"
  :min-value="0"
  :max-value="100"
  width="140px"
  @change="onChange"
/>
```

首尾加减按钮（左 `-` 减、右 `+` 加），每次步进 `10`，范围 `0..100`。

### i18n:ti-input-num-example-slider（`slider`）

**JSON 配置**

```json
{
  "value": 30,
  "mode": "slider",
  "minValue": 0,
  "maxValue": 100,
  "step": 5,
  "sliderHeight": 120,
  "width": "80px"
}
```

**Vue 标签**

```xml
<TiInputNum
  :value="30"
  mode="slider"
  :min-value="0"
  :max-value="100"
  :step="5"
  :slider-height="120"
  width="80px"
  @change="onChange"
/>
```

纵向滑杆（`sliderOrientation` 默认 `'vertical'`）：聚焦输入框后才显示，按窗口上下半区自动停靠到控件右侧并与上沿或下沿对齐；滑杆高度 `120px`，拖动实时提交。

### i18n:ti-input-num-example-slider-horizontal（`sliderHorizontal`）

**JSON 配置**

```json
{
  "value": 30,
  "mode": "slider",
  "sliderOrientation": "horizontal",
  "minValue": 0,
  "maxValue": 100,
  "step": 1,
  "width": "200px"
}
```

**Vue 标签**

```xml
<TiInputNum
  :value="30"
  mode="slider"
  slider-orientation="horizontal"
  :min-value="0"
  :max-value="100"
  :step="1"
  width="200px"
  @change="onChange"
/>
```

横向滑杆宽度占满 `200px` 容器，步长 `1`，拖动时实时提交。

## 总结

需要千分位显示与提交数值化/范围夹取选 `TiInputNum`。需要步进或滑杆时用 `mode: 'spin'`（配 `stepPlacement`、`step`）或 `mode: 'slider'`（配 `sliderOrientation`、`sliderHeight`）。不要指望录入前屏蔽字母（非数字会提交 `NaN`），不要指望 `precision: 0` 帮你四舍五入（它是不取整），也不要配置不透传的 `options` 做数字下拉。带单位的需求用 `TiInputNumUnit`，上下界区间需求用 `TiInputNumRange`。

## 延伸阅读

- **源码入口**
  - `src/lib/input/num/ti-input-num-index.ts` —— 注册表信息与示例配置。
  - `src/lib/input/num/ti-input-num-types.ts` —— `InputNumProps`。
  - `src/lib/input/num/TiInputNum.vue` —— 视图与数字格式化接线。
- **相关文档**
  - 带单位数字组合：[ti-input-num-unit](ti-input-num-unit.md)。
  - 数字区间输入：[ti-input-num-range](ti-input-num-range.md)。
  - 内部底座输入框（只读与管道行为）：[ti-input](ti-input.md)。
  - 共享 Props：[02-common-props.md](../../10.concepts/02-common-props.md)。
