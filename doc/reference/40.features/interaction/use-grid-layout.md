---
title: use-grid-layout 响应式网格布局
keywords: [hook, useGridLayout, use-grid-layout, layoutHint, gridTemplateColumns, CSS Grid, 轨道宽度, 响应式, GridLayoutProps]
status: draft
---

# `use-grid-layout` 响应式网格布局

## 解决什么问题

`useGridLayout`（以及同文件配套的 `useGridLayoutTrack`、`useGridLayoutStyle`）把响应式网格配置 `layoutHint` 与轨道宽度模板 `layoutGridTracks` 按当前容器/视口宽度翻译成 CSS Grid 的列数与 `grid-template-columns` 字符串（`src/lib/_features/use-grid-layout.ts:11-207`）。它让表单字段组、卡片墙、布局网格在不同宽度下自动从多列降为少列。

> **关键限制（先读，`T04-F24`）**：手写 `layout.gridTemplateColumns` **只跳过轨道宽度字符串的自动生成**（`use-grid-layout.ts:151` 附近分支），**并不会跳过列数 `trackCount` 的计算**（`:179,196` 仍按 `layoutHint` 计算轨道数），也不会跳过 `layoutHint` 在 `useGridLayoutTrack` 创建时的解析——如果 `layoutHint` 传了非法字符串，即使你已经手写了 `layout.gridTemplateColumns` 也仍会在创建轨道计算时抛出字符串异常（`:79` 处抛字符串而非 `Error` 实例）。

## 适用组件

把「直接调用 `useGridLayout`」「使用 Track+Style 组合 hook」「公开 Props 继承 `GridLayoutProps`」分开看：

- **直接调用 `useGridLayout`**（全库仅 2 处）：`src/lib/shelf/grid-fields/TiGridFields.vue:79` 与 `src/lib/view/wall/TiWall.vue:53`。
- **使用 `useGridLayoutTrack` + `useGridLayoutStyle` 组合（非直调 `useGridLayout`）**：`src/lib/shelf/layout/grid/TiLayoutGrid.vue:82,90` 与 `GFItGroup.vue:44,46`。行为同属本机制族，但它们读取的是 Track/Style 拆分接口。
- **公开 `GridLayoutProps` 声明位置**（类型声明见 `src/_type/lib-type-grid-layout.ts`）：
  - `GridFieldsInput`（`ti-grid-fields-types.ts:169`）：字段配置项里写 `layout`/`layoutHint`/`layoutGridTracks`（注释标明「仅当 `group` 有效」）；
  - `FormItemGroup`（`ti-grid-fields-types.ts:381`）；
  - `TiLayoutGrid` 的 Props（`ti-layout-grid-types.ts:51`）；
  - `WallProps`（`ti-wall-types.ts:24`）。
- 未声明继承 `GridLayoutProps` 的组件（包括把字段组配置错传到普通非分组输入控件上）不会因为写了 `layoutHint` 就生效。

## 输入 Props

`useGridLayout(props: GridLayoutProps, viewportWidth: number)`（`src/lib/_features/use-grid-layout.ts:97-160`；类型定义在 `src/_type/lib-type-grid-layout.ts`）：

- 第 1 参 `GridLayoutProps`：
  - `layout?: CssGridLayout`：手写 CSS Grid 样式对象。若含 `layout.gridTemplateColumns`，则列宽串采用手写值而不再由 `layoutGridTracks` 计算（但 `trackCount` 仍算，见上方引用块）。
  - `layoutHint?: GridLayoutHint`（`GridLayoutHint = string | number | GridLayoutHintItem[]`）：
    - `number`（如 `1`、`3`）：固定轨道数；
    - `GridLayoutHintItem[]`（元素为 `number` 或 `[列数, 阈值宽度]` 元组，如示例 `[[3, 900], [2, 600], 1]`）：按当前宽度与阈值比较返回对应列数，元组按序匹配（示例宽 1000 命中 `[3, 900]` 得 3 列，宽 650 未命中 900 而命中 `[2, 600]` 得 2 列），末尾裸数字 `1` 作为兜底列数；阈值边界精确比较运算见 `src/lib/_features/use-grid-layout.ts:26-43`；
    - `string`：解析式写法（如 `<n>` 形式的固定轨道宽自动列数表达、JSON 数组串等，解析逻辑见 `use-grid-layout.ts:50-80`）。注意解析失败或非法格式在 `:79` 直接抛出**字符串**（不是 `new Error`），捕获时不能假设 `e.message` 存在；字符串 `<n>` 形式在容器宽度不足以容纳一个轨道（`w < n`）时会算出 `0` 列（轨道数计算逻辑见 `:11-17,26-43`）。
  - `layoutGridTracks?: string | string[]`：轨道宽度描述（类型注释给出三类格式）：
    - `string` 时等价于 `[string]`；如 `'20%,1fr'` 表示第一个轨道 `20%`、其余轨道 `1fr`（逗号分隔的每一段作为一个模板项，超出段数的轨道重复 `1fr` 或按实现填充，精确填充算法见 `src/lib/_features/use-grid-layout.ts:97-160`）；
    - `string[]`（如 `['1fr']`、`['20%,1fr']`）用于多档轨道模板匹配；
    - `#N:...` 多档写法要拆成**独立的 `string[]` 元素**（例如 `['#3:100px,1fr,200px', '#2:1fr,200px']`，表示 3 轨时用第一串、2 轨时用第二串），不要在一个字符串里用逗号连写两个 `#N` 档（逗号是轨道模板内部的分隔符）。
  - `customizedGridTracks?: GridLayoutTrackSizeCustomizedGetter`：自定义单个轨道宽度计算回调 `(trackIndex, trackCount, dftGetter) => string`。

- 第 2 参 `viewportWidth: number`：用于布局判定的宽度数值（组件内常由 `useViewport` 的 `size.width` 经 `computed` 派生，例如 `TiGridFields.vue:49` + `:79` 的配合）。

## 返回值 API

- `useGridLayout` 返回按当前宽度计算出的布局轨道结果；示例实测在宽 1000 时返回 `[3, '20% 1fr 1fr']`、宽 650 时返回 `[2, '20% 1fr']`（轨道数分别为 `3`/`2`，生成的 `grid-template-columns` 分别为 `'20% 1fr 1fr'` 与 `'20% 1fr'`）。它不是 ref（示例由调用方包在 `computed` 中得到 `ComputedRef`）。
- 配套拆分 hook（`src/lib/_features/use-grid-layout.ts:164-207`）：
  - `useGridLayoutTrack`：按 `layoutHint` 求 `trackCount` 的函数；
  - `useGridLayoutStyle`：组合 `trackCount` 与轨道宽度/手写 `layout` 得到样式对象，内部 `mergetStyle` 先克隆再浅合并（`_.assign`，`:185-188`）——浅合并意味着 `layout` 里嵌套对象字段不会被深合并。

## 配合使用

下面示例把 `useGridLayout` 包在 `computed` 中，随外部传入的响应式 `viewportWidth`（`Ref<number>`）变化自动重算轨道数与列宽串；依次取宽 `1000` 与 `650` 断言 `[3, '20% 1fr 1fr']` 与 `[2, '20% 1fr']`：

```ts
import { computed, type Ref } from 'vue';
import { useGridLayout } from '@site0/tijs';

// 组件里 viewportWidth 常由 useViewport 的 size.width 经 computed 派生后传入
export function demoGridLayout(viewportWidth: Ref<number>) {
  const layout = computed(() =>
    useGridLayout(
      {
        layoutHint: [[3, 900], [2, 600], 1],
        layoutGridTracks: '20%,1fr',
      },
      viewportWidth.value,
    ),
  );
  return layout;
}
```

在 `TiGridFields`/`TiWall` 里把宽度来源换成容器尺寸（常经 `useViewport`）即可；如果你需要把结果绑定为 CSS 样式，读取返回结果中的轨道数与列宽串组装 `gridTemplateColumns`（参考 `TiWall.vue:53` 与 `useGridLayoutStyle` 的消费方式）。

## 注意事项

- **`layoutHint` 缺省值与 `layout` 的关系**：示例显式传了 `layoutHint`；若不传 `layoutHint` 而只传 `layout.gridTemplateColumns`，列数计算仍依赖 `trackCount` 逻辑对空/缺省 `layoutHint` 的处理（见 `use-grid-layout.ts:97-160`），建议显式提供 `layoutHint` 以免列数与手写列模板数量不一致。
- 非法 `layoutHint` 字符串抛的是**字符串**（`:79`）：写 `try { ... } catch (e) { console.error(e) }` 而不是 `e.message`。
- `<n>` 窄容器给 `0` 列时，业务需自行处理 `0` 列下布局/除法边界，不要在自定义渲染里假设列数恒 `>= 1`。
- 传组件前确认组件公开 `*Props` 或配置项类型确实包含 `GridLayoutProps` 对应字段；`layoutHint`/`layoutGridTracks` 在字段级配置里还要求处于分组（`group`）场景（见类型注释）。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-grid-layout.ts`
  - `src/_type/lib-type-grid-layout.ts`
  - `src/lib/shelf/grid-fields/TiGridFields.vue`
  - `src/lib/shelf/layout/grid/TiLayoutGrid.vue`
  - `src/lib/view/wall/TiWall.vue`
- **相关文档**
  - [use-viewport 容器尺寸监听](use-viewport.md)
  - [TiGridFields 栅格字段组](../../30.components/shelf/ti-grid-fields.md)
  - [TiLayoutGrid 栅格布局](../../30.components/shelf/ti-layout-grid.md)
  - [TiWall 墙贴](../../30.components/view/ti-wall.md)
