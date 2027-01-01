---
title: TiInputColor 颜色框
keywords: [颜色, 颜色选择, 取色器, color, TiInputColor, valueType, auto, rgba, hex, 色板, 透明度, gray]
status: done
---

# TiInputColor 颜色框

## 介绍

`TiInputColor` 是输入类（`race: INPUT`）的颜色录入控件，用 `TiInput`（box3）显示当前色值文本、
等高色块预览（等宽字体 `font-fixed`）与调色板后缀图标；点击后缀图标弹出调色面板（`useDocking` 定位浮层 + 全屏透明遮罩）。
面板左侧上方是一条扁平的连续色相条（点击/拖动选色相），下方是当前色相的二维 HSV 饱和度/明度色板，
左下角一行并排「清除颜色」按钮与实时 HEX6 颜色预览盒；右侧 R/G/B 与透明度输入复用原生 `<input>` 版 `TiInputNum` 并默认启用水平滑块模式
（上方数值输入框可直接键入，下方水平滑杆拖动实时改色），底部为等宽字体的 `#` Hex 输入。源码目录：`src/lib/input/color/`。

**核心规则是 `value` + `valueType`**：调用方用 `valueType` 指定输出形态，默认 `valueType="auto"`
表示「输入什么形态就输出什么形态」。组件不依赖核心 `TiColor` 做输入输出转换，而是使用目录内独立
纯函数模块 `support/color-value.ts`，因此不会触发 `TiColor` 的 `RGB(...)` 大写或数字灰度舍入差异。

使用上记住三点：

- 清空颜色统一通过面板「清除颜色」按钮发出 `change(null)`；把输入框文字删成空串属于非法颜色文本，
  不会发 `null`，而是恢复原有效值文本。
- `auto` 模式下数字 `0` 和 `1` 是整数灰度（`gray`），不是透明度；要精确表达 alpha `0` 或 `1`，
  请显式传 `valueType="alpha"`。
- 纯 `alpha` 模式下颜色只携带透明度，面板只启用「透明度」输入和「清除颜色」，避免点了色板却不改变输出。

## 例子

最小可用配置（默认 `valueType="auto"`，初值是 6 位 Hex，点击色板后输出 `#RRGGBB`）：

### JSON 配置

```json
{
  "value": "#FFFFFF",
  "valueType": "auto",
  "width": "260px"
}
```

### Vue 标签调用

```xml
<TiInputColor
  value="#FFFFFF"
  value-type="auto"
  width="260px"
/>
```

## 值类型与编码规则

内部规范色模型为 `NormalizedColor = { r: number; g: number; b: number; a: number }`（`r/g/b` 为
`0..255` 整数，`a` 为 `0..1` 数值）。所有透明度输出前都经过 `roundAlpha(a) = Math.round(a * 100) / 100`，
最多两位小数并去掉尾零，不会出现 `0.30000000000000004` 这样的浮点长尾。

### `valueType` 八种输出格式对照

| `valueType` | 输出 TS 类型 | 精确字符串 / 数值例子 | 编码说明 |
| --- | --- | --- | --- |
| `'rgb'` | `string` | `rgb(0,0,0)`、`rgb(51,170,255)` | 小写、逗号后无空格 |
| `'rgba'` | `string` | `rgba(0,0,0,0.5)`、`rgba(0,0,0,1)` | 小写无空格，alpha 用 `roundAlpha`（`a=1` 输出 `1`） |
| `'rgb-tuple'` | `[number, number, number]` | `[51,170,255]` | 每次输出新数组，整数 |
| `'rgba-tuple'` | `[number, number, number, number]` | `[51,170,255,0.6]` | 新数组，alpha 已 round |
| `'alpha'` | `number` | `0.6`、`0.5` | `0–1` 数值，`roundAlpha` 后结果 |
| `'gray'` | `number` | `0`、`76`、`255` | `Math.round(0.299*r + 0.587*g + 0.114*b)` 的 `0–255` 整数 |
| `'hex3'` | `string` | `#FFF`、`#18C` | 大写；非 17 倍数通道先按 `Math.round(c / 17) * 17` 量化再格式化 |
| `'hex6'` | `string` | `#FFFFFF`、`#33AAFF` | `#RRGGBB` 大写 |

清空（「清除颜色」）时无论 `valueType` 是什么，`change` 载荷一律是 `null`。

### `auto` 推断规则与 `0` / `1` 边界

`valueType="auto"` 时按输入值本身的形态推断类型；`resolveValueType` 推断不出或外部值为空
（`null` / `undefined` / `''`）时回退为 `'hex6'`（首次选色输出 `#RRGGBB`），同时空值状态下
内部预览基准色默认取 `{ r: 0, g: 0, b: 0, a: 1 }`（或会话内保留的最近颜色），浮层打开编辑后
才视为有值。

| 输入 `value` 形态 | `auto` 推断类型 | 内部解析与边界说明 |
| --- | --- | --- |
| `'#RGB'`（如 `#f00`，必须带 `#`） | `'hex3'` | 展开为 `r=g` 等双位 hex 通道，alpha 为 `1` |
| `'#RRGGBB'`（如 `#A1B2C3`） | `'hex6'` | 解析为大写或小写兼容的 6 位 hex，alpha 为 `1` |
| `'rgb(r,g,b)'`（可含空格、大小写不敏感） | `'rgb'` | 任一通道非数值或越出 `0..255` 判非法，返回 `null` |
| `'rgba(r,g,b,a)'`（可含空格、大小写不敏感） | `'rgba'` | RGB 越出 `0..255` 或 alpha 越出 `0..1` 判非法，返回 `null` |
| 长度 3 数组 `[r,g,b]` | `'rgb-tuple'` | 通道须为有限数字；越界有限数字钳制到 `0..255` 并取整 |
| 长度 4 数组 `[r,g,b,a]` | `'rgba-tuple'` | 通道须为有限数字；alpha 钳制到 `0..1` |
| 数字 `n`，`0 < n < 1` | `'alpha'` | 内部 `r=g=b=0`、`a=n` |
| 数字 `n` 为 `0`、`1` 或 `[0,255]` 内其他数 | `'gray'` | `r=g=b=Math.round(n)`，`a=1`；所以 `0` 与 `1` 是灰度 |
| 越界数字（`<0` 或 `>255`）、`NaN`、`Infinity` | 非法 | `parseColorInput` 返回 `null`，不 emit、不抛错 |
| `null` / `undefined` / `''` / 非法字符串 | 无有效值（空态） | 输入框显示空态文本；`_autoType` 在空值时回退 `'hex6'` |

补充约定：

- 当 `valueType !== 'auto'` 时，外部传入的 `value` 仍先经通用解析器解析为 `NormalizedColor`
  （兼容传入等效的其他形态），输出一律按显式 `valueType` 格式化；外部 `value` 非法或为空时显示空态，不抛错。
- 字符串只接受上表 4 种颜色语法；数字字符串（如 `'128'`、`'0.5'`）不是合法颜色字符串，会被判非法并恢复原显示。
- 非 3/4 长度数组或含 `NaN` / `Infinity` / 非数字元素的数组一律返回 `null`（非法）。

## 交互与面板行为

### 输入框与浮层

- 输入框复用 `TiInput`（box3，加 `fixed-font` 类且主输入框 SCSS 使用 `@include font-fixed`）：前缀头部
  色块预览与 `.main-body` 输入区域等高（`ResizeObserver` 同步输入区域高度作为预览正方形宽度），带 `2px` 加粗
  `--ti-color-border-dark` 边框与轻投影以便识别为色块；底层 `--ti-color-border-dark` / `--ti-color-card` 主题棋盘格渐变，
  上层叠 `rgba(r,g,b,a)` 背景，空值时叠加层透明；
  右侧后缀图标默认 `fas-palette`、`suffixIconFor="click"`，点击切换浮层。
- 输入框显示文本按当前生效输出类型格式化：Hex / `rgb` / `rgba` 为对应字符串，`alpha` / `gray` 为
  数字文本（如 `0.6`、`128`），元组类型显示紧凑 JSON（如 `[255,0,0]`）。
- 面板固定宽 `432px`（`max-width: calc(100vw - 24px)`），内边距 `var(--ti-gap-h)`（16px），左右两列间距为
  `calc(var(--ti-gap-b) * 2)`（24px，较基础 12px 翻倍，拉开色板与输入区间的视距）。左列宽 `232px`，自上而下为：
  - `.part-hue-bar`：高 `12px` 的连续彩虹色相条（底部另留间距与下方色板分隔），带 `.part-hue-thumb`
    位置标记；点击或按住拖动按横向比例选择色相 `0..360`。若当前颜色饱和度为 `0`（灰/白）或明度为 `0`（黑），
    选色相时自动把饱和度、明度置为 `1`，保证能直接选出可见纯色。
  - `.part-sv-board`：高 `168px`（宽 `232px`）的二维 HSV 色板，底色为当前色相纯色，叠加「左白右色相」饱和度渐变与
    「上透明下黑」明度渐变（横向饱和度 `0→1`，纵向明度 `1→0`）。`.part-board-cursor` 指示当前或鼠标指向位置。
    **悬停（未按下的 `pointermove`）只更新左下角 `.part-footer-hex` 为该点的 `#RRGGBB`，不修改当前颜色、不 emit；
    鼠标移开恢复显示当前色 HEX6；按下点击或按住拖动才实时提交 RGB**（保留当前内部 alpha）。
  - `.part-left-footer`：左侧「清除颜色」`.part-clear`，右侧为 **HEX6 颜色预览盒 `.part-footer-hex`**：字号 `9px`、等宽 `$f_fixed`、
    圆角内边距小盒子；盒子背景默认就是当前色的 `#RRGGBB`（悬停色板上移动时切换为悬停位置的 HEX6 背景），前景文字由纯函数
    `hexContrastPair(hex)` 自动计算——默认取该颜色的 RGB 反色（`255 - 通道值`），若反色与底色对比度低于 `3:1`（如中灰反中灰）
    则回退为对比更强的纯黑或纯白，保证文字清晰可读。
- 右列 R/G/B/透明度各为一行 `label.part-field` + `TiInputNum`（内部为原生 `input.part-input` 等宽输入框，无 `.ti-input-box` 嵌套），**默认启用水平滑块模式**（`mode="slider"`、
  `sliderOrientation="horizontal"`、`precision: 1`、`step: 1`、`partSep: ''`、`:min-value="0"`，RGB `:max-value="255"`、
  透明度 `:max-value="100"`）。每块上方为数值输入框（支持直接键入并在 change/Enter 提交），下方内嵌细槽水平滑杆
  `<input type="range">`（明暗双线凹槽轨道 + 圆形滑柄，尺寸随 `--box-fontsz` 缩放，拖动 `input` 事件实时提交 RGB 或 alpha 百分比）；超出上下界由 `TiInputNum` 夹取（如 RGB 输 `300`
  变 `255`、透明度输 `150` 变 `100`），空串或非法非数字输入恢复原有效值且不 emit。右列用 `justify-content: space-between`
  均匀分布四个通道块与最底部 `.part-hex-wrap`，与左列等高且底部对齐；`.part-hex-wrap` 框内文本与 `#` 前缀均为等宽字体
  （`@include font-fixed`）。
- `canInput`（默认 `true`）允许直接键入颜色字符串（如 `#1A2B3C`、`rgb(10,20,30)`、`rgba(0,0,0,0.5)`），
  在 Enter / change / blur 时解析提交：`valueType="auto"` 时按刚输入的形态更新 `_autoType`
  （例如手输 `rgb(...)` 后输出 `rgb`，手输 3 位 Hex 后输出 `hex3`），并按当前 `valueType` 编码 emit `change`；
  非法文本不 emit，输入框 DOM 值立即恢复为当前有效值文本。`canInput=false` 时原生输入框为 `readonly`，
  但后缀图标仍可点击打开面板选色。
- `readonly=true` 时不可打开浮层（若已打开会自动关闭）、不可手输、面板内所有改值控件禁用。
- 外部 `value` / `valueType` 变化通过集中 `watch` 同步内部颜色与 `_autoType`；本组件 emit 后的同值
  回写做了 echo 抑制，不会循环触发额外 `change`，在 `alpha` 模式下也不会把内部 RGB 重置为黑色。
- 浮层内修改颜色后面板保持打开，方便继续微调；点击全屏 `.ti-input-color-popmask` 遮罩或按 `Escape`
  关闭浮层。打开时注册 document `keydown` 监听，关闭或组件卸载时移除。

### 当前类型 vs 面板可用控件

下表假设 `readonly` 为 `false`；清除按钮还要求 `clearable` 不为 `false`（否则也置为 `disabled`）。
预览色块在所有类型与模式下都正常显示当前内部 RGB 与 alpha 叠加效果。

`TiInputNum` 对数值文本框用 `:readonly` 控制只读并加 `.is-disabled` 视觉弱化，同时其内部滑杆 `<input type="range">` 在只读时
直接 `:disabled`；下方表格中 R/G/B/透明度的「只读 / disabled」指文本框只读且滑杆禁用，对原生 `.part-hex` 指 `disabled`。

| 当前生效输出类型 | 色相条 / 二维色板 | R / G / B 输入 | 透明度输入（0–100） | Hex 输入 | 清除颜色 |
| --- | --- | --- | --- | --- | --- |
| `alpha`（含 `auto` 推断为 `alpha`） | 禁用 | 只读 | 启用 | disabled | 可用 |
| `rgba` / `rgba-tuple`（含 `auto` 推断对应类型） | 可用 | 可用 | 启用 | 可用 | 可用 |
| `rgb` / `rgb-tuple` / `gray` / `hex3` / `hex6`（含 `auto` 对应推断） | 可用 | 可用 | 只读 | 可用 | 可用 |

- 色相条选色与二维色板点击/拖动：更新内部 RGB（色板保留当前内部 alpha），`valueType="auto"` 保持当前
  `_autoType` 不变，按生效类型格式化并 emit（与内部改动前颜色或刚发出值 `deep-equal` 时不重复 emit；非受控场景下
  改回初始 `props.value` 仍会正常 emit）。纯 `alpha` 模式下色相条与色板忽略指针操作。
- R/G/B 输入：显示当前整数通道值（`0–255`），提交非负整数并按 `0..255` 夹取；空串或非数字恢复显示原值且不 emit。
- 透明度输入：显示 `Math.round(a*100)` 的 `0–100` 整数，输入经 `0..100` 夹取后按 `a = v / 100` 经 `roundAlpha`
  处理并按当前输出类型 emit（如 `0.5`、`rgba(r,g,b,0.5)`、`[r,g,b,0.5]`）；仅在输出含 alpha 时启用。
- 底部 Hex 输入：固定 `#` 前缀，框内默认显示 6 位 hex 字符（不带 `#`），兼容粘贴带 `#` 的内容（内部
  strip 一个 `#`）。匹配 `/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i` 时更新 RGB 并保留当前内部 alpha；
  显式 `valueType` 始终按显式类型输出；`valueType="auto"` 时以本次输入位数更新 `_autoType`
  （3 位 → `hex3`，6 位 → `hex6`）再格式化——即使之前是 `rgba` 等带 alpha 类型，主动输入 Hex 也会切到 Hex 输出。
  非法 Hex 恢复原 Hex 文本且不 emit。
- `'gray'` 模式色板、RGB、Hex 可用，输出按亮度公式折成 `0–255` 整数；输入灰度后 `r=g=b=v` 精确回显 `v`。
- 「清除颜色」按钮：点击 emit `change(null)` 并关闭浮层；界面文案走 i18n（`en_us` / `en_uk` 为
  `Clear color`，`zh_cn` / `zh_hk` 为 `清除颜色`）。

## 控件参数

`InputColorProps` 定义在 `ti-input-color-types.ts`（同时导出别名 `TiInputColorProps`）。共享字段
`className`、`style` 继承自 `CommonProps`，分别合并到根元素 `.ti-input-color` 的类名与样式上；
其余机械共享说明见 [共享 Props](../../10.concepts/02-common-props.md)。

### 数据

- **`value`（`InputColorValue | null`，默认值 `null`）**：当前颜色值；`InputColorValue` 为
  `string | number | [number, number, number] | [number, number, number, number]`。非法或空值显示空态，不抛错。
- **`valueType`（`InputColorValueType`，默认值 `'auto'`）**：输出格式类型，取值 `'auto' | 'rgb' | 'rgba' | 'rgb-tuple' | 'rgba-tuple' | 'alpha' | 'gray' | 'hex3' | 'hex6'`；`'auto'` 按输入形态推断，空值回退 `'hex6'`。

### 行为

- **`canInput`（`boolean`，默认值 `true`）**：是否允许在输入框直接键入颜色字符串；为 `false` 时原生输入框只读，仍可开面板选色。
- **`readonly`（`boolean`，默认值 `false`）**：是否只读；为 `true` 时不可开浮层、不可手输、不可改色或清除。
- **`clearable`（`boolean`，默认值 `true`）**：面板「清除颜色」按钮是否可用；`false` 时按钮显示为 `disabled`。

### 外观

- **`width`（`string | undefined`，默认值未设置）**：输入框宽度（透传给内部 `TiInput` 并用于根元素宽度，如 `'260px'`）；未设置时根元素自适应外层宽度。
- **`placeholder`（`string`，默认值 `''`）**：输入框无值时的占位提示文本（原样传给 `TiInput`）。
- **`suffixIcon`（`IconInput | null`，默认值 `'fas-palette'`）**：打开色板浮层的后缀图标；传 `null` 则不显示后缀图标（也就无法点击图标打开浮层）。

### 回调

本组件无此组参数（未声明注入函数型回调 Prop；值变更通过 `change` 事件通知）。

### 嵌套

本组件未提供插槽，内容由数据属性决定。

### 事件

- **`change`**：载荷为 `InputColorValue | null`。在色相条选色、二维色板点击/拖动、合法 R/G/B 或透明度或 Hex 提交、合法主输入框键入提交，且编码后的新值与内部改动前颜色（或刚发出的值）不 `lodash.isEqual` 深相等时发出；点击「清除颜色」时一律发出 `null` 并关闭浮层。色板悬停预览 HEX6、浮层打开/关闭、非法输入恢复、外部 `value` 同步本身不发出 `change`。

## 更多例子

以下示例与注册表 `exampleProps` 一一对应，均已通过挂载 smoke 验证可正常渲染。

### 自动识别（`simple`）

**JSON 配置**

```json
{
  "value": "#FFFFFF",
  "valueType": "auto",
  "width": "260px"
}
```

**Vue 标签**

```xml
<TiInputColor
  value="#FFFFFF"
  value-type="auto"
  width="260px"
/>
```

> 完整配置与源文件见 `src/lib/input/color/example/ex-input-color-simple.ts`（exampleProps key：`simple`）。

### RGBA 字符串（`rgba`）

**JSON 配置**

```json
{
  "value": "rgba(33,150,243,0.5)",
  "valueType": "rgba",
  "width": "260px"
}
```

**Vue 标签**

```xml
<TiInputColor
  value="rgba(33,150,243,0.5)"
  value-type="rgba"
  width="260px"
/>
```

> 完整配置与源文件见 `src/lib/input/color/example/ex-input-color-rgba.ts`（exampleProps key：`rgba`）。

### RGB 元组（`rgb-tuple`）

**JSON 配置**

```json
{
  "value": [33, 150, 243],
  "valueType": "rgb-tuple",
  "width": "260px"
}
```

**Vue 标签**

```xml
<TiInputColor
  :value="[33, 150, 243]"
  value-type="rgb-tuple"
  width="260px"
/>
```

> 完整配置与源文件见 `src/lib/input/color/example/ex-input-color-rgb-tuple.ts`（exampleProps key：`rgb-tuple`）。

### 灰度数值（`gray`）

**JSON 配置**

```json
{
  "value": 128,
  "valueType": "gray",
  "width": "260px"
}
```

**Vue 标签**

```xml
<TiInputColor
  :value="128"
  value-type="gray"
  width="260px"
/>
```

> 完整配置与源文件见 `src/lib/input/color/example/ex-input-color-gray.ts`（exampleProps key：`gray`）。

### 纯透明度（`alpha`）

**JSON 配置**

```json
{
  "value": 0.6,
  "valueType": "alpha",
  "width": "260px"
}
```

**Vue 标签**

```xml
<TiInputColor
  :value="0.6"
  value-type="alpha"
  width="260px"
/>
```

> 完整配置与源文件见 `src/lib/input/color/example/ex-input-color-alpha.ts`（exampleProps key：`alpha`）。

## 总结

`TiInputColor` 用「内部规范 RGBA + `valueType` 编码器」把 8 种常见颜色表达统一到一个输入框和一张
HSV 色相/饱和度调色面板里：`valueType` 显式指定时输出永远稳定，默认 `auto` 则保持调用方/用户的输入形态。
它不做吸管取屏、最近使用颜色持久化、CSS 命名色全库搜索，也不引入第三方取色器；
需要吸管或调色历史等能力时，请在此组件之上扩展而不是改核心 `TiColor`。

## 延伸阅读

- **源码入口**
  - `src/lib/input/color/ti-input-color-index.ts` —— 注册表 `TiInputColorInfo` 与安装器组装。
  - `src/lib/input/color/ti-input-color-meta.ts` —— 纯元数据、i18n 与 `exampleProps`。
  - `src/lib/input/color/ti-input-color-types.ts` —— `InputColorProps`（及别名 `TiInputColorProps`）、`InputColorEmitter` 等公开类型。
  - `src/lib/input/color/TiInputColor.vue` —— 视图接线、`TiInput` 浮层与 `watch` 同步。
  - `src/lib/input/color/use-input-color-api.ts` —— 内部颜色状态、面板交互与变更通知逻辑。
  - `src/lib/input/color/support/color-value.ts` —— `parseColorInput` / `resolveValueType` / `formatColorValue` / `roundAlpha` / `grayFromRgb` / `hexContrastPair` 纯函数。
  - `src/lib/input/color/support/color-palette.ts` —— `hsvToRgb` / `rgbToHsv` / `hsvToHex` 色相与二维色板换算纯函数。
- **相关文档**
  - 数字录入参考：[TiInputNum 数字框](ti-input-num.md) —— 数值校验与 `valueType` 思路相近。
  - 浮层日期选择参考：[TiInputDate 日期选择](ti-input-date.md) —— 同样使用 `TiInput` 后缀图标 + `useDocking` 浮层 + 遮罩模式。
  - 经纬度录入参考：[TiInputLngLat 经纬度](ti-input-lnglat.md) —— 多字段组合输入与 `notifyChange` 去重惯例。
  - 共享 Props：[共享 Props](../../10.concepts/02-common-props.md) —— `className`、`style` 等公共字段约定。
