---
title: use-icon-text 图标文字单元
keywords: [hook, useIconText, use-icon-text, IconText, icon, text, hoverIcon, hoverText, 图标, 文字单元, 可点击]
status: draft
---

# `use-icon-text` 图标文字单元

## 解决什么问题

`useIconText` 把「一个图标 + 一段文字」封装成带 hover 切换、点击事件分发、提示与类名合并的视图单元（`src/lib/_features/use-icon-text.ts:22-178`）。它常被按钮前缀/后缀、道路障碍提示单元等内部复用，减少重复的图标状态切换逻辑。

> **关键限制（先读）**：`useIconText` 返回的是一次性快照对象，不是深响应式代理；hover 状态或 props 变化后必须把调用包在 `computed` 里重新求值。另外内部 `setIconHover` 在 `:167` 留有 `console.log` 调试输出（现状如实说明）。

## 适用组件

- **组件间接使用**：`TiRoadblock` 通过 `use-roadblock.ts:95` 间接使用 `useIconText`，且 `RoadblockProps` 公开继承 `IconTextProps`（`ti-roadblock-types.ts:10`）。因此 `TiRoadblock` 公开支持 `icon`、`text`、`hoverIcon` 等 `IconTextProps` 字段。
- **hook 内部使用**：`usePrefixSuffix` 内部调用两次 `useIconText`（`src/lib/_features/use-prefix-suffix.ts:95,121`），分别构建 `Prefix` 和 `Suffix` 单元；因此 `usePrefixSuffix` 的前/后缀图标文字行为继承了本 hook 的语义（以及它的快照特性）。
- `IconTextProps` 声明在各组件自己的 `*Props` 中继承才生效；没有声明继承 `IconTextProps` 的组件不能通过传 `hoverIcon` 获得本 hook 能力。

## 输入 Props

`useIconText( state, props, options )`（`src/lib/_features/use-icon-text.ts:22-35,81-178`）：

- 第 1 参 `state`：外部传入的交互状态对象（通常 `reactive`），含 `iconHovered`、`textHovered` 等布尔字段；hook 读取它来派生当前 `icon`/`text`。
- 第 2 参 `props`（`IconTextProps`）：
  - `icon?` / `text?`：默认图标与文本。
  - `hoverIcon?` / `hoverText?`：悬停时替换显示的图标/文本；是否进入可悬停态由 `canHoverIcon` 等派生字段反映。
  - `iconClickable?` / `textClickable?`：是否允许点击并派发对应事件。
  - 其他 `IconTextProps` 中的类名、提示相关字段按 `src/lib/_features/use-icon-text.ts:81-178` 合并进单元对象。
- 第 3 参 `options`：
  - `emit: (event: string) => void`：事件发射回调。
  - `emitIcon`、`emitText`：点击图标/文字时向外发出的具体事件名（例如 `'click-icon'`、`'click-text'`）。

## 返回值 API

返回视图单元对象（`src/lib/_features/use-icon-text.ts:81-178`），主要字段与方法：

- `icon` / `text`：当前应显示的图标与文本（当外部 `state` 中对应 hover 标志为真且配置了 hover 值时切换为 hover 值）。
- `canHoverIcon` / `canHoverText`（`:93-94`）：源码定义为 `showIcon && (props.iconClickable ?? false)` 与 `showText && (props.textClickable ?? false)`——**由「图标非空 + `iconClickable`」决定**（并不要求配置了 `hoverIcon`）。
- `OnClickIcon()`（`:156-160`）：仅当 `showIcon && canHoverIcon && emit && emitIcon` 全部满足才调用 `emit(emitIcon)`，即**必须传了 `iconClickable: true` 且 `icon` 非空**才会发事件；`OnClickText`（`:161-165`）同理要求 `textClickable: true`。
- `setIconHover(hovred)` / `setTextHover`（`:166-176`）：**仅当 `canHoverIcon` / `canHoverText` 为真**才写入外部 `state.iconHovered` / `state.textHovered`（`setIconHover` 还带一行 `console.log`）。若 `iconClickable` 未开，直接改 `state.iconHovered = true`（如 B04 示例）虽然能绕过 `setIconHover` 改状态，但 `OnClickIcon` 的发射条件仍取决于 `iconClickable`。
- 类名/样式/提示等已组装好的模板绑定数据：图标单元与文字单元内部通过 `useClassStyle` 合并（`:119,124,129`）。

## 配合使用

下面示例在 `computed` 中构建单元：先点击图标发出 `'click-icon'`，再把 `state.iconHovered` 置为 `true` 触发重算，使 `icon` 切到 `'fas-times'`。返回 `{ clicked: ['click-icon'], hoverIconAfter: 'fas-times', canHoverIcon: true }`：

```ts
import { computed, reactive } from 'vue';
import { useIconText } from '@site0/tijs';

export function demoIconText() {
  const state = reactive({ iconHovered: false, textHovered: false });
  const sent: string[] = [];

  // useIconText 返回一次性快照对象，放进 computed 才能在 state / props 变化时重算
  const unit = computed(() =>
    useIconText<'click-icon', 'click-text'>(
      state,
      { icon: 'fas-search', text: '查找', iconClickable: true, hoverIcon: 'fas-times' },
      { emit: (e) => sent.push(e), emitIcon: 'click-icon', emitText: 'click-text' },
    ),
  );

  unit.value.OnClickIcon(); // 可点击，发出 'click-icon'
  state.iconHovered = true; // computed 重新求值，icon 切换为 hoverIcon
  return { clicked: sent, hoverIconAfter: unit.value.icon, canHoverIcon: unit.value.canHoverIcon };
}
```

若把 `useIconText` 用在自定义渲染组件里，模板中需绑定它返回的单元字段与事件方法（如 `onClick` 对应它的点击方法、`:class`/`:style` 对应合并结果），并确保 `emit` 回调接到组件的 `emit` 或业务分发器。

## 注意事项

- 不要在组件 setup 顶层只执行一次 `const unit = useIconText(...)` 就期望 hover 切换图标；示例中包 `computed` 是必要写法。
- 点击事件名由第 3 参 `emitIcon`/`emitText` 决定，不写死为 `'click'`；泛型参数 `useIconText<...>` 用来约束这两个自定义事件名。
- `setIconHover` 直接改外部传入的 `state` 对象；若外部传的是普通非响应式对象，改动后不会触发 Vue 重渲染。
- `IconTextProps` 常被 `PrefixSuffixProps` 或组件 props 引用；组件是否公开支持某字段，以该组件 `XxxProps` 类型声明为准。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-icon-text.ts`
  - `src/lib/_features/use-prefix-suffix.ts`
  - `src/lib/view/roadblock/use-roadblock.ts`
- **相关文档**
  - [共享 Props](../../10.concepts/02-common-props.md)
  - [国际化 i18n](../../10.concepts/04-i18n.md)
  - [use-prefix-suffix 前后缀单元](use-prefix-suffix.md)
  - [use-class-style 类名与样式合并](use-class-style.md)
