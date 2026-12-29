---
title: use-docking 弹层停靠定位
keywords: [hook, useDocking, use-docking, docking, 停靠, 弹层定位, genDockingStyle, 象限, popover, 尺寸约束]
status: draft
---

# `use-docking` 弹层停靠定位

## 解决什么问题

`useDocking` 与纯函数 `getDockingStyle` 用来计算弹层相对目标元素的停靠位置与最大尺寸约束，输出 `position: fixed` 及 `top`/`left`/`maxWidth`/`maxHeight` 等样式（`src/lib/_features/use-docking.ts:7-121`）。它主要服务于输入框下拉弹层（如日期选择弹层）的视口内自适应摆放。

> **关键限制（先读）**：`getDockingStyle(props, $el?, box?, win?)` 即使传了 `box` 和 `win`，只要缺少 `$el`（或缺少 `box`）就立即返回 `{}`（`src/lib/_features/use-docking.ts:72-74`）。另外本 hook 不在组件 props 上公开继承（见下节），且当前源码未把 `space` 间距参数接入计算（固定 `boxBorder = 4`，`:88`）。

## 适用组件

- **内部直接调用**：`TiInputDate`（`src/lib/input/date/TiInputDate.vue:27`）与 `TiInputDatetime`（`src/lib/input/datetime/TiInputDatetime.vue:31`）在内部调用 `useDocking`，用于计算各自弹层样式。
- **公开 Props 边界**：这两个组件公开的 `XxxProps` **没有继承 `DockingProps`**。它们的组件配置里只向 `useDocking` 传了 `getElement`（如 `src/lib/input/date/TiInputDate.vue:27` 附近），因此在 `TiInputDate`/`TiInputDatetime` 的配置对象里写 `dockMode`、`width`、`maxWidth` 等 `DockingProps` 字段不会作为组件公开 props 生效。
- **纯函数的其他内部消费方**：`getDockingStyle` 也被 `use-box-aspect`（`use-box-aspect.ts:118`）内部调用。业务代码若直接调用 `getDockingStyle` 或自建 `useDocking({ getElement, ... })`，则可完整使用 `DockingProps` 支持的参数。

## 输入 Props

`DockingProps` 常用字段与 `getDockingStyle` 参数（`src/lib/_features/use-docking.ts:66-121`）：

- `getDockingStyle(props, $el?, box?, win?)`：
  - `props`：`width`（可给数值或 CSS 宽度串）、`maxWidth`、`maxHeight`、`dockMode` 等停靠配置。
  - `$el?: HTMLElement`：被定位的弹层目标元素；缺省返回 `{}`。
  - `box?: Rect`：参照锚点矩形；缺省返回 `{}`。通常由 `Rects.createBy(anchorEl)` 生成。
  - `win?: Rect`：视口矩形；显式传入可做纯函数计算与测试，不传时由内部按窗口视口获取。
- `useDocking(options)`：
  - `options.getElement: () => HTMLElement | null | undefined`：获取弹层元素；取不到元素（或非 `HTMLElement`）时 `genDockingStyle()` 直接返回 `{}`（`src/lib/_features/use-docking.ts:7-64`）。
  - `options` 也可携带停靠尺寸相关配置，供 `genDockingStyle()` 内部组装样式。

## 返回值 API

- `useDocking(options)` 返回 `{ genDockingStyle }`（`src/lib/_features/use-docking.ts:7-64`）：调用 `genDockingStyle()` 返回当前时刻的样式普通对象，非响应式 ref。
- `getDockingStyle(props, $el?, box?, win?)` 返回样式对象（含 `position: 'fixed'`、`top`、`left` 及尺寸约束），提前退出分支返回 `{}`（`src/lib/_features/use-docking.ts:72-74`）。
- 弹层位置四象限的精确换算在 `src/lib/_features/use-docking.ts:89-118`：以 `win.width`、`win.height` 与 `win.right` 分别做右侧/下侧越界判定与翻转，不要把它简化成只用 `left + width`。

## 配合使用

下面示例用显式矩形测纯函数，并演示 `useDocking` 在 `getElement` 返回 `null` 时的空样式早退分支。`demoDocking` 需要一个非空 `HTMLElement` 作为 `$el`（在浏览器或 happy-dom 组件环境中传入真实元素）：

```ts
import { Rects, getDockingStyle, useDocking } from '@site0/tijs';

// 弹层打开时计算停靠样式；box/win 矩形可由调用方显式给出做纯函数计算
export function demoDocking(el: HTMLElement) {
  const box = Rects.createBy({ top: 50, left: 50, width: 100, height: 30 });
  const win = Rects.createBy({ top: 0, left: 0, width: 1000, height: 800 });

  // 纯函数 getDockingStyle：$el 与 box 必须同时提供，否则返回 {}
  const missingEl = getDockingStyle({ width: '320px' }, undefined, box, win);
  const style = getDockingStyle({ width: '320px' }, el, box, win);

  // 组件内常用方式：useDocking({ getElement }).genDockingStyle() 内部取元素与视口矩形；
  // 取不到目标元素（或非 HTMLElement）时直接返回 {}
  const emptyViaHook = useDocking({ getElement: () => null }).genDockingStyle();

  return { missingEl, style, emptyViaHook, boxBottom: box.bottom };
}
```

真实弹层组件里典型用法是在 `computed` 中调用 `useDocking({ getElement }).genDockingStyle()`，弹层打开或滚动时读取最新位置。

## 注意事项

- **测试环境边界（已实测）**：在本仓库 Vitest 的 happy-dom 沙箱里存在跨 realm 对象，`document instanceof Document === false`，导致 `isDocument(document)` 为 `false`，进而使 `Rects.createBy(document)` 落入非 `Document` 分支抛 `TypeError`（`ti-rect.ts:951,238`）；真实浏览器无此问题。单元测试中请像上面示例一样用 `Rects.createBy({ top, left, width, height })` 显式构造矩形，不要断言依赖 `Rects.createBy(document)` 的全路径分支。
- `space` 未接入当前公式，元素边框间距按硬编码 `boxBorder = 4` 参与计算（`src/lib/_features/use-docking.ts:88`）；调整间距需求时不要误以为改 `space` 已生效。
- `useDocking` 返回的 `genDockingStyle` 不是响应式 computed；窗口 resize 后需由调用方触发重算。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-docking.ts`
  - `src/lib/input/date/TiInputDate.vue`
  - `src/lib/input/datetime/TiInputDatetime.vue`
- **相关文档**
  - [共享 Props](../../10.concepts/02-common-props.md)
