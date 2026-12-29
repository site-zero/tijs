---
title: use-value-input 输入值规整
keywords: [hook, useValueInput, use-value-input, 输入规整, tidyValue, translateValue, 字典校验, renderHint, 选项, 处理器管线]
status: draft
---

# `use-value-input` 输入值规整

## 解决什么问题

带选项的输入控件在值流转时常要串联几步处理：先执行外部自定义前置处理，再做去空白、命名风格
转换，若要求"必须来自选项"还要走字典查项校验，最后执行后置自定义处理；失焦或选中后，又要把
存储的值翻译成展示文本与图标。

`useValueInput` 把这条处理管线固定下来，并在 `useOptions` 构建的字典之上叠加值规整与值翻译
能力。**但当前消费关系要分清**：全仓库内 `useValueInput` 只被 `useValueBox` 内部聚合调用
（`use-value-box.ts:208-209`），而 `useValueBox` 本身没有任何组件调用方。现行输入控件并不经由
`useValueInput`/`useValueBox`：

- box3（`TiInput` 等，`use-ti-input-box3-api.ts:59-69`）直接组合 `useDisplayText`、`useValuePipe`、
  `useDict`、`useBoxHintCooking` 与 `useBoxOptionsData`；
- `TiInputCombo`（`use-input-combo-api.ts:50-55,248`）组合 `useDisplayText`、`useValuePipe`、
  `useOptionsFilter` 与 `useOptionsReloading`。

## 适用组件

**当前无组件公开 Props 接入本 hook**：没有任何组件声明或继承 `ValueInputProps`。尤其是
`InputBoxProps`（`src/lib/input/box3/ti-input-box3-types.ts:64-77`）**不继承** `ValueInputProps`，
所以 `TiInput` / `TiDroplist` 等组件上写 `beforeValueProcessors`、`afterValueProcessors`、`boxVars`
不属于公开 Props 契约（组件层的查询提示字段 `renderHint`/`hintVars` 属于另一套 `BoxHintCookingProps`，
见 [字典模型 · box3 的提示烹饪](../../10.concepts/06-dict-model.md)）。`TiInput` 展示文本取值可参见
[use-display-text](./use-display-text.md)，现行值加工管道见 [use-value-pipe](./use-value-pipe.md)，
字典构建见 [use-dict](../options/use-dict.md)。直接使用本 hook 的场景是作为库用户显式调用公开导出的
`useValueInput(props)`。

## 输入 Props

`ValueInputProps` 继承 `OptionsProps`，先具备字典构建入参（`options`、`dictVars`、`mustInOptions`、
`getOptionIcon / Text / Tip / Value`；`useOptions` 本身只读 `options`/`dictVars`，`mustInOptions`
和 `getOptionIcon` 由本 hook 后续读取，规则见 [字典模型](../../10.concepts/06-dict-model.md)），再追加下列字段：

- **`mustInOptions?: boolean`**（来自 `OptionsProps`）—— 只影响 `tidyValue` 的 `dict` 段在
  **setup 构建时**是否挂载（需 `props.mustInOptions && dict` 同时成立）；在 `translateValue` 里只出现在
  默认不可达的 `!it` 分支中。
- **`getOptionIcon?: string | Convertor<Vars, IconInput | undefined>`**（来自 `OptionsProps`）——
  除了在数组分支影响 `dict` 图标抽取外，还在 `translateValue` 拿到标准项后独立按路径/函数再覆盖一次
  `it.icon`（`use-value-input.ts:217-224,296-299`）。
- **`valueCase?: StrCaseMode`** —— `main` 段命名风格转换（`upperAll/snake/kebab/…`），缺省不做。
- **`trimed?: boolean`** —— 为真时在 `main` 段做 `_.trim(v)` 去前后空白。
- **`beforeValueProcessors?: FuncA1 \| FuncA1[]`** —— `head` 段自定义前置处理器。
- **`afterValueProcessors?: FuncA1 \| FuncA1[]`** —— `tail` 段自定义后置处理器。
- **`boxVars?: Vars`** —— 本 hook `renderHint` 的变量上下文。
- **`renderHint?: string \| ((vars: Vars) => string)`** —— `cookValHint` 的模板或函数；渲染上下文为
  深拷贝后的 `{ ...boxVars, hint: 当前值 }`（`hint` 覆盖 `boxVars.hint`），模板/函数返回空值时回退输入值
  字符串 `val ?? ''`（`use-value-input.ts:170-196`）。注意它与 box3 `BoxHintCookingProps` 的
  `renderHint`/`hintVars` 是两套不同字段，见 [字典模型](../../10.concepts/06-dict-model.md)。

`wrapPromiseFunc`（`src/core/util/util-lang.ts:85-99`）只是把单个函数或函数数组**归一成数组**并原样放进
`processors`，并没有把同步函数包成 `Promise`；同步返回值之所以能被兼容，是因为 `tidyValue` 循环里对每段
处理器用了 `await processor(val)`。

## 返回值 API

返回 `ValueInputFeature`（在 `OptionsFeature` 的 `dict` 之上扩展）：

- **`dict?: TiDict`** —— 由 `useOptions` 构建出的字典实例；无 `options` 时为 `undefined`。
- **`cookValHint(val?)`** —— 按 `renderHint` 渲染查项值；未声明 `renderHint` 时原样返回入参 `val`。
- **`tidyValue(val, mode?)`** —— 异步执行值规整管线。
- **`translateValue(val)`** —— 异步把值翻译为标准 `DictItem`（字典不存在时原样返回值）。

### 响应式与构建时机

`useValueInput(props)` 内部 `useOptions(props)` 的字典、四段处理器表（`__build_process_pips`）以及
是否给 `dict` 段注入 `cookValHint`，都在 hook **调用时一次性确定**（`use-value-input.ts:200-209`）。
之后在闭包上读取的是当时构建好的 `dict` 与 `processors`：运行时再改 `props.mustInOptions`、`props.trimed`
或 `props.options` 不会就地改变已返回的 `tidyValue` 行为。需要随 Props 变化重建时，由外层在 `computed`
里调用 `useValueInput(props)` 以生成新的 feature 实例。

### 规整管线 `tidyValue`

处理器固定按 `head → main → dict → tail` 顺序执行（`use-value-input.ts:230-286`）：

```text
head  →  main  →  dict  →  tail
前置自定义  去空白/命名转换  字典查项  后置自定义
```

- **`head`**：`beforeValueProcessors`（数组逐个执行）。
- **`main`**：按 setup 时的 `trimed` 去空白、`valueCase` 命名风格转换。
- **`dict`**：仅当 setup 时 `mustInOptions && dict` 成立才挂载。若声明了 `renderHint`，先执行
  `v = cookValHint(v)`——注意随后是把**加工后的 `v` 作为 `dict.getStdItem(v, signal)` 的查项值**
  去查字典，而不是调用 `dict.queryData`；未命中时 `it` 为 `undefined`，处理器返回 `it?.value` 即
  **`undefined`**（**不保留原输入**），返回结果还会**继续传给后面的 `tail` 段**处理。
- **`tail`**：`afterValueProcessors`。

`mode` 是 `"head" | "main" | "dict" | "tail"` 的数组：缺省或空数组 `[]`（`_.isEmpty(mode)`）四段全开；
否则按 `mode` 里的键置位——`mode` 数组的**书写顺序不影响执行顺序**（例如 `['tail','head']` 仍是先 `head`
后 `tail`）。任一段抛错都会被 catch：非 `Error` 值经 `new Error(Str.anyToStr(err))` 包装，打印 `console.error`
后向外 `reject`（`Error` 实例则原样 `reject`）。

### 值翻译 `translateValue`

`translateValue(val)`（`use-value-input.ts:289-315`）的真实顺序：

1. **无 `dict`**：`resolve(val)` 原值原引用返回。
2. **有 `dict`**：`rawIt = await dict.getItem(val)`（先查 `_cache_item`，未命中才走 `item` loader），
   随后**无条件** `it = dict.toStdItem(rawIt)`。
3. 若配置了 `getOptionIcon`（字符串路径或函数），在判空之前执行 `_get_value_icon(rawIt)` 并赋
   `it.icon = _icon ?? it.icon`。
4. `AbstractDict.toStdItem` 总是 `new DictItem(value, text, icon, tip)`（`dict-abstract.ts:113-119`），
   恒为真值对象，因此 `if (!it)` 及其内部的 `mustInOptions` 判断是**不可达代码**。
   - **命中**：返回该行的标准 `DictItem` 实例。
   - **未命中**：返回一个 `DictItem` 实例，但其 `value`、`text`、`icon`、`tip` 各字段均为 `undefined`
     （`JSON.stringify` 为 `{}`），**既不是原始 `val`，也不是 `undefined`**；`mustInOptions` 开关默认
     不改变这个结果。
- **错误边界（已知未改）**：外层是 `new Promise(async (resolve, _reject) => ...)` 且没有 try/catch，
  若 `dict.getItem` reject，或自定义 `getOptionIcon` 函数在 `rawIt` 为 `undefined` 时抛错，会产生
  unhandled rejection 且外层 Promise **永不 settle**（不会向外 reject）。请让自定义 `getOptionIcon`
  函数对 `undefined` 入参做判空兜底，并保证字典 `item` 加载器不无故 reject。

## 配合使用

- **与 `useOptions`**：本 hook 内部调用 `useOptions(props)` 得到 `dict`；`options` 数组 / `DictSetup`
  形态每次新建匿名实例，字符串静态字典取已注册实例。
- **与 `useValueBox`**：`useValueBox` 在本 hook 之上叠加前后缀、只读、格式化等能力，但当前同样无组件接入，
  详见 [use-value-box](./use-value-box.md)。

典型调用示例（可直接运行）：

```ts
import { Dicts, useValueInput } from "@site0/tijs";

async function main() {
  const strictInput = useValueInput({
    options: [
      { value: 1, text: "One" },
      { value: 2, text: "Two" },
    ],
    mustInOptions: true,
  });

  const hit = await strictInput.tidyValue(1); // 1
  const miss = await strictInput.tidyValue(99); // undefined（dict 段未命中得 undefined）
  const stdHit = await strictInput.translateValue(1); // DictItem：value=1、text="One"
  const stdMiss = await strictInput.translateValue(99); // DictItem 实例，但 value/text 均为 undefined

  const freeInput = useValueInput({
    options: [{ value: 1, text: "One" }],
    mustInOptions: false,
  });
  const kept = await freeInput.tidyValue(99); // 99（dict 段未挂载，不查字典）

  if (hit !== 1 || miss !== undefined || kept !== 99) {
    throw new Error("tidyValue legacy assertion failed");
  }
  if (!(stdHit instanceof Dicts.DictItem) || stdHit.text !== "One") {
    throw new Error("translateValue hit assertion failed");
  }
  if (!(stdMiss instanceof Dicts.DictItem) || stdMiss.value !== undefined) {
    throw new Error("translateValue miss assertion failed");
  }
}

void main();
```

## 注意事项

- **查询取消的真实边界**：`ctrlAbort` 初始是 `ref(new AbortController())` 且完成后**不清空**。`dict` 段每次
  执行若 `ctrlAbort.value` 非空会先 `abort('Cancel Last Query in use-value-input.ts')` 再新建 controller，
  把新 `signal` 传给 `dict.getStdItem`（`use-value-input.ts:134-142`）。因此上一次已完成的加载收到的那个
  `signal` 会在下一次执行时被置为 `aborted=true`；但默认 `dft_get_item`、Match item loader 都不检查
  `signal.aborted`，`tidyValue` 自己在 `await getStdItem` 后也不检查、不丢弃旧结果，而是继续跑 `tail` 并向
  自己的调用方 resolve。`tidyValue` 不直接写组件 UI 状态，慢旧结果是否覆盖新输入完全取决于调用方怎么
  处理各个返回的 Promise——需要严格「只认最新输入」时，调用方要自行记录调用序号或只应用最后一次结果。
- **`renderHint` 字符串走 `Tmpl.parse`**；函数形态则直接作为模板渲染器；不要在 `boxVars` 里依赖同名
  `hint` 键（会被当前输入覆盖）。注意它的输出是 `getStdItem` 的**查项键**，若要按关键字过滤候选列表，请用
  `dict.queryData` 或 `useOptionsReloading`。
- **`mustInOptions` 各链口径不同**：`tidyValue`、`translateValue`、box3 提交链对未命中值的处理各不相同，
  统一对照见 [字典模型 · 各链 `mustInOptions` 对照主表](../../10.concepts/06-dict-model.md)。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-value-input.ts` —— 本 hook 实现。
  - `src/lib/_features/use-options.ts` —— 字典构建基础 `useOptions`。
  - `src/lib/_features/use-value-box.ts` —— 聚合本 hook 的 ValueBox 特性（当前无组件调用）。
- **相关文档**
  - 字典数据模型、`mustInOptions` 各链主表与 `OptionsProps` 字段：[字典模型](../../10.concepts/06-dict-model.md)。
  - 现行输入盒子的值处理管道：[use-value-pipe](./use-value-pipe.md)。
  - `StrCaseMode` 大小写转换模式：[10-str](../../20.core-utils/10-str.md)。
