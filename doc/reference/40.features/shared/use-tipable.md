---
title: use-tipable 悬浮提示挂载
keywords: [hook, useTipable, use-tipable, Tipable, tip, 提示, tooltip, 悬浮提示, data-tip, TipBox]
status: draft
---

# `use-tipable` 悬浮提示挂载

## 解决什么问题

`useTipable` 为元素接入 TiJS 的 `data-tip` 悬浮提示协议：注册一条提示内容，返回 `{ 'data-tip': '::数字id' }` 配置，支持原地替换提示内容与主动注销（`src/lib/_features/use-tipable.ts:14-67`）。元素模板只要展开 `TipDataConfig.value` 并确保全局提示 watcher 已启动，就能由统一 TipBox 接管悬浮浮层。

> **关键限制（先读）**：`useTipable()` **不接收 props 参数**（旧签名若写 `useTipable(props)` 属于误传）；`registerTip` 依赖库的全局提示 API 与 TipBox 监听机制。仅绑定 `data-tip` 属性本身不等于浮层一定会弹出——全局 watcher 的启动、TipBox 容器挂载与 `delay` 处理由提示子系统控制（见注意事项）。另外它只负责提示，不替代组件 `readonly`/`disabled` 判断。

## 适用组件

- **公开 Props 支持的组件（仅 2 个直调消费方）**：
  - `TiToggle`：`src/lib/input/toggle/TiToggle.vue:38-55` 内部调用 `useTipable`，把 `props.tipable` 传给 `registerTip`（`:43`），在 `onBeforeUnmount` 注销（`:48-50`），模板 `v-bind="_tip.TipDataConfig.value"`（`:55`）。`ti-toggle-types.ts:15` 公开声明 `tipable?: TipableProps`。
  - `TiCheck`：`src/lib/input/check/TiCheck.vue:46-67` 同样在 `:51` 传 `tipable`、`:56-58` 卸载注销、`:66` 展开 `TipDataConfig.value`。`ti-check-types.ts:9` 公开声明 `tipable?: TipableProps`。
- `TipableProps` 类型定义为 `Omit<TipBoxProps, 'content'>`（`src/lib/_features/use-tipable.ts:5`），即 `TipBoxProps`（`src/lib/_tipbox/lib-tip-types.ts:70-133`）中除 `content` 以外的定位、延时等配置。内容字符串通过 `registerTip` 的第 1 参传入，配置对象里**不写 `content`**（类型上也 Omit 掉了）。
- 其他组件未直调 `useTipable`；若它们支持提示，走的是各自的 `tip`/`title` 或原生属性通道，不能把本页的 `tipable` 当作所有组件通用 prop。

## 输入 Props

- hook 本身签名：`useTipable()` 无参数（`src/lib/_features/use-tipable.ts:14`）。
- `TipableApi` 的方法入参（`src/lib/_features/use-tipable.ts:27-52`）：
  - `registerTip(tipContent: string | null | undefined, tipConifg?: TipableProps)`（参数名源码拼写为 `tipConifg`，位置参数调用不受影响）：
    - `tipContent` 为 falsy（`''`/`null`/`undefined`）：直接调用 `deposeTip()` 注销现有提示（`:32-35`），不会注册空提示；
    - 已有 `_tip_id` 时：调 `_tipApi.replaceTip(id, { ...tipConifg, content: tipContent })` **原地替换**，`data-tip` 中的 id 不变（`:37-42`）；
    - 否则：调 `_tipApi.addTip({ ...tipConifg, content: tipContent })` 新建并记录 `_tip_id`（`:46-50`）。
  - `TipableProps` 常用字段见 `src/lib/_tipbox/lib-tip-types.ts:70-133`（如示例使用的 `dockMode: 'V-bottom'` 等 `TipBoxProps` 字段）。

## 返回值 API

返回 3 个键（`src/lib/_features/use-tipable.ts:62-66`）：

- `TipDataConfig`：一个 Vue `ComputedRef`，已注册时值为 `{ 'data-tip': '::' + _tip_id }`（`::` 前缀格式，`:19-25`），未注册时值为 `undefined`。
- `registerTip(tipContent, tipConifg?)`：注册 / 替换 / 清空注销三合一入口。
- `deposeTip()`：若已注册则调 `_tipApi.removeTip(_tip_id)` 并把 `_tip_id` 重置为 `undefined`；未注册时直接早退（`:54-58`）。

## 配合使用

下面示例注册提示后检查 `data-tip` 以 `::` 开头、更新内容后 id 不变、`deposeTip` 后 `TipDataConfig.value` 变为 `undefined`（读取的是注册状态与配置值，不依赖浮层渲染；若环境未挂载 TipBox watcher，浮层显示与否不影响该返回值）：

```ts
import { useTipable } from '@site0/tijs';

export function demoTipable() {
  const tip = useTipable(); // 不接收 props 参数
  tip.registerTip('保存按钮说明', { dockMode: 'V-bottom' });
  const cfg = tip.TipDataConfig.value as { 'data-tip': string } | undefined;

  tip.registerTip('更新后的说明'); // 已有 tip_id 时走 replaceTip 原地替换，标识不变
  const cfg2 = tip.TipDataConfig.value as { 'data-tip': string } | undefined;

  tip.deposeTip(); // 主动注销（组件里建议配 onBeforeUnmount 调用）
  return {
    dataTipFormatOk: !!cfg?.['data-tip'].startsWith('::'),
    sameIdAfterReplace: cfg?.['data-tip'] === cfg2?.['data-tip'],
    afterDepose: tip.TipDataConfig.value ?? null,
  };
}
```

在自定义组件中标准接法是：`setup` 里 `const tip = useTipable()`；用 `watch` 监听内容并调 `tip.registerTip(text, props.tipable)`（或在 `watchEffect` 中调用）；模板根节点写 `v-bind="tip.TipDataConfig.value"`；最后 `onBeforeUnmount(() => tip.deposeTip())`，写法可直接对照 `TiToggle.vue:38-55`。

## 注意事项

- **全局监听启动现状**：`getAppTipsApi` 背后依赖应用级提示注册表；`use-app-tips.ts` 中的全局事件 watcher（`src/lib/_tipbox/use-app-tips.ts` 的 `watchDocumentForTips`）在 `src/` 内没有自动启动调用（需宿主或入口显式初始化）。`delay` 规则：显式给定的数字或数字字符串 `delay` 优先生效；未指定时默认 800ms，配置了 `modifier` 且未给 `delay` 时默认 0ms 立即显示。组件内通过 `useTipable()` 注册的 Tip 会在组件卸载时自动注销。未启动时 DOM 上的 `data-tip` 只是标记，不一定出现 TipBox 浮层。本示例因此只断言 `TipDataConfig` 配置状态。
- 组件里忘记在 `onBeforeUnmount` 调 `deposeTip()` 会把孤儿提示留在全局提示表中；`TiToggle`/`TiCheck` 已内置清理，自己封装时必须照做。
- `tipable` 是否可传对象类型、可用 `dockMode` 取值等，均以 `src/lib/_tipbox/lib-tip-types.ts:70-133` 的 `TipBoxProps` 类型定义为准；`content` 不在 `TipableProps` 中。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-tipable.ts`
  - `src/lib/_tipbox/lib-tip-types.ts`
  - `src/lib/input/toggle/TiToggle.vue`
  - `src/lib/input/check/TiCheck.vue`
- **相关文档**
  - [共享 Props](../../10.concepts/02-common-props.md)
