---
title: use-viewport 容器尺寸监听
keywords: [hook, useViewport, use-viewport, ResizeObserver, 视口尺寸, width, height, resize, 容器尺寸]
status: draft
---

# `use-viewport` 容器尺寸监听

## 解决什么问题

`useViewport` 用 `ResizeObserver` 监听某个容器元素的尺寸，把当前观测到的宽高写入响应式 `size`（`{ width, height }`）并在每次有效读取尺寸时触发 `emit` 回调（`src/lib/_features/use-viewport.ts:23-70`）。它是网格自适应布局、大列表窗口高度等机制的容器尺寸来源。

> **关键限制（先读 `T04-F11` / `T04-F12`）**：
> 1. **`emit` 并不是「尺寸发生变化才发」**：只要 `updateViewPortSize` 读取到了有效元素尺寸（进入更新分支），**每次都会调用 `emit`，即使 `width` 和 `height` 数值完全没变也会重复 emit**（`src/lib/_features/use-viewport.ts:33-35`）。
> 2. **返回的 `updateViewPortSize` 是未防抖的原函数**：内部监听回调用的是防抖包装版本（`:39`），而返回对象暴露出来的 `updateViewPortSize` 是直接调用原函数（`:67` vs `:39`）——手动高频调它不会享受内部防抖合并。
> 3. **`startWatch` 只 `observe` 不先 `disconnect`**（`:45-50`）：源码没有「先断开旧目标再观测新目标」的动作；重复 `startWatch` 不会自动清理旧的监听状态（由 `ResizeObserver.observe` 本身语义处理同目标幂等，但若切不同目标需先 `stopWatch`）。

## 适用组件

- **直调 `useViewport` 的 6 个 `.vue` 组件**（均作为内部尺寸来源，而非 `ViewportOptions` Props 继承）：
  - `TiEditRichProse`（`src/lib/edit/rich/prose/TiEditRichProse.vue:27`）；
  - `TiInputNumUnit`（`src/lib/input/num-unit/TiInputNumUnit.vue:42`）；
  - `GFItGroup`（`GFItGroup.vue:37`）；
  - `TiGridFields`（`src/lib/shelf/grid-fields/TiGridFields.vue:49`，宽度常传给 `useGridLayout`）；
  - `TiLayoutGrid`（`src/lib/shelf/layout/grid/TiLayoutGrid.vue:73`）；
  - `TiWall`（`src/lib/view/wall/TiWall.vue:37`）。
- **公开 Props 边界**：`ViewportOptions` **不是组件公开 `*Props`**，上述组件都不接受 `viewport: { getElement, emit }` 这样的 prop 配置；它们在自己的 setup 里把模板元素 ref 作为 `getElement` 传给 hook。`useLargeScrolling` 等下游机制消费的是 `size` 结果。业务自定义组件可直接在 setup 里调用 `useViewport` 管理自己的容器尺寸。

## 输入 Props

`useViewport(options: ViewportOptions)`（`src/lib/_features/use-viewport.ts:23-70`）：

- `getElement: () => HTMLElement | null | undefined`：返回要观测的目标 DOM 元素。读取不到元素时不会更新尺寸（也不进入有效 emit 分支）。
- `emit?: (event, rect) => void`（按 `ViewportOptions` 类型与示例签名 `emit(_event, rect)` 使用）：每次有效更新尺寸时回调，第 2 参 `rect` 为当前尺寸对象 `{ width, height }`。示例仅依赖前两个参数并读取 `rect.width`。
- 生命周期挂载参数（`ViewportOptions` 中的生命周期接线选项，示例注释与源码 `:23-70`）：`options` 对象内可放 `onMounted`/`onUnmounted` 回调注册器字段（`ViewportOptions` 见 `:12-13`，hook 本身仅 1 个参数），传入后由组件挂载/卸载自动 `startWatch`/`stopWatch`；**如果不传生命周期参数，调用方必须自己手动调用返回的 `startWatch()` 启动观测、`stopWatch()` 停止观测**（纯函数示例 B23 就没传生命周期钩子，因此由调用方自行控制）。

## 返回值 API

返回对象（`src/lib/_features/use-viewport.ts:23-70`）主要包含：

- `size`：由 `reactive({ width: 0, height: 0 })` 创建的普通响应式对象（`src/lib/_features/use-viewport.ts:18-21`，**不是 ref，没有 `.value`**；直接读 `size.width`/`size.height` 或展开 `{ ...size }`，B23 测试即通过展开/读字段断言 `{ width, height }`）。宽高更新是**各自独立判定**的（`:27-32`）：只有 `width > 0` 才更新 `size.width`，只有 `height > 0` 才更新 `size.height`——因此目标高度暂时为 `0`（如隐藏/未布局）时，`size.height` 保留上一次正值，而 `size.width` 可以独立更新为新宽度（示例初次读到 `{ width: 120, height: 0 }` 因初始高度就是 0 故为 0，之后变为 `{ width: 120, height: 60 }`）。
- `updateViewPortSize`：手动触发一次读取与更新的函数（未防抖原函数，见上）。
- `startWatch()` / `stopWatch()`：启动/停止 `ResizeObserver` 观测；`startWatch` 在 `:45-50` 调 `observe`，`stopWatch` 断开观测（精确清理代码见 `:45-65`）。

## 配合使用

下面示例在 `getElement` 返回的元素高度从 `0`（首次读取后变为 60）变化的 mock/测试驱动下观察：返回对象的 `size` 先为 `{ width: 120, height: 0 }`、更新后为 `{ width: 120, height: 60 }`；而 `emit` 回调收集到的 `rect.width` 为 `[120, 120, 120]`——**共触发了 3 次 emit，即使后两次宽度都是 120 没变也照发**，直观验证「有效读取即 emit」契约：

```ts
import { useViewport, type ViewportOptions } from '@site0/tijs';

// 组件 setup 中调用：不传 onMounted/onUnmounted 时需由调用方手动调 startWatch/stopWatch
export function demoViewport(getElement: () => HTMLElement | null | undefined) {
  const resizeRectW: number[] = [];
  const options: ViewportOptions = {
    getElement,
    emit: (_event, rect) => { resizeRectW.push(rect.width); }, // 每次有效读取都会 emit，即使宽高未变
  };
  const vp = useViewport(options);
  return { vp, resizeRectW };
}
```

在组件 setup 中典型写法（文字说明）：`useViewport` 只有 1 个参数 `options`（`src/lib/_features/use-viewport.ts:16`）。准备 `const el = ref<HTMLElement>()`，把 `onMounted`/`onUnmounted` 回调注册器放进同一个 `options` 对象传入（如 `useViewport({ getElement: () => el.value, emit: ..., onMounted, onUnmounted })`，对应源码 `:56-62` 自动注册 `startWatch`/`stopWatch`）；`options` 里不传这两个字段时，由调用方自行在组件生命周期里调 `vp.startWatch()`/`vp.stopWatch()`。模板里把元素绑定到 `ref="el"` 后，把 `vp.size.width` 传给 `useGridLayout` 等下游。

## 注意事项

- **对 `emit` 做副作用去重**：如果你的 `emit` 回调里直接发起请求或重排昂贵计算，请自己在回调里比较上一次宽高（或基于 `size` watch 值变化）去重，因为 hook 层面「数值没变」也会 emit。
- **高度 `0` 不覆盖旧高度**：元素被 `v-show`/折叠收起导致高度为 `0` 时，`size.height` 不会变成 `0`（`:27-32` 的 `> 0` 判断），它仍保留上次非零高度；若你的布局需要在隐藏时按 `0` 处理，不能直接把 `size.height` 当元素实时精确高度（应自行判断可见性）。
- **重复 `startWatch` 与目标切换**：`:45-50` 不先 `disconnect`。若切换了 `getElement` 指向的新 DOM 元素，先调一次 `stopWatch()` 再 `startWatch()`，避免旧元素观测残留或依赖不确定的观察器状态。
- **非浏览器/SSR 环境**：依赖 `ResizeObserver` 与 DOM 元素；纯 Node 环境无 `ResizeObserver` 全局对象时需 polyfill 或避免调用 `startWatch`。本任务文档示例在 Vitest（happy-dom，含 `ResizeObserver` 环境/polyfill）中实测通过，未在真实浏览器逐项核验视觉布局。
- `size` 本身是 `reactive` 普通对象（无 `.value`）：JS/TS 中直接读 `vp.size.width` 或 `{ ...vp.size }`；模板中直接写 `vp.size.width`（若从 `vp` 解构出 `size` 再失去响应关联，需配合 `toRefs` 或保留对象引用）。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-viewport.ts`
  - `src/lib/view/wall/TiWall.vue`
  - `src/lib/shelf/grid-fields/TiGridFields.vue`
  - `src/lib/shelf/layout/grid/TiLayoutGrid.vue`
  - `src/lib/edit/rich/prose/TiEditRichProse.vue`
  - `src/lib/input/num-unit/TiInputNumUnit.vue`
- **相关文档**
  - [use-grid-layout 响应式网格布局](use-grid-layout.md)
  - [use-large-scrolling 大列表渲染裁剪](use-large-scrolling.md)
  - [TiWall 墙贴](../../30.components/view/ti-wall.md)
  - [TiGridFields 栅格字段组](../../30.components/shelf/ti-grid-fields.md)
  - [TiLayoutGrid 栅格布局](../../30.components/shelf/ti-layout-grid.md)
  - [TiInputNumUnit 带单位数字](../../30.components/input/ti-input-num-unit.md)
