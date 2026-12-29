---
title: use-large-scrolling 大列表渲染裁剪
keywords: [hook, useLargeScrolling, use-large-scrolling, 虚拟滚动, 大列表, 视口裁剪, cacheZone, lineMarkers, 行渲染]
status: draft
---

# `use-large-scrolling` 大列表渲染裁剪

## 解决什么问题

`useLargeScrolling` 为大列表/长表格提供「哪些行应当真正渲染」的视口裁剪判断（`src/lib/_features/use-large-scrolling.ts:82-106`）。它根据视口高度、`scrollTop`、各行高度与前向缓存高度，计算一个行索引是否落在渲染窗口内，并用外部传入的 `lineMarkers` 数组记录/缓存行标记，避免长列表把上万行 DOM 全部渲染出来。

> **关键限制（先读 `T04-F13` / `T04-F14`）**：
> - `lineMarkers` 的标记是**单向黏性**的：`0`（或空槽 falsy）才触发重算并把判定结果写回；一旦某行被写成 `1`，后续滚动后重算遇到 `1` 不会自动把它改回 `0`（`use-large-scrolling.ts:97-100`）。撤销只能由外部清空数组或把槽位置零。
> - `lineHeights[i]` 回退默认值用的是 `?? defaultLineHeight`（`:93`）：**只有 `null`/`undefined`（含稀疏数组空槽）才回退默认行高**；若某行高度被显式记为 `0`，它会保留 `0` 作为零高行参与累计，不会回退成默认行高。

## 适用组件

- **唯一组件直调方**：`src/lib/view/table/TiTable.vue:143`（`TiTable` 用 `computed` 持有大列表状态/计算）。`TiTable.vue:322-327` 在数据（`props.data` 等驱动行变化的数据源）变化时负责清理 `lineMarkers` 数组，使标记重置后重新计算——这也是为什么表格换数据后裁剪能重算，而单纯滚动不清理标记。
- **公开 Props 边界**：`LargeScrollingState` **不是组件公开 Props**。用户不能给 `TiTable` 传 `lineMarkers` 或 `lineHeights` prop；业务侧通过 `TiTable` 的行高配置（行高来源）与 `props.data` 长度间接影响它的内部裁剪计算。`TiTable` 上常用的行高下限配置如 `rowMinHeight` 属于表格组件 props（详见 `ti-table.md`），与本 hook 内部 `LargeScrollingState` 字段区分开。
- 自建虚拟列表/自研表格时可作为纯计算工具直接调用，但需自己维护 `lineMarkers` 的生命周期与数据变更清理。

## 输入 Props

`useLargeScrolling(state: LargeScrollingState)` 所需的 `LargeScrollingState`（字段见 `src/lib/_features/use-large-scrolling.ts:82-106` 使用处及类型声明）：

- `viewport: { width: number; height: number }`：可视窗口尺寸（只有 `height` 参与纵向裁剪窗口高度计算）。
- `lineHeights: number[]`：逐行高度数组；空槽/`undefined`/`null` 经 `lineHeights[i] ?? defaultLineHeight`（`:93`）取 `defaultLineHeight`。通常配合按 `lineCount` 预分配长度的稀疏数组 `new Array(n)` 使用，尚未测量的行先按默认行高估算。
- `defaultLineHeight: number`：默认行高（示例传 `20`）。
- `lineCount: number`：数据总行数（窗口越界判断上限）。
- `scrollTop: number`：当前纵向滚动位置。
- `cacheZoneHeight: number`：视口外额外保留的缓存高度（示例传 `0`，即渲染窗口就是 `[0, viewport.height]`，不额外外扩）。
- `lineMarkers: number[]`：行标记数组（`number[]`），调用方持有并传入，函数内部会直接**原地改写**其中的槽位（如把命中的槽写成 `1`）。

## 返回值 API

返回一个判定函数 `shouldRender(index: number): boolean`（`src/lib/_features/use-large-scrolling.ts:82-106`）：

- 内部高度口径（`:91-99`）：逐行累计高度 `sumHeight` 是**「包含当前行在内的累计底边高度」**（第 0 行的 `sumHeight` 是第 0 行底边高度，第 `i` 行底边为前 `0..i` 行高度之和），不是行顶高度，也不是纯行高；渲染窗口是否覆盖某行按这个累计底边高度与滚动窗口比较得出。
- `lineMarkers` 缓存逻辑（`:97-100`）：当槽位为 falsy（空槽或 `0`）时计算该 index 是否落在窗口内并写入标记（命中记为 `1`，未命中保持/写为 `0`）；当槽位已是 `1` 时直接按已标记命中处理而不重新计算（黏性）。
- 因此连续多次调用 `shouldRender(i)` 在同一个 `lineMarkers` 上会先把窗口内各行标为 `1`（示例 5 行中 `flags` 前 3 个为 `true`，返回的 `markers` 快照为 `[1,1,1,0,0]`）。

## 配合使用

下面示例中 `lineHeights` 为 5 长度稀疏数组、第 1 行高 `50`、其余默认 `20`，`viewport.height = 100`、`cacheZoneHeight = 0`（累计底边高度依次为 `20, 70, 90, 110, 130`）：落在窗口 `[0, 100]` 内的行判定为 `true`（前 3 行），第 4、5 行（下标 3、4）为 `false`，返回 `{ flags: [true, true, true, false, false], markers: [1, 1, 1, 0, 0] }`：

```ts
import { useLargeScrolling, type LargeScrollingState } from '@site0/tijs';

export function demoLargeScrolling() {
  const lineMarkers: number[] = []; // 复用数组时：0 与空槽会重算，旧的 1 不会自动撤销
  const lineHeights = new Array<number>(5); // 空槽为 undefined，回退 defaultLineHeight=20
  lineHeights[1] = 50;

  const state: LargeScrollingState = {
    viewport: { width: 200, height: 100 },
    lineHeights,
    defaultLineHeight: 20,
    lineCount: 5,
    scrollTop: 0,
    cacheZoneHeight: 0, // 渲染窗口 [0, 100]，按「含当前行的累计底边高度」判定
    lineMarkers,
  };
  const shouldRender = useLargeScrolling(state);
  return { flags: [0, 1, 2, 3, 4].map((i) => shouldRender(i)), markers: [...lineMarkers] };
}
```

自建虚拟列表滚动时：要么每次用新的空 `lineMarkers` 数组重新计算当前窗口，要么像 `TiTable.vue:322-327` 那样在数据变化时清空标记，并显式设计滚动位置变化后的标记失效策略（因为 `1` 黏性不会随 `scrollTop` 变大自动撤销）。若使用 `TiTable`，则按表格文档配置行高/虚拟滚动开关即可，不必手动调 `useLargeScrolling`。

## 注意事项

- **`1` 黏性意味着它不是「每次调用都算出纯函数真值」**：同一个 index 一旦进了 `lineMarkers = 1`，后续 `scrollTop` 改变后再调 `shouldRender(index)` 仍会得到 `true`（除非外部把 `lineMarkers[index]` 清成 `0`/`undefined` 或换数组）。在自定义组件里把 `shouldRender` 当纯函数直接用于全量 v-for 过滤会导致列表越滚越长；请只渲染标记位或正确管理标记失效。
- **`lineHeights` 的 `0` 值**：如果某行被测量或设置为 `0` 高度，`0 ?? 20` 结果是 `0`，不会回退到 `defaultLineHeight`；只有未填写的槽位（`undefined`）才会取默认行高。
- **累计底边口径**：估算「视口底部覆盖到第几行」时，注意判断的是「含当前行底边」的高度位置，边界行（底边刚好等于窗口下沿）的归属以 `:91-99` 源码比较为准；示例已给出无 `cacheZoneHeight` 时的精确预期。
- 调用 `useLargeScrolling` 本身不监听滚动事件；`scrollTop`、`viewport` 的实时更新由调用方（`TiTable` 或你的组件）驱动。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-large-scrolling.ts`
  - `src/lib/view/table/TiTable.vue`
- **相关文档**
  - [use-viewport 容器尺寸监听](use-viewport.md)
  - [TiTable 表格](../../30.components/view/ti-table.md)
