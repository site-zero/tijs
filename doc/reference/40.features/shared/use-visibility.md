---
title: use-visibility 显隐与禁用判定
keywords: [hook, useVisibility, use-visibility, visibility, visible, hidden, disabled, enabled, isHidden, isDisabled, TiMatch]
status: draft
---

# `use-visibility` 显隐与禁用判定

## 解决什么问题

`useVisibility` 为操作项、字段、菜单项等配置提供成对的显隐与禁用条件判定：把 `visible`/`hidden` 编译成 `isHidden(vars)`，把 `enabled`/`disabled` 编译成 `isDisabled(vars)`（`src/lib/_features/use-visibility.ts:64-82`）。它支持 `Match` 规则，因此可以按行数据、权限上下文或运行时变量决定某个动作是否出现/可点。

> **关键规则一句话**：对 `isHidden` 而言，`hidden` 是「是（命中即隐藏）」、`visible` 是「否（命中即不隐藏）」；**两者同时声明时先测 `hidden`**（`src/lib/_features/use-visibility.ts:30-37`），命中 `hidden` 返回 `true`，否则若命中 `visible` 返回 `false`，都不命中回退 `false`。`isDisabled` 同理，`disabled` 先于 `enabled` 测试。两套判定的最终默认值 `dft` 都写死为 `false`（`:69-80`）。

## 适用组件

`VisibilityProps`（`core-types.ts:1095`，含 `visible?`/`hidden?`/`disabled?`/`enabled?`）声明在配置项类型上，**不是组件通用 Props**（多数组件 `XxxProps` 并不继承它）：

- **公开声明了这些字段的配置项类型**：如 `ActionBarItem`（`core-types.ts:1162`）、`SideBarItem`（`lib-types.ts:62`）、`GridFieldsInput`（`ti-grid-fields-types.ts:168`）等。你在 ActionBar 配置、侧边栏配置或 GridFields 字段配置里写 `visible`/`hidden`/`disabled`/`enabled` 是公开支持的。
- **内部调用位置**：字段构建器 `build-grid-field.ts:67`、操作栏构建 `build-action-bar-items.ts:271`、侧边栏项 `use-sidebar-item.ts:42`、校验构建 `build-validation.ts:26` 以及旧筛选逻辑 `view/filter/_old/use-filter.ts:165`。
- 普通业务组件根 props 上写 `visible` 不会自动走 `useVisibility`（除非该组件文档明确声明支持）；通用组件显隐请用 Vue 的 `v-if`/`v-show`。

## 输入 Props

`useVisibility(props: VisibilityProps, traceName: string)`（`src/lib/_features/use-visibility.ts:64-67`）：

- `props.hidden?` / `props.visible?`：传给 `Match.parse` 的条件（仅当非 `null`/`undefined` 时才 `Match.parse`，`:26-27`）。
- `props.disabled?` / `props.enabled?`：禁用侧对称条件。
- `traceName: string`：追踪名称字符串（第二参数**必传**，内部拼入 `_traceName` 传给 `buildMatcher`，当前用于命名/调试上下文）。

## 返回值 API

返回 `VisibilityFeature`（`src/lib/_features/use-visibility.ts:10-13`），含 2 个函数：

- `isHidden(vars: Vars): boolean`：
  - 只传 `hidden`：命中返回 `true`，未命中返回 `false`（`:41-45`）；
  - 只传 `visible`：命中返回 `false`，未命中返回 `true`（`:49-53`，即只声明 `visible` 时未命中会被视为隐藏！）；
  - 两者都传：先测 `hidden`（真→`true`），再测 `visible`（真→`false`），都不命中返回 `false`；
  - 都不传：恒返回 `false`（`:56`）。
- `isDisabled(vars: Vars): boolean`：把上面 `hidden`→`disabled`、`visible`→`enabled` 代入同一状态机。

## 配合使用

下面示例演示同时传 `hidden` 与 `visible` 时的优先级，以及单独声明 `disabled` 时的禁用判定，返回 `{ hiddenWhenCollapsed: true, hiddenWhenPinned: false, hiddenDefault: false, guestIsDisabled: true }`：

```ts
import { useVisibility } from '@site0/tijs';

export function demoVisibility() {
  // 「是」hidden 与「否」visible 成对：hidden 命中优先隐藏，visible 命中优先显示，都不命中回退 false
  const vis = useVisibility({ hidden: { collapsed: true }, visible: { pinned: true } }, 'panel-1');
  const guestDisabled = useVisibility({ disabled: { role: 'guest' } }, 'btn-1');
  return {
    hiddenWhenCollapsed: vis.isHidden({ collapsed: true }),
    hiddenWhenPinned: vis.isHidden({ pinned: true }), // visible 命中但未命中 hidden -> false
    hiddenDefault: vis.isHidden({}),                  // 都不命中 -> 缺省 false
    guestIsDisabled: guestDisabled.isDisabled({ role: 'guest' }),
  };
}
```

注意上面表格之外的直觉陷阱：如果只传 `{ visible: { pinned: true } }`，那么 `{ collapsed: true }`（既非 pinned）代入 `isHidden` 会得到 **`true`（隐藏）**——因为只声明 `visible` 时「未命中 visible」就落到 `else` 分支返回 `true`（`:49-53`）。

## 注意事项

- 「只传 `visible` 时非匹配项被隐藏」是合理但容易被误写的点：写条件时先想清楚你要白名单（只传 `visible`）还是黑名单优先（传 `hidden` 或成对传）。
- 判定函数不是响应式的，但每次调用都实时读取传入的 `vars`；把响应式状态（如 `state.collapsed`）放进 `vars` 后在模板 `computed` 中调用 `isHidden(...)` 即可获得响应式结果。
- `traceName` 是必传位置参数，漏传时 TypeScript 编译报错；纯 JS 调用漏传不影响判定逻辑，但应显式给出便于定位的配置名。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-visibility.ts`
  - `src/_type/core-types.ts`
  - `src/lib/shelf/grid-fields/build-grid-field.ts`
  - `src/lib/action/actionbar/build-action-bar-items.ts`
- **相关文档**
  - [共享 Props](../../10.concepts/02-common-props.md)
