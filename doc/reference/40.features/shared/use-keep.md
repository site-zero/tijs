---
title: use-keep 状态持久化存取
keywords: [hook, useKeep, use-keep, keep, keepAt, keepMode, session, local, 持久化, TiStore, 状态保存]
status: draft
---

# `use-keep` 状态持久化存取

## 解决什么问题

`useKeep` 给标签页选中态、分栏尺寸、表格列配置、地图缩放级别等界面状态提供一层基于 `TiStore.session` / `TiStore.local` 的持久化存取封装（`src/lib/_features/use-keep.ts:58-134`）。它把键名简写解析、JSON5 序列化、默认值回退和数字还原统一起来，业务代码不必每次手写 `sessionStorage`/`localStorage` 判空。

> **关键限制（先读）**：`keepAt` 为空（未传或空字符串）时，`enabled` 为 `false`，所有读写/删除都是静默空操作并返回默认值（`src/lib/_features/use-keep.ts:71-103,123-125`）。此外，`save` 对字符串**不加引号原样存储**，而 `loadObj` 会对取出的串执行 `JSON5.parse`——用 `save('abc')` 存的值再调 `loadObj()` 会抛解析异常。

## 适用组件

公开 Props 字段的类型均为 `KeepInfo`（`KeepProps | string`，`src/lib/_features/use-keep.ts:10-30`），但**各组件字段名与默认存储介质不同**，不能笼统记成统一叫 `keep`：

- `keepTab`（TiTabs、TiTabsForm、TiLayoutTabs；声明在 `layout-types.ts:97`）：标签页激活项持久化。
- `keepShown` / `keepSizes`（LayoutGrid，`ti-layout-grid-types.ts:28-29`）：分栏显隐与尺寸持久化，内部经 `use-grid-keep.ts:16-17` 调用。
- `keepColumns`（TiTable，`ti-table-types.ts:115`）：表格列配置持久化，内部经 `use-table-keep.ts:16-18` 与 `makeKeepProps` 处理（`makeKeepProps` 默认 `keepMode` 为 `'local'`，见 `src/lib/_features/use-keep.ts:136-146`）。
- `keepMajor`（TiComboFilter，`ti-combo-filter-types.ts:55`）：**该组件已弃用**，此处仅作现状说明，不推荐在新代码中使用。
- `keepZoomBy`（TiLbsMap，`ti-lbs-map-types.ts:340`）：地图缩放级别持久化，内部见 `use-lbs-map.ts:62`。
- 也可直接在业务代码中调 `useKeep(...)`；它不是只能由组件 props 驱动的内部机制。

## 输入 Props

`useKeep(info?: KeepInfo)` 与 `KeepProps`（`src/lib/_features/use-keep.ts:18-30,36-51,58-69`）：

- `KeepProps.keepAt?: string`：存储键名；可选，缺省即未启用。
- `KeepProps.keepMode?: 'session' | 'local'`：默认 `'session'`；决定读写 `TiStore.session` 还是 `TiStore.local`。
- 字符串简写 `info` 按正则 `/^((session|local):\s*)?(.+)/` 解析（`src/lib/_features/use-keep.ts:41`，注意冒号后允许空白，且**没有转义反斜杠写法**）：
  - `'demo-tab'` → `{ keepAt: 'demo-tab', keepMode: 'session' }`（默认介质）；
  - `'local: demo-tab'` → `{ keepAt: 'demo-tab', keepMode: 'local' }`（冒号后空白会被 `_.trim` 去掉）；
  - 对象 `{ keepAt: 'my-key', keepMode: 'local' }` 直接深拷贝使用；`info` 未传时不报错，`keepAt` 为 `undefined`、`mode` 为 `'session'`。

## 返回值 API

返回 `KeepFeature`（`src/lib/_features/use-keep.ts:123-133`）：

- `storeKey: string | undefined`：实际存储键（解析后的 `keepAt`）。
- `enabled: boolean`：`!_.isEmpty(keepAt)`（`:125`）。
- `mode: 'session' | 'local'`：当前介质模式。
- `save(data: any)`（`:85-96`）：`string`/`boolean`/`number` 原样 `keep.set`；其他类型（对象、数组、null 等）先 `JSON5.stringify` 再存。`keepAt` 为空时不写。
- `load(dft?: string)`（`:71-76`）：读字符串，键不存在时返回 `dft`；`keepAt` 为空返回 `dft`。
- `loadObj(dft?: Vars)` / `loadArray(dft?: any[])`（`:98-112`）：读出的非空字符串经 `JSON5.parse` 还原；空值返回 `dft ?? null`。
- `loadNumber(dft?: number)`（`:114-121`）：`parseFloat` 解析，失败或空值时返回 `dft ?? 0`。
- `remove()`（`:79-83`）：删除该键。

## 配合使用

下面示例演示 session 存储、对象与数字分别用对应 `load*` 方法读回，以及 `remove` 后回退默认值；`finally` 清理测试键避免污染存储：

```ts
import { useKeep } from '@site0/tijs';

// 键名可用 "键名" / "session:键名" / "local:键名" 简写；默认 keepMode 为 session
export function demoKeep() {
  const keep = useKeep('session:demo-keep-tab');
  try {
    keep.save({ active: 'detail' }); // 对象经 JSON5 序列化存储
    const obj = keep.loadObj();

    keep.save(3.5); // 数字原样存储，loadNumber 经 parseFloat 还原
    const num = keep.loadNumber();

    keep.remove();
    const afterRemove = keep.load('none'); // 键不存在时返回 dft
    return { mode: keep.mode, storeKey: keep.storeKey, enabled: keep.enabled, obj, num, afterRemove };
  } finally {
    keep.remove();
  }
}
```

组件里若键名来自 props（例如 `keepTab`），通常写 `const keep = computed(() => useKeep(props.keepTab))` 或在使用前解析 `KeepInfo`，保证 props 变化时使用新键。

## 注意事项

- **序列化配对**：对象/数组请用 `save` + `loadObj`/`loadArray`；字符串若想用 `loadObj` 读回，需自行保证存入的是合法 JSON5 文本（例如带双引号的 JSON 字符串），否则 `JSON5.parse` 会抛错。纯字符串读取请用 `load()`。
- **SSR / 无 storage 环境**：底层走 `TiStore` 的浏览器存储实现；在纯 Node SSR 且未提供 storage polyfill 的环境下读写可能抛 `TypeError`，应在客户端挂载后或确认 storage 可用时使用。
- `makeKeepProps(info, dftKeepMode = 'local')`（`:136-146`）是独立的辅助函数，默认介质与 `useKeep` 的 `'session'` **不同**；组件若经它构造 `KeepProps`，默认值以组件自己的 `makeKeepProps` 调用参数为准。
- 返回对象中的 `storeKey`/`enabled`/`mode` 是创建时的普通值快照，后续外部改 `KeepProps` 对象字段不会自动刷新它们，需要重新调用 `useKeep`。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-keep.ts`
  - `src/lib/shelf/layout/tabs/TiLayoutTabs.vue`
  - `src/lib/view/table/use-table-keep.ts`
- **相关文档**
  - [共享 Props](../../10.concepts/02-common-props.md)
