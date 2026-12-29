---
title: use-class-style 类名与样式合并
keywords: [hook, useClassStyle, use-class-style, className, style, CssUtils, 类名合并, 内联样式, CommonProps]
status: draft
---

# `use-class-style` 类名与样式合并

## 解决什么问题

`useClassStyle` 把组件的 `className` 与一个按参数计算出的附加类名规则合并成对象语法，并把 `style` 规整成 Vue 可用的内联样式对象（`src/lib/_features/use-class-style.ts:19-29`）。它适合在弹层、图标单元等内部 hook 里快速拼出「固定类 + 条件类」和行内样式。

> **关键限制（先读）**：它是同步一次性计算，**本身不返回 `computed`/`ref`**。组件 props 或外部状态变化时，若直接把返回结果缓存为普通常量，类名与样式不会自动更新；要响应变化请包在 `computed` 里调用。

## 适用组件

- **直接调用方**：包内没有任何 `.vue` 组件直接调用 `useClassStyle`；它的内部调用方是 `useIconText`（`src/lib/_features/use-icon-text.ts:119,124,129`），用于分别生成图标单元与文字单元的类名。
- **公开 Props 的关系**：`ClassStyleFeatureProps` 是 `Pick<CommonProps, 'className'> & { style?: Vars }`（`src/lib/_features/use-class-style.ts:4-7`）。许多组件都公开 `CommonProps` 的 `className`/`style`（`src/_type/core-types.ts:976-978`），但**并不都经过本 hook**：例如 `TiTable` 在 `src/lib/view/table/TiTable.vue:144` 直接调用 `CssUtils.mergeClassName`。
- 因此 `useClassStyle` 是库内共享的类名/样式合并入口之一，而不是组件 `className`/`style` 的唯一处理管道。

## 输入 Props

`useClassStyle<T>(props, evalClass?, payload?)`（`src/lib/_features/use-class-style.ts:16-29`）接收三个参数：

- `props`（必传，`ClassStyleFeatureProps`）：
  - `className?: CommonProps['className']`：静态字符串、字符串数组或 `{ 类名: 布尔 }` 对象等类名描述，原样交给 `CssUtils.mergeClassName`。
  - `style?: Vars`：内联样式对象，交给 `CssUtils.toStyle` 规整。
- `evalClass?: Convertor<T | undefined, any>`：可选类名求值函数，接收 `payload`（以及可选上下文参数）并返回 `className` 片段；不传则不附加条件类。
- `payload?: T`：传给 `evalClass` 的数据载荷（例如聚焦态布尔值、行状态等）。

## 返回值 API

返回普通对象 `ClassStyleFeature`（`src/lib/_features/use-class-style.ts:9-12`），共 2 个键：

- `className?: Vars`：由 `CssUtils.mergeClassName(props.className, evalClass?.(payload))` 合并得到的类名对象（`src/lib/_features/use-class-style.ts:21-24`）。
- `style?: Vars`：由 `CssUtils.toStyle(props.style)` 生成的样式对象（`src/lib/_features/use-class-style.ts:25`）。

## 配合使用

下面示例在纯函数中同步合并 `panel` 与按 `focused` 求值的 `is-focus`，参数 `payload` 传 `true`（示例所在环境需已能解析包根导入 `@site0/tijs`）：

```ts
import { useClassStyle } from '@site0/tijs';

// 同步一次性合并 className 与 style；在组件里可包 computed 跟随 props 变化
export function demoClassStyle() {
  const props = { className: 'panel', style: { width: '120px' } };
  const feature = useClassStyle(
    props,
    (focused?: boolean) => ({ 'is-focus': !!focused }),
    true,
  );
  return feature; // { className: { panel: true, 'is-focus': true }, style: { width: '120px' } }
}
```

如需在 Vue 组件中响应变化，把上述调用包在 `computed` 中并在模板里用 `:class="unit.className"`、`:style="unit.style"` 绑定即可；纯文本场景不要对每次渲染复用旧快照。

## 注意事项

- `evalClass` 的类型声明是 `Convertor<T | undefined, any>`，调用时传入的是 `payload`（可能为 `undefined`），写求值函数时对可选值做兜底（如示例中的 `!!focused`）。
- 本函数不修改传入的 `props`；但返回的 `style`/`className` 是否需要深拷贝取决于下游 `CssUtils` 的实现，不要把它当不可变常量跨组件共享。
- 与 `usePrefixSuffix`、`useIconText` 配合时，它们内部各自调用 `useClassStyle` 生成单元类名，外部不需要重复叠加同名 hook。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-class-style.ts`
  - `src/core/web/web-css-utils.ts`
  - `src/lib/_features/use-icon-text.ts`
- **相关文档**
  - [共享 Props](../../10.concepts/02-common-props.md)
  - [样式体系](../../10.concepts/05-style-system.md)
  - [use-icon-text 图标文字单元](use-icon-text.md)
