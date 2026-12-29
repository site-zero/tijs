---
title: use-format-value 值格式化
keywords: [hook, useFormatValue, use-format-value, format, 格式化, 模板, Tmpl, valueKeyOfVars, vars, FormatValueFeature]
status: draft
---

# `use-format-value` 值格式化

## 解决什么问题

同样的值，不同控件展示口径可能差很多：金额要带货币符号、数量要拼成"共 N 条"、
带选项的盒子要把值和选项文本拼成"张三（10001）"。`useFormatValue` 根据 `format` 的形态
（缺省 / 字符串模板 / 函数）生成一个格式化函数 `(input, item?) => string`，把当前显示文本/值与
可选的选项对象一起渲染成最终展示字符串。

## 适用组件

**当前无组件直接声明 `FormatValueProps` 并调用本 hook**：全仓库内 `useFormatValue(` 的唯一调用点是
`src/lib/_features/use-value-box.ts:212`（`useValueBox` 内部组装），而 `useValueBox` 本身也没有组件调用方
（见 [use-value-box](./use-value-box.md) 的现状说明）。因此 `format`/`vars`/`valueKeyOfVars` 不是
`TiInput` 等现行组件的公开 Props；组件层相近的显示格式化在各自 box 链实现里处理。

## 输入 Props

`FormatValueProps`（声明于 `use-format-value.ts`）：

- **`vars?: Vars`** —— 格式化上下文：模板里除当前值键外的占位变量从这里取。
- **`valueKeyOfVars?: string`** —— 把当前值放进上下文时用的键名，缺省 `"val"`；当你的 `vars` 已经有一个 `val`
  键不想被覆盖时，换成 `_val2_` 这类名字（`vars` 原有同名键仍会被当前值覆盖在该键名下）。
- **`format?: string | ((input: any, item?: Vars) => string)`** —— 格式化器：
  - 字符串：当作 `Tmpl` 模板渲染，上下文为 `{ ...cloneDeep(vars), [valueKeyOfVars || 'val']: 当前值 }`。
  - 函数：接收 `(input, item)`——`input` 是拼好的上下文对象（同样含 `[valueKeyOfVars]: 当前值`），
    `item` 是调用格式化器时传入的第二参数 `item?: Vars`，可缺省。
    在 `useValueBox` 中，第二参数传的是 **`{ ...textOrItem.toOptionItem() }` 普通选项对象**
    `{ value, text, icon, tip }`（`use-value-box.ts:291,306`），**不是 `DictItem` 类实例**（没有 `.toOptionItem()`
    方法）；直接单独调用 `formatValue(input, item)` 时传什么第二参数就由调用方决定。

## 返回值 API

返回 **`FormatValueFeature = (input: any, item?: Vars) => string`**（`use-format-value.ts:57-59`）：

- **`format` 缺省（`_.isNil(format)`）**：走默认 `nilFormat`，即 `Str.anyToStr(input)`。
- **`format` 为字符串**：走 `strFormat`——`Tmpl.parse(format)` 编译模板（每次格式化时都新建上下文对象
  `c = _.cloneDeep(vars) ?? {}` 再 `c[valueKeyOfVars || 'val'] = input`），返回 `tmpl.render(c)`。
- **`format` 为函数**：同样先深拷贝 `vars` 并写入 `c[k] = input`，再以 `(c, item)` 调用该函数返回结果。

hook 还接受第二个可选参数 `options: FormatValueOptions`，可整体替换 `nilFormat` 与 `strFormat` 两个默认实现
（注意函数形态的 `format` 不走 `strFormat`，始终走上面第 3 种内联逻辑），一般调用方不需要。

## 配合使用

- **与 `useValueBox`**：ValueBox 在 `doUpdateText` 里用 `formatValue(text, item)` 的输出写 `state.boxInputing`；
  若格式化器抛错，`useValueBox` 只打印警告并保留旧 `boxInputing`（见 [use-value-box](./use-value-box.md)）。
- **与模板引擎**：字符串模板语法来自 `Tmpl.parse`，占位符写法为 `${...}`（与仓库 `Tmpl` 一致）。

完整可编译调用示例（合并模板、键改名、函数三种形态）：

```ts
import { useFormatValue } from "@site0/tijs";

// 1. 模板形态：值默认注入到 ${val}
const fmt = useFormatValue({
  format: "共 ${count} 条，当前页 ${val}",
  vars: { count: 128 },
});
const s1 = fmt(3); // "共 128 条，当前页 3"

// 2. 上下文键冲突时改名
const fmt2 = useFormatValue({
  format: "${_val2_} / ${total}",
  valueKeyOfVars: "_val2_",
  vars: { val: "旧的业务值", total: 100 },
});
const s2 = fmt2(7); // "7 / 100"（vars.val 保持不变）

// 3. 函数形态：第一个参数是上下文，第二参数是普通选项对象 item（可缺省）
const item = { value: "10001", text: "张三" };
const fmt3 = useFormatValue({
  format: (ctx, item) => (item ? `${item.text}（${ctx.val}）` : `${ctx.val}`),
});
const s3 = fmt3("10001", item); // "张三（10001）"
const s4 = fmt3("none"); // "none"

// 4. format 缺省时直接 Str.anyToStr
const fmtDft = useFormatValue({});
const s5 = fmtDft(42); // "42"

if (s1 !== "共 128 条，当前页 3" || s2 !== "7 / 100" || s3 !== "张三（10001）" || s4 !== "none" || s5 !== "42") {
  throw new Error("useFormatValue example assertion failed");
}
```

## 注意事项

- **`vars` 每次调用都会被深拷贝**：不会污染调用方传入的上下文对象；但 `vars` 里的函数无法被深拷贝保留
  （取决于深拷贝实现，模板变量尽量放可 JSON 化的普通数据）。
- **函数形态的第一个参数是上下文对象而非裸值**：自定义函数里从 `ctx[valueKeyOfVars ?? 'val']`（默认 `ctx.val`）
  取当前值，`item` 只在第二参数传入时存在，函数内部应写 `item ? ... : ...` 判空兜底。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-format-value.ts` —— 本 hook 实现。
  - `src/lib/_features/use-value-box.ts` —— 内部消费方。
- **相关文档**
  - 聚合本 hook 的 ValueBox 特性：[use-value-box](./use-value-box.md)。
  - 模板引擎 `Tmpl` 占位符语法：[120-tmpl](../../20.core-utils/120-tmpl.md)。
