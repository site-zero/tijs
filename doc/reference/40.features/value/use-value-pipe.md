---
title: use-value-pipe 值处理管道
keywords: [hook, useValuePipe, use-value-pipe, 管道, pipe, 处理器, $TRIM, $CASE, valuePiping, pipeProcessers, 格式化]
status: draft
---

# `use-value-pipe` 值处理管道

## 解决什么问题

把一个值显示出来之前，常常要按固定工序过几道"加工"：去前后空白、转命名风格、数字补
小数位、日期格式化、敏感信息打码、超长文本省略号……每道工序都是一个小函数，工序的
顺序又随场景变化。如果把这些写死在组件里，加一道工序就要改一处组件代码。

`useValuePipe` 把这件事抽象成一条**命名处理器管道**：预置一批带名字的处理器
（`$TRIM`、`$F2`、`$DT`……），用一段像 `"$TRIM | $F2"` 这样的声明指定执行顺序，
再允许你用 `pipeProcessers` 注入自己的命名处理器。

## 适用组件

本 hook 的 Props 为 `ValuePipeProps`（`use-value-pipe.ts:9-40`）。真实消费方如下：

- **`TiLabel`** —— `LabelProps` 继承 `ValuePipeProps`（`src/lib/tile/label/ti-label-types.ts:64`），
  `TiLabel.vue:28` 调用 `useValuePipe(props)`；组件文档见 [ti-label](../../30.components/tile/ti-label.md)。
- **`TiInputCombo`** —— `InputComboProps` 继承 `ValuePipeProps`，`use-input-combo-api.ts:51` 调
  `useValuePipe(props)`；除了展示/值处理，其返回值 `_pipe` 还作为 `_pipe_value` 传给 `useOptionsReloading`
  用于**重载前 hint 加工**（`use-input-combo-api.ts:251`，所以 combo 默认会把 hint 先过 `$TRIM` 再传给
  `loadOptions`）。组件文档见 [ti-input-combo](../../30.components/input/ti-input-combo.md)。
- **`TiInput`（box3）等 box3 控件** —— `InputBoxProps` 继承 `ValuePipeProps`，`use-ti-input-box3-api.ts:60`
  以 `computed(() => useValuePipe(props))` 创建 `_pipe` 并在值处理中使用。组件文档见
  [ti-input](../../30.components/input/ti-input.md)、[ti-droplist](../../30.components/input/ti-droplist.md)、[ti-input-code](../../30.components/input/ti-input-code.md)。
- **`lib-app-prompt`（非组件页的内部调用）** —— `src/lib/_modal/support/lib-app-prompt.ts:70` 调用
  `useValuePipe` 处理应用内提示框输入值。

## 输入 Props

`ValuePipeProps`（声明于 `use-value-pipe.ts`）：

- **`valueCase?: StrCaseMode`** —— 声明后把 `$CASE` 处理器设为对应命名风格转换函数（`Str.getCaseFunc`）。
- **`trimed?: boolean`** —— 按注释约定对应 `$TRIM` 开关；**当前实现未据此开关**：`$TRIM` 永远注册在处理器表里。
- **`valuePiping?: string | string[]`** —— 管道工序声明。字符串用 `|` 分隔处理器名；数组则逐元素取名。缺省 `["$TRIM", "$CASE"]`。名字在处理器表里不存在时自动跳过，不报错。
- **`pipeContext?: Vars`** —— 传给每个处理器的公共上下文，缺省 `{}`；像 `$DT` 会从这里读 `dateFormat`、`timezone`，`$ELLIPSIS` 从这里读 `maxLen/ellipsis/at`。
- **`pipeProcessers?: Record<string, ValueProcesser>`** —— 自定义处理器 `{ $NAME: (input, context) => string }`，
  最后并入处理器表，会覆盖同名默认处理器或 `$CASE`。

处理器表的合并顺序（`use-value-pipe.ts:55-74`）：

1. 先并入 `getDefaultValPipes()` 的全部内置处理器（含 `$TRIM`、`$F2` 等，**不含** `$CASE`）；
2. **仅当 `props.valueCase` 存在时**，执行 `re.set('$CASE', Str.getCaseFunc(props.valueCase))`——没声明
   `valueCase` 时表里就没有 `$CASE`；而默认 `valuePiping` 含 `"$CASE"`，此时该工序被静默跳过；
3. 最后并入 `props.pipeProcessers`——若其中也有同名 `$CASE`，会**覆盖**上一步按 `valueCase` 生成的函数。

内置处理器（`val-pipes/dft-val-pipes.ts`）：

| 名字 | 作用 |
| --- | --- |
| `$TRIM` | `_.trim(v)` 去前后空白 |
| `$CASE` | 由 `valueCase` 注入（`pipeProcessers.$CASE` 可再覆盖） |
| `$I3`/`$F1`…`$F6` | 银行数字格式，小数位 0~6 位 |
| `$DT` / `$DATE` | 日期时间 / 日期格式化，读 `pipeContext.dateFormat` 与 `timezone` |
| `$SIZE_TEXT` | 字节数转人类可读尺寸 |
| `$TIME_TEXT` | 时长转文本 |
| `$DESENS` | 敏感信息打码（按长度夹取 3~6 个 `*`） |
| `$ELLIPSIS` | 超长截断省略号，`at` 支持 `head`/`center`/其他值（默认尾部截断） |
| `$MOD_OCT` / `$MOD_STR` | 对象权限模式数转八进制/文本 |

## 返回值 API

`useValuePipe` **返回的是一个同步处理函数本身**（`ValuePipeApi = ReturnType<typeof useValuePipe>`），
不是 feature 对象：

- **`(val) => 加工后的值`** —— 按 `valuePiping` 声明的顺序，把 `val` 逐道喂给处理器，每道都带上 `pipeContext`；全部同步执行，返回最终值。

处理器表与工序数组都是 `computed` 派生的（`_pp_map`、`__processers`），对响应式 `props` 的后续修改
在再次调用 `pipe(val)` 时会触发重算——消费方通常把 hook 调用放在 `computed` 里保持链路响应式。

## 配合使用

- **与 `useDisplayText` 的真实顺序（以 `TiLabel` 为准）**：`TiLabel` 并不是「先 `useDisplayText` 挑字段再过
  管道」，而是**先过管道、再查字典、最后挑字段**（`src/lib/tile/label/use-label.ts:47-68`）：
  1. 先算 `v1 = _pipe.value(props.value)`（有 `_pipe` 时先对原始 `props.value` 过 `useValuePipe`）；
  2. 有字典时用 `v1` 调 `dict.getStdItem(v1, signal)`——即**用管道加工后的值当查项键**；
  3. 字典命中后调 `useDisplayText` 从 `item.toOptionItem()` 挑显示文本；未命中或无字典时显示 `Str.anyToStr(v1)`。
  若把 `valuePiping` 配成 `$F2` 之类改变值形态的处理器，`TiLabel` 拿去查字典的也是格式化后的字符串。
- **与 `TiInputCombo` 的 hint**：combo 把 `_pipe` 传给 `useOptionsReloading` 的 `_pipe_value` 后，hint 会先经
  默认 `$TRIM` 去空白再交给 `loadOptions`（见 [use-options-reloading](../options/use-options-reloading.md)）。

完整可编译示例（`TiLabel.vue` 风格的 `computed` 组合 + 自定义管道）：

```ts
import { computed } from "vue";
import { useValuePipe } from "@site0/tijs";

const props = {
  valueCase: "upperAll" as const,
  // valuePiping 省略时默认 ["$TRIM", "$CASE"]
};

const rawValue = "  hello  ";

// 建议放进 computed，跟随 props 重建
const _pipe = computed(() => useValuePipe(props));
const displayText = computed(() => _pipe.value(rawValue)); // "HELLO"

// 自定义管道：去空白后按 maxLen=4 尾部截断加省略号（未声明 $CASE 时也不会报错）
const ellipsisPipe = useValuePipe({
  valuePiping: "$TRIM | $ELLIPSIS | $CASE",
  pipeContext: { maxLen: 4, at: "tail" },
});
const cut = ellipsisPipe("abcdefgh"); // "abcd..."（$CASE 未注册被跳过）

if (displayText.value !== "HELLO" || cut !== "abcd...") {
  throw new Error("useValuePipe example assertion failed");
}
```

## 注意事项

- **`trimed` 目前是"声明了但未接线"**：默认处理器表里 `$TRIM` 无条件注册，`valuePiping` 又默认包含 `$TRIM`，所以值总是会被 trim；想不去空白，在 `valuePiping` 里显式去掉 `$TRIM`（传 `valuePiping: []` 即恒等返回）。
- **处理器不存在就跳过**：写错名字（如 `$F7`）或未声明 `valueCase` 时的 `$CASE` 都不会报错，只是该工序静默消失。
- **管道全程同步**：与 `useValueInput.tidyValue` 的异步管线不同，本 hook 不做字典查询、不处理取消，也不把同步值包成 Promise。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-value-pipe.ts` —— 本 hook 实现。
  - `src/lib/_features/val-pipes/dft-val-pipes.ts` —— 内置处理器清单。
- **相关文档**
  - 内置处理器清单详情：[dft-val-pipes](./dft-val-pipes.md)。
  - 从字典项里挑显示文本：[use-display-text](./use-display-text.md)。
  - 输入侧异步规整管线（当前无组件消费）：[use-value-input](./use-value-input.md)。
  - 消费方组件：[ti-label](../../30.components/tile/ti-label.md)、[ti-input-combo](../../30.components/input/ti-input-combo.md)、[ti-input](../../30.components/input/ti-input.md)、[ti-droplist](../../30.components/input/ti-droplist.md)、[ti-input-code](../../30.components/input/ti-input-code.md)。
