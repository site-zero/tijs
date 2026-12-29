---
title: use-value-box 值显示框聚合
keywords: [hook, useValueBox, use-value-box, ValueBox, 输入框, 前后缀, 值翻译, doUpdateValue, doChangeValue, autoPrefixIcon]
status: draft
---

# `use-value-box` 值显示框聚合

## 解决什么问题

一个"既能显示值、又能接收输入"的盒子，除了值本身，还要同时照顾一整组横切能力：只读判断、占位文本、
前后缀图标与文字、值规整与字典翻译、显示格式化。`useValueBox` 把这层编排写在一起：它把
`useValueInput`（字典 + 规整 + 翻译）、`useFormatValue`（显示格式化）、`usePrefixSuffix`（前后缀）
组装起来，在内部维护逻辑值 `state.boxValue` 与显示文本 `state.boxInputing` 的同步规则。

> **现状提示**：当前 `src/` 内没有组件直接调用 `useValueBox`（`src/lib/_features/index.ts` 中
> `export * from './use-value-box'` 上方注释标注它「可能要移除」）。它聚合的 `useValueInput` 也只被
> 本 hook 调用，因此这两者目前都没有现行组件消费者。现行输入盒子（`TiInput` 等）走的是 `input/box3`
> 的 `use-ti-input-box3-api.ts`。本篇描述的是这套公开 hook 自身的设计与真实行为，**不要把它的 Props
> 当作 `TiInput` 等组件的 Props**。

## 适用组件

**当前无组件声明 `ValueBoxProps` 或调用 `useValueBox`**。现行组件可参考的相邻 feature 页：

- box3 `TiInput`：值管道 [use-value-pipe](./use-value-pipe.md)、显示取值 [use-display-text](./use-display-text.md)、
  字典构建 [use-dict](../options/use-dict.md)；
- `TiInputCombo`：同样使用 `useValuePipe`/`useDisplayText`，另配 [use-options-reloading](../options/use-options-reloading.md)
  做 `loadOptions` 异步候选加载。

## 输入 Props

`ValueBoxProps<T>` 是多组 Props 的交叉叠加：

```text
ValueBoxProps = CommonProps
              & ValueInputProps        // 字典、规整、翻译，见 use-value-input
              & FormatValueProps       // format / vars / valueKeyOfVars
              & ReadonlyProps          // readonly
              & PlaceholderProps       // placeholder
              & PrefixSuffixProps      // 前后缀
              & { …下列追加字段… }
```

追加字段（类型声明于 `use-value-box.ts`）：

- **`value?: T`** —— 盒子的初始逻辑值；未声明时用 `tiGetDefaultComPropValue(COM_TYPE, 'value')` 兜底。
  hook 末尾会把 `state.boxValue = props.value`（`:367`）。
- **`autoSelect?: boolean`** —— 类型已声明，当前版本未接线。
- **`prefixIconForClean?: boolean`** —— 前缀图标作为"清除"按钮：非只读时补 `zmdi-close`（若未设 `prefixIcon`）
  并设可点击；点击前缀图标走 `doChangeValue('')`。
- **`suffixIconForCopy?: boolean`** —— 后缀图标作为"复制"按钮：默认补 `zmdi-copy`；点击时复制
  `state.boxValue` 并闪烁盒子。
- **`autoPrefixIcon?: boolean`** —— **只在 hook 初始化时**生效一次（`use-value-box.ts:215-217`）：
  若初始化时 `state.boxIcon` 已有值，把它写入克隆后的 `boxProps.prefixIcon` 用于构建前后缀特性。
  后续 `doUpdateText` 更新了 `state.boxIcon` **不会**自动刷新已生成的 `Prefix` 前缀图标。
- **`useRawValue?: boolean`** —— 命中字典项时**优先**显示 `item.value` 而不是 `item.text`。
- **`getDisplayText?: string | ((item: Vars) => string)`** —— 指定显示文本的取值键或函数；**注意本 hook 里
  `useRawValue` 优先于 `getDisplayText`**（`use-value-box.ts:269-283`：`if (props.useRawValue) ... else if
  (props.getDisplayText) ...`），只有未开 `useRawValue` 时才看 `getDisplayText`。
  - 字符串形态用 `Util.getOrPick(disItem, keyStr, disItem.text)`（`util-lang.ts:109-121`）：支持 `|` 分隔
    依次回退，但回退判据是 `!_.isUndefined(val)`——**`null` 不会触发回退**（会原样返回 `null` 字段值），
    全部键为 `undefined` 时默认回退 `disItem.text`。
  - 函数形态接收的是 `textOrItem.toOptionItem()` 普通对象 `{ value, text, icon, tip }`。
  - 与 [use-display-text](./use-display-text.md) **正好相反**：`useDisplayText` 是 `getDisplayText` 非空时
    优先于 `useRawValue`，且用 `_.isNil` 判空（`null` 也回退、全空返回 `''`）。
- **`useTextWhenFocus?: boolean`** —— 开启后即使聚焦、可编辑，也走翻译后的显示文本而不是原始值。
- **`canInput?: boolean`** —— 与聚焦条件一起决定 `doUpdateText` 是否直接显示原始值。
- **`showCleanOption?: boolean`** —— 本 hook 未直接消费，由选项列表侧 [use-options-filter](../options/use-options-filter.md) 使用。

`props` 在入口处做了 `boxProps = _.cloneDeep(props)`（`:202`），`tidyValue`/`translateValue`/`usePrefixSuffix`
基于这份克隆 `boxProps` 构建，后续外部修改原 `props` 对象不会自动反映到 hook 内部配置。

## 返回值 API

入参为 `state: ValueBoxState<string>`、`props: ValueBoxProps<string>` 与
`options: ValueBoxOptions`（`{ emit, getBoxElement, COM_TYPE }`），返回 `ValueBoxFeature`
（在 `PrefixSuffixFeature` 与 `ValueInputFeature` 之上扩展）：

- **`doUpdateValue(val)`** —— 先**同步**写 `state.boxValue = val`（`:232`），再 `await doUpdateText()`。
- **`doChangeValue(val, tidyModes?)`** —— **只**在只读时忽略、否则 `v = await tidyValue(val, tidyModes)` 后
  `emit('change', v)`（`use-value-box.ts:319-328`）。它**不会**调用 `doUpdateValue`，**不会修改**
  `state.boxValue` 或 `state.boxInputing`（类型注释里写的「1. 修改自身的内部值」与实现不符，以代码为准）。
  外部值要生效需调用方收到 `change` 后自行更新并调 `doUpdateValue`。
- **`doUpdateText()`** —— 重算显示文本，分支细节见下。
- **`OnClickPrefixIcon()` / `OnClickSuffixIcon()`** —— 只读时忽略；按清理/复制或默认事件（如 `click-prefix-icon`）分发。
- **`OnHoverPrefixIcon(hovered)` / `OnHoverSuffixIcon(hovered)`** —— 非只读且可悬浮时写 `state.prefixIconHovered` /
  `state.suffixIconHovered`。

**`doUpdateText` 显示计算顺序**（`use-value-box.ts:238-315`）：

1. 聚焦（`state.boxFocused`）且非只读、`canInput` 为真且未开 `useTextWhenFocus`：直接写
   `state.boxInputing = Str.anyToStr(val)`，不查字典。
2. 否则先 `val = cookValHint(val)`，再 `textOrItem = await translateValue(val)`：
   - `textOrItem instanceof DictItem`（有 `dict` 时恒如此）：按 `useRawValue` → `getDisplayText` →
     `textOrItem.text || textOrItem.value` 顺序选出 `text`，同时写回 `state.boxIcon/boxTip/boxItem`，
     并准备普通对象 `item = { ...textOrItem.toOptionItem() }` 供格式化使用。
   - 非 `DictItem`（无 `dict` 原样返回字符串/值）：`text = textOrItem`，并把 `state.boxIcon/boxTip/boxItem`
     清为 `undefined`。
3. **空文本回退**（`:300`）：`if (!text && !props.mustInOptions) text = Str.anyToStr(val) ?? ''`——这里的
   `mustInOptions` 只控制「翻译结果文本为空时是否回退显示原值」，**不做**候选清空或 `null` 化；为 `true`
   时空 `text` 不回退，直接进入下一步格式化。
4. `state.boxInputing = formatValue(text, item)`（`useFormatValue` 的 `item` 实参是上一步的普通选项对象，
   不是 `DictItem` 实例）。

## 配合使用

- **与 `useValueInput`**：内部已建好 `dict / tidyValue / translateValue / cookValHint` 并一并挂在返回值上。
- **与 `useFormatValue` / `usePrefixSuffix`**：同样在内部组装；`mustInOptions` 在 `tidyValue` 与 `doUpdateText`
  里承担两种不同角色，跨组件口径见 [字典模型 · 各链 `mustInOptions` 对照主表](../../10.concepts/06-dict-model.md)。

完整可编译的最小调用示例：

```ts
import { reactive } from "vue";
import { useValueBox } from "@site0/tijs";
import type { ValueBoxEmits, ValueBoxProps, ValueBoxState } from "@site0/tijs";

const emitted: unknown[][] = [];
const emit = ((...args: unknown[]) => {
  emitted.push(args);
}) as unknown as ValueBoxEmits;

const props: ValueBoxProps<string> = {
  value: "a",
  options: [
    { value: "a", text: "Alpha" },
    { value: "b", text: "Beta" },
  ],
  valueCase: "upperAll",
  mustInOptions: false,
};

const state = reactive<ValueBoxState<string>>({
  boxValue: "a",
  boxInputing: "",
  boxFocused: false,
  boxErrMsg: "",
  prefixIconHovered: false,
  prefixTextHovered: false,
  suffixIconHovered: false,
  suffixTextHovered: false,
  altKey: false,
  ctrlKey: false,
  shiftKey: false,
  metaKey: false,
});

const box = useValueBox(state, props, {
  emit,
  getBoxElement: () => undefined,
  COM_TYPE: "TiInput",
});

async function main() {
  // 外部值变化：写 boxValue 并刷新显示文本
  await box.doUpdateValue("b"); // state.boxValue === "b"，state.boxInputing === "Beta"

  // 用户输入：规整后只 emit，不直接改 boxValue / boxInputing
  await box.doChangeValue("a"); // 触发 emit("change", "A")（valueCase: upperAll）
  const changedPayload = emitted[0]?.[1]; // "A"

  if (state.boxValue !== "b" || state.boxInputing !== "Beta" || changedPayload !== "A") {
    throw new Error("useValueBox example assertion failed");
  }
}

void main();
```

## 注意事项

- **并发显示更新无「最新调用获胜」保护（legacy 行为）**：`doUpdateValue` 先同步写 `state.boxValue = input`
  再 `await doUpdateText()`；`doUpdateText` 在开头把 `state.boxValue` 读进局部变量 `val`（`:240`），
  `await translateValue(val)`（`:259`）后**无条件**写 `state.boxInputing` 等字段，没有请求序号或过期判断。
  并发发起 `doUpdateValue('slow')` 和 `doUpdateValue('fast')` 且 `slow` 后完成时，最终会出现
  `state.boxValue === 'fast'` 但 `state.boxInputing` 被慢响应覆盖成 `'slow'` 对应文本。由于 `useValueBox`
  当前无组件消费，这不会直接冲击现有页面；若业务直接调用本 hook，调用方需自行串行 `await` 或按调用序号
  只应用最新结果（配合查项取消的边界见 [use-value-input](./use-value-input.md) 与
  [字典模型](../../10.concepts/06-dict-model.md)）。
- **格式化抛错时保留旧显示**：`formatValue` 若抛异常，`:310-313` 的 catch 只打印 `console.warn` 并给局部
  变量 `textOrItem` 重新赋值（这之后没有任何写回 `state` 的语句），所以 `state.boxInputing` **保持上一次
  的值不变**。
- **错误 catch 的实际范围**：`doUpdateText` 的 `try/catch`（`:256-264`）能接住 `translateValue` 外层 Promise
  **已 reject** 的异常并回退 `Str.anyToStr(val)`；但 `translateValue` 内部 `new Promise(async ...)` 未捕获的
  加载器 reject 或 `getOptionIcon` 抛错表现为 Promise 悬挂而非 reject（见 [use-value-input](./use-value-input.md)），
  那种情况下 `await translateValue(val)` 会永远等下去，`catch` 接不住。
- **不做响应式重建**：`boxProps` 是深拷贝、值规整与管道在 hook 创建时确定；后续 `props.value` 变化需调用方
  自己 `watch` 并调 `doUpdateValue`，其他 `props` 字段变化需重建 hook 或显式同步。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-value-box.ts` —— 本 hook 实现。
  - `src/lib/_features/use-value-input.ts` —— 本 hook 聚合的值规整/翻译层。
  - `src/lib/_features/use-format-value.ts` —— 本 hook 聚合的格式化层。
  - `src/lib/input/box3/use-ti-input-box3-api.ts` —— 现行输入盒子（`TiInput`）的等价实现。
- **相关文档**
  - 输入值规整管线（`useRawValue`/`getDisplayText` 之外的查值契约）：[use-value-input](./use-value-input.md)。
  - `getDisplayText` 优先于 `useRawValue` 的对照 hook：[use-display-text](./use-display-text.md)。
  - 字典数据模型与 `mustInOptions` 主表：[字典模型](../../10.concepts/06-dict-model.md)。
  - 前后缀/只读/占位等横切 Props：[共享 Props](../../10.concepts/02-common-props.md)。
