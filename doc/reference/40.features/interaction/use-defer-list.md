---
title: use-defer-list 延迟处理队列
keywords: [hook, useDeferList, use-defer-list, defer, 延迟队列, blur, 防抖, change, 选项选择]
status: draft
---

# `use-defer-list` 延迟处理队列

## 解决什么问题

`useDeferList` 是一个轻量的延迟动作队列（`src/lib/_features/use-defer-list.ts:20-47`）：输入框在 `blur`/`change` 时先把「关闭下拉、同步值」等收尾动作 `addDefer` 挂起；若随后用户点击了下拉选项，点击处理里先 `clearDefer()` 放弃这批收尾，直接完成选择；若用户按 Enter/Tab 或真正离开输入框，再 `tryDeferList()` 顺序执行挂起动作。它解决的是「blur 早于选项 click 导致 DOM 被提前销毁、点不到选项」这一经典冲突。

> **关键限制（先读，`T04-F20`）**：`tryDeferList` 只有在**全部执行完**后才把队列清空为 `[]`（`src/lib/_features/use-defer-list.ts:32-40`）。如果中途某个动作同步抛错或 `await` 的 Promise reject，后面的清空语句**不会执行**——已执行过的项仍留在队列里，下一次重试 `tryDeferList()` 会**从头重复执行已跑过的副作用**。

## 适用组件

- **包内使用位置（内部机制，非组件公开 Props）**：
  - `use-ti-input-box3-api.ts:53`（InputBox3 的 api hook 内部使用，并在 api 返回对象中以 `DeferList` 键暴露，见 `:473`）；
  - `use-input-combo-api.ts:44`（Combo 输入 api hook 内部使用，见 `:340`）。
- 组件使用者**不能**通过给 `TiInputCombo` 传 `deferList` prop 来配置它；它是输入组件内部用来协调 blur/change 与选项点击时序的工具。
- 业务层若在自己的输入组合组件或弹窗里遇到同类「blur 先跑、click 后跑」竞争，可直接调用 `useDeferList()`。

## 输入 Props

`useDeferList()` 无参数（`src/lib/_features/use-defer-list.ts:20`）。内部状态是 `ref<Function[]>([])`。它接收的入参都在方法上（见下节）。

## 返回值 API

返回 3 个方法（`src/lib/_features/use-defer-list.ts:41-46`）：

- `addDefer(deferFn: Function)`：把函数 push 到当前队列尾部（同步执行，立即 push）。
- `clearDefer()`：把内部队列引用替换为一个新的空数组 `_defer_list.value = []`（丢弃当前所有挂起项）。
- `tryDeferList(): Promise<void>`：按当前队列顺序 `for (let deferFn of _defer_list.value)` 遍历（`:33`）：
  - 若 `isAsyncFunc(deferFn)` 为真则 `await deferFn()`（`:34-35`）；
  - 否则直接同步调用 `deferFn()`（**不 `await` 返回值**，`:36-38`）；
  - 循环正常结束后 `_defer_list.value = []`（`:40`）。

## 配合使用

下面示例演示 blur 挂起清理 → 点击选项先 `clearDefer` 再立即选择 → 回车 `tryDeferList` 时不执行已取消项；随后再次 blur 挂起，回车立即顺序执行并清空队列。返回 `['pick:opt-1', 'closeOptions', 'syncValue']`：

```ts
import { useDeferList } from '@site0/tijs';

export async function demoDeferList() {
  const defer = useDeferList();
  const log: string[] = [];

  // blur / change：把清理动作挂起
  const onBlur = () => {
    defer.addDefer(() => { log.push('closeOptions'); });
    defer.addDefer(async () => { log.push('syncValue'); });
  };
  // 点击选项：放弃挂起的清理，直接选择
  const onPickOption = (id: string) => {
    defer.clearDefer();
    log.push(`pick:${id}`);
  };
  // 回车：立即顺序执行队列
  const onEnter = async () => {
    await defer.tryDeferList();
  };

  onBlur();
  onPickOption('opt-1'); // clearDefer 使接下来的 tryDeferList 不会执行挂起项
  await onEnter();

  onBlur();
  await onEnter();       // 再次 addDefer 后会顺序执行并清空队列
  return log;
}
```

若动作里包含 `async` 函数，请写成真正的 `async` 函数表达式/声明（`async () => { ... }`），确保它返回的 Promise 被队列等待；若需要捕获异常防止队列残留，可在任务内部自行 `try/catch` 或在调用 `tryDeferList` 外层捕获后决定重试前是否 `clearDefer()`。

## 注意事项

- **`isAsyncFunc` 只认原生 AsyncFunction**：底层 `util-lang.ts:477-481` 判断函数构造器是否为 `AsyncFunction`。一个普通 `function () { return somePromise(); }` 或 `() => fetch(...)`（返回 Promise 的普通箭头函数）会返回 `false`，于是 `tryDeferList` 只同步调用它而**不等待 Promise settle** 就继续跑后续项并清空队列。依赖执行顺序的任务务必显式声明 `async`。
- **异常后队列不清空的重复副作用**：队列抛错中断时已经执行过的项不会从队列剔除。重试前若不希望重复执行，先手动 `clearDefer()` 再重新安排剩余任务。
- **循环中增删队列的效果不同**：`clearDefer` 是替换为新数组引用，而 `for...of` 迭代器仍绑定开始循环时的原数组——在任务函数内部调 `clearDefer()` **不会中断**本轮已经开始的遍历（后续项照常跑完，结束时队列再被置空）；`addDefer` 是向 `_defer_list.value` push，若未换引用则会 push 到正在被遍历的数组尾部，新增项可能被同一次 `for...of` 继续执行。请勿在队列任务内部混用它们而未测试。
- 队列本身不做防抖/节流计时；延迟效果完全来自「等事件处理链后面再手动调 `tryDeferList` 或 `clearDefer`」。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-defer-list.ts`
  - `src/lib/input/box3/use-ti-input-box3-api.ts`
  - `src/lib/input/combo/use-input-combo-api.ts`
- **相关文档**
  - [TiInputCombo 复合输入框](../../30.components/input/ti-input-combo.md)
