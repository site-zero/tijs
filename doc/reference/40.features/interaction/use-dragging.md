---
title: use-dragging 指针拖拽
keywords: [hook, useDragging, use-dragging, Dragging, 拖拽, pointer, 拖拽阈值, onMoving, watchZone, 列宽拖拽]
status: draft
---

# `use-dragging` 指针拖拽

## 解决什么问题

`useDragging` 封装基于 Pointer Events 的拖拽交互：在监听目标（拖拽手柄/列宽拖拽条）上按下指针后，超过启动阈值才把拖拽标记为激活，在拖拽过程中回调 `onMoving` 给出位移与累计偏移，释放时回调结束（`src/lib/_features/use-dragging.ts:170-290`；底层 `Dragging` 类在 `src/lib/_features/drag/dragging.ts`）。常用于列宽调整、分栏拖拽和画布元素拖动。

> **关键限制（先读 `T04-F05` / `H32`）**：位移回调 `ing` 上 `offset` 与 `move` 含义截然不同——**`ing.offset` 是相对按下起点的视口累计坐标差，不乘 `scale`；`ing.move` 是相对上一次位置的单步视口位移，也不乘 `scale`**（`dragging.ts:217-220,229-232`）。计算新宽度/新位置必须用累计量 `startWidth + ing.offset.x`；旧示例写成 `startWidth + ing.move.x` 会让尺寸只加最后一步位移而严重缩水。另外：hook 的 `DraggingOptions` **没有 `watchMode` 字段**，越区模式要在 `onReady` 回调里给 `ing.watchMode` 赋值（见下）。

## 适用组件

- **源码入口与内部使用**：`useDragging`/`Dragging` 是公开导出的拖拽工具（包根导出 `useDragging`；注意 `use-dragging.ts:12` 只 re-export `Dragging`，`DragWatchMode` 类型未从包根 re-export，`dragging.ts:7`）。列宽/网格分栏拖拽链路见 `src/lib/shelf/layout/grid/use-grid-resizing.ts` 与 `src/lib/view/table/use-table-resizing.ts`。
- **公开 Props 边界**：拖拽行为由 `DraggingOptions`（hook 参数）配置，不是组件通用 Props；业务想给 `TiTable` 等组件传一个 `dragging` prop 开启列宽并不走本 hook（列宽交互由表格自身 resizing 配置与内部 hook 实现）。自建拖拽手柄时直接调 `useDragging`。
- 事件类型 `use-dragging.ts` 对外使用 `Dragging` 实例上的字段（如 `ing.offset`、`ing.move`、`ing.start`、`ing.watchMode` 等）；`ing.viwportElement`（拼写就是 `viwport`，`dragging.ts:456-461`）用于视口越区判定。

## 输入 Props

`useDragging(options: DraggingOptions)`（`DraggingOptions` 定义于 `src/lib/_features/use-dragging.ts:20-77`，主流程 `:170-290`）：

- `getWatchTarget: () => HTMLElement`（必传）：返回监听按下的拖拽条元素。`useDragging` 创建时**立即调用一次** `getWatchTarget()`（`:173`），并在后续延迟挂载监听与清理时访问 `ownerDocument`——传入时必须能取到已存在的元素（示例在元素已渲染后传入）。
- `onReady?: (ing) => void`：拖拽对象准备好时调用；可在这里设置 `ing.watchMode = 'pause' | 'play' | 'stop'`（默认 `'pause'`，`dragging.ts:85`）或阈值等参数。hook options 本身没有 `watchMode` 字段。
- `onStart?: (ing) => void`：越过激活距离阈值（`activeDistance`，`dragging.ts:76`）正式激活时调用一次（激活判定在 `dragging.ts:265` 附近）。适合在这里记录 `startWidth` 等起始快照。
- `onMoving?: (ing) => void`：移动中回调，**仅当 `ing.update(...)` 返回 `true` 时才调用**（`use-dragging.ts:148-163` 的 `whenMoving` 在 `:154` 调 `ing.update` 并据此判断，见 `:154`）。按下到越过激活阈值前是否回调取决于激活与返回语义；越区且 `watchMode` 为 `'pause'`/`'stop'` 时 `update` 返回 false 则不回调（`dragging.ts:249-259`）。
- `onEnd?`：拖拽结束回调。`deposeDragging`（`:132-138`）内部**先把 `activated` 置为 `false` 再调 `onEnd`**。
- `watchMode` 三模式（`dragging.ts:249-259`）：越出 `watchZone` 时 `'pause'` 暂停更新（回到区内可继续）、`'stop'` 结束拖拽、`'play'` 越过区域仍继续更新。

## 返回值 API

`useDragging` 返回一个释放函数（示例中命名为 `release`）：

- 释放/销毁逻辑（`src/lib/_features/use-dragging.ts:280-290`）：只移除挂载在 `watchTarget` 上的 `pointerdown` 监听；配合组件卸载钩子时负责清理按下入口。
- `Dragging` 实例常用只读/状态属性（`src/lib/_features/drag/dragging.ts`）：`start`（按下点视口坐标，`:185-186`）、`offset`（累计位移，`:217-220`）、`move`（单步位移，`:229-232`）、`inview`（是否在可视区内，`:243-246`）、`watchMode`（`:85` 默认 `'pause'`）。
- 方法边界：`ing.stopDragging()`（`dragging.ts:332-334`）只把内部 `_dead` 标志置为真，**不主动摘除已挂到 body 上的 `pointermove`/`pointerup` 监听**；活动期的 body 移动/释放监听清理由拖拽释放链（`dragging.ts` 的 `onRelease`/release 流程，`:336-342` 及 `use-dragging.ts:217-221`）负责。正常使用优先调用 `useDragging` 返回的 `release` 或让指针 `pointerup` 自然收尾。

## 配合使用

下面示例在拖拽条已渲染后传入：按下于 `(10, 10)` 后，指针在 document body 上先后移到 `x=35`、`x=50`（累计 `offset.x` 分别为 `25`、`40`），列宽从 `120` 变为 `145` 再到 `160`（若错用单步 `move.x`，第二次只会变成 `135`）。示例内部用 `startWidth + ing.offset.x` 计算并设 `Math.max(40, ...)` 最小宽度保护：

```ts
import { ref } from 'vue';
import { useDragging } from '@site0/tijs';

// 组件 setup 中调用：传入拖拽条元素（需已渲染非空，因为内部立即取 ownerDocument）
export function demoDragging(dragBar: HTMLElement) {
  const colWidth = ref(120);
  let startWidth = 120;

  const release = useDragging({
    getWatchTarget: () => dragBar,
    onStart: () => {
      startWidth = colWidth.value; // 正式越过阈值时锁定起始宽度
    },
    onMoving: (ing) => {
      // ing.offset.x 是相对按下起点的累计位移；ing.move.x 只是相对上一次的步位移
      colWidth.value = Math.max(40, startWidth + ing.offset.x);
    },
  });

  return { release, readWidth: () => colWidth.value };
}
```

真实组件里建议在 `onMounted` 之后确保 `dragBar` 非空再调用（或用 `getWatchTarget` 返回模板 ref 元素并确认 setup 执行时序满足 `:173` 立即取值要求），并在 `onUnmounted` 调用返回的 `release` 清理。

## 注意事项

- **click 不被拦截（`T04-F21`）**：`getWatchEvent` 中出现的 `POINTER_CLICK` 只是一个字符串常量/分支标识（`use-dragging.ts:84,121`），`useDragging` **没有注册任何 `click` 事件监听器**，也不会对拖拽结束后的合成 `click` 做 `preventDefault`/`stopPropagation`。如果你的手柄同时绑了原生 `@click`，拖拽后是否触发 click 需要业务自己在 `click` 处理里判断拖拽距离或标志位，不能指望 hook 自动吞掉 click。
- **延迟挂载与释放清理边界**：`watchTarget` 上的 `pointerdown` 通过 `_.delay(0)` 异步挂载（`use-dragging.ts:272-275`）。释放函数/`onDestroy`（`:280-283`）只同步 `removeEventListener('pointerdown', ...)`，**不会取消那个待执行的 `delay(0)` 定时器**——若挂载后同一 tick 内立即销毁，定时器仍可能在释放后把 `pointerdown` 挂上去。因此务必在组件存活稳定期完成 setup，不要在同一 tick 挂载又立即销毁。
- **活动期 body 监听**：按下后 body 上挂的是 `pointerup`（`once: true`）与 `pointermove`（capture）（`:263-266`）；只有指针释放（或内部完整 release 链）才会正常移除它们。`stopDragging()` 只设 `_dead` 标志（`:254-260` 处 `isDead` 也会让后续按下早退），不要把它当作 DOM 监听器卸载 API。
- `onPointerDown` 中若 `getDragTarget` 返回 falsy（`:235-241`）会直接早退，不进入后续拖拽流程；确保拖拽目标解析器配置有效。
- `dragging.ts:217-226` 中 `offset` 直接取视口坐标差 `_X - start.x`、`_Y - start.y`（`_X/_Y` 为指针视口坐标减视口左/上偏移，`:210-211`），**未乘 `scale`**；同处 `scale` 字段是 `{ x: _X / this.viewport.width, y: _Y / this.viewport.height }` 即**指针位置相对视口宽高的比例**，从未乘到 `offset` 或 `move` 上。不要把 `scale` 误当成位移缩放系数，也不要把它乘到 `offset` 上。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-dragging.ts`
  - `src/lib/_features/drag/dragging.ts`
  - `src/lib/shelf/layout/grid/use-grid-resizing.ts`
  - `src/lib/view/table/use-table-resizing.ts`
- **相关文档**
  - [use-viewport 容器尺寸监听](use-viewport.md)
  - [TiLayoutGrid 栅格布局](../../30.components/shelf/ti-layout-grid.md)
  - [TiTable 表格](../../30.components/view/ti-table.md)
