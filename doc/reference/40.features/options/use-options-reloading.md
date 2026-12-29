---
title: use-options-reloading 选项异步重载
keywords: [hook, useOptionsReloading, use-options-reloading, reload, 异步加载, hint, pending, 竞态, 取消, loading, 选项重载]
status: draft
---

# `use-options-reloading` 选项异步重载

## 解决什么问题

可输入下拉（`TiInputCombo`）的候选选项是随输入关键字异步变化的：用户输入新关键字时，要带
新 hint 向加载函数要一份列表。`useOptionsReloading` 负责其中三件事：

1. 只读状态下不加载、清空并隐藏列表，加载前后两次检查只读状态；
2. 按**原始 hint 字符串键**做在途请求去重（相同 hint 并发触发只发一次 `load`），并切换
   `loading` / `ready` / `hide` 面板状态。

**它不提供的能力（边界必须写清）**：它**不保证跨 hint 请求的完成顺序**、**不做过期/慢旧响应丢弃**、
**不做跨 hint 取消**（不发 `AbortController`）。不同 hint 各自并发执行，慢旧 hint 响应完全可能后写
覆盖新 hint 的列表。它自身也不持有选项数据——所有读写都通过 `OptionsReloadingSetup` 回调桥接。

## 适用组件

- **`TiInputCombo`（唯一消费方）** —— `src/lib/input/combo/use-input-combo-api.ts:248-261` 调用本 hook，
  组件文档见 [ti-input-combo](../../30.components/input/ti-input-combo.md)。combo 传给它的真实 setup 值：
  - `hasOptionsData`: `computed(() => (props.loadOptions ? true : false))`（`use-input-combo-api.ts:84`）——
    含义是**「有没有配置 `loadOptions` 加载器」**，不是「列表是否非空」；
  - `isOptionsDataShow`: `computed(() => !isOptionsDataHide.value)`（`:83`）——即 `optionsStatus !== 'hide'`，
    不等同于「面板 ready 且非空」；
  - `needReloadWhenHintChange`: `() => true`（`:260`）——恒为真；
  - `_pipe_value`: `_pipe.value`（`:251`）——来自 `useValuePipe(props)` 的默认管道（默认含 `$TRIM`，所以
    `undefined` hint 经 `_.trim(undefined)` 会变成 `''` 再传给 `load`）；
  - `load`: `props.loadOptions`（`:259`）——就是组件用户传的 `loadOptions(query)` 回调（`InputComboProps.loadOptions?: (query?: string | null | undefined) => Promise<Vars[]>`），**不会自动改用 `props.options` 字典**（`InputComboProps` 本身也没有 `options` 字典来源字段）。combo 还把包装后的 `reloadOptionsData` / `tryReloadOptionsData` 暴露在组件实例方法上（`:263-269`）。
- **注意与 box3 选项链区分**：`TiInput`（box3）、`TiDroplist` 等走的是 `useBoxOptionsData.reloadOptioinsData`
  （`use-box-options-data.ts:88-144`），**不使用本 hook**——box3 的加载守卫、`tipUseHint`/`forceCookHint`
  与 `lastAbort` 现状见 [字典模型](../../10.concepts/06-dict-model.md) 与 [use-options-filter](./use-options-filter.md)。

## 输入 Props

本 hook **不接收 Props 对象**，只接收一份 `OptionsReloadingSetup` 桥接配置：

- **`_last_hint: LastHintApi`** —— 上次 hint 记录器（`useLastHint()`，`src/lib/input/box3/_fea/use-last-hint.ts`）：
  `setLastHint` / `tryPending` / `resolvePending` / `rejectPending`，负责相同键的等待队列去重。
- **`_pipe_value: ValuePipeApi`** —— hint 预处理管道（[use-value-pipe](../value/use-value-pipe.md) 的返回函数），
  请求前对 `hint` 加工一次再传给 `load`。
- **`isReadonly: () => boolean`** —— 当前是否只读。
- **`hasOptionsData: () => boolean`** —— 触发加载的前置开关函数（**不是「已加载过非空数据」**）：
  `reloadOptionsData` 和 `tryReloadOptionsData` 都把它作为前置条件；`TiInputCombo` 传的是 `() => !!props.loadOptions`。
- **`isOptionsDataShow: () => boolean`** —— 选项列表当前是否处于展示状态（combo 里等价于状态非 `'hide'`）。
- **`setOptionsStatus(s: BoxOptionsStatus)`** —— 切换面板状态（`'loading'` / `'ready'` / `'hide'` 等）。
- **`getOptionsData() / setOptionsData(d: Vars[])`** —— 读写当前选项列表。
- **`load?: (hint?: string) => Promise<Vars[]>`** —— 实际的数据加载函数；不提供则不会触发重载。
- **`needReloadWhenHintChange: () => boolean`** —— 为真时即使 `isOptionsDataShow()` 为真也会重载；为假时只在
  `!isOptionsDataShow()` 时才重载。

## 返回值 API

`useOptionsReloading(setup)` 返回 `{ reloadOptionsData, tryReloadOptionsData }` 两个 async 函数。
两者的返回值与错误契约**并不对称**，不要假设 `tryReloadOptionsData` 会返回新列表或向外抛错：

### `reloadOptionsData(hint?)`（直接强刷入口）

源码 `use-options-reloading.ts:32-53`：

1. **只读**（`isReadonly()` 为真）：调 `setOptionsStatus('hide')` 和 `setOptionsData([])` 后直接 `return`（resolve `undefined`），不调用 `load`。
2. **非只读但守卫不满足**（`!(hasOptionsData() && load)`，即 `hasOptionsData()` 为假或 `load` 未提供）：
   函数体**什么都不做**——不置 `'loading'`、不清数据、不改状态、不调 `load`，直接 resolve `undefined`。
3. **非只读且 `hasOptionsData() && load` 同时成立**：
   置 `'loading'` → `_pipe_value(hint)` 加工 hint → `await load(piped_hint)` → **无条件** `setOptionsData(re)` →
   复查 `isReadonly()` 决定置 `'hide'`（加载期间变只读）还是 `'ready'`。完成后自身 resolve `undefined`。
- 直接调用本函数**不经过** `_last_hint` 队列去重，也不会更新 `LastHint.value`；若 `load` reject，本函数自身 Promise **向外 reject 该错误**。

### `tryReloadOptionsData(hint?)`（带去重判断的入口）

源码 `use-options-reloading.ts:55-87` 与 `use-last-hint.ts:24-86`：

1. 重载判定 `need_reload_options = hasOptionsData() && (needReloadWhenHintChange() || !isOptionsDataShow())`。
2. `_last_hint.setLastHint(hint)` 记录**原始 `hint`**（在管道加工之前）。
3. `_last_hint.tryPending(hint)` 按 `genPendingKey(hint) = hint || "|<-EMPTY->|"` 去重：
   - 键已存在（同键在途）：返回队列 Promise（`tryReloadOptionsData` 直接 `return ing`），调用方拿到的是
     等待者 Promise——resolve 值是首个请求完成时的 `getOptionsData()` 列表；若 `load` 失败则 **reject 该错误**。
   - 首次遇到该键：建立空等待数组并返回 `undefined`。注意 `undefined` 和 `''` 都是 falsy，**共用同一个键**
     `"|<-EMPTY->|"`——并发调用 `tryReloadOptionsData(undefined)` 和 `tryReloadOptionsData('')` 会合并成一次请求！
     反之两个不同原始 hint 即便经 `_pipe_value` 加工后变成同一个字符串，键仍不同，**不会合并**（因为键在
     `_pipe_value` 之前生成）。
4. 需要重载则 `try { await reloadOptionsData(hint) } catch (err) { _last_hint.rejectPending(err, hint); }`：
   - **`load` 抛错时**：`rejectPending` 把错误交给**队列里的重复调用方（等待者）并删除该键**；随后 `:85-86`
     再执行 `resolvePending` 时该键已不存在、无效果。而**首个触发本次加载的调用方自己的 Promise 在 catch 后
     继续走完正常流程，resolve 为 `undefined`（不向外 reject）**！
   - **正常完成或无需重载时**：执行 `resolvePending(getOptionsData(), hint)` 唤醒并清理等待队列；首个调用方
     函数末尾没有 `return`，自身同样 resolve **`undefined`**（而不是列表）。

**实践建议**：如果你的代码需要拿到新列表或感知加载错误，不要用 `tryReloadOptionsData` 的首发返回值——
改用 `reloadOptionsData`（但要自行处理 reject 与同 hint 并发），或在 `load` 闭包内部处理业务参数与错误，
不要写 `const list = await reloader.tryReloadOptionsData(hint)` 当列表用。

## 配合使用

- **与 `useOptionsFilter`**：拉回的列表经 `setOptionsData` 写回后，再由 [use-options-filter](./use-options-filter.md)
  拼装面板最终列表。
- **与 `useValuePipe`**：hint 在传给 `load` 前经 `_pipe_value` 加工，见 [use-value-pipe](../value/use-value-pipe.md)。
- **与字典 `queryData`**：在 `load` 里查询字典时，`hint` 参数传**字符串** `dict.queryData(hint ?? '')`，
  **不要传对象 `{ hint }`**：
  - `queryData` 在 `_.isEmpty(args)`（含空串 `''`、`undefined`、`[]`）时直接回退全量 `getData`——所以
    `queryData('')` 表示查全量而不是查空关键字。
  - 非空字符串在默认 `dft_query` 下按 `text`/`value` 包含、正则或区间匹配；对象 `{ hint: 'A' }` 则会被当成
    字段 `hint` 的 `Match` 描述，在默认匹配下通常返回 `[]`（配置型非函数 `query` 下甚至会因字符串化失真误匹配）。
    完整 `queryData` 分支与取消边界见 [字典模型](../../10.concepts/06-dict-model.md)。

完整可独立运行的示例（自带真实 `dict`、`useLastHint` 与 `useValuePipe` 前置）：

```ts
import { Dicts, useLastHint, useOptionsReloading, useValuePipe } from "@site0/tijs";
import { reactive } from "vue";
import type { BoxOptionsStatus, Vars } from "@site0/tijs";

const dict = Dicts.createDict(
  Dicts.makeDictOptions({
    data: [
      { value: "a", text: "A" },
      { value: "b", text: "B" },
    ],
  }),
);

const state = reactive<{
  isReadonly: boolean;
  optionsStatus: BoxOptionsStatus;
  optionsData: Vars[];
}>({
  isReadonly: false,
  optionsStatus: "hide",
  optionsData: [],
});

const reloader = useOptionsReloading({
  _last_hint: useLastHint(),
  _pipe_value: useValuePipe({ valuePiping: [] }), // 恒等管道：hint 原样传给 load
  isReadonly: () => state.isReadonly,
  hasOptionsData: () => true, // 有字典可查；若写 () => !state.optionsData.length 会导致空初始列表永远无法首载
  isOptionsDataShow: () => state.optionsStatus !== "hide",
  setOptionsStatus: (s: BoxOptionsStatus) => {
    state.optionsStatus = s;
  },
  getOptionsData: () => state.optionsData,
  setOptionsData: (d: Vars[]) => {
    state.optionsData = d;
  },
  load: async (hint?: string) => dict.queryData(hint ?? ""), // hint 传字符串；空串回退全量
  needReloadWhenHintChange: () => true,
});

async function main() {
  // 首发调用 resolve 为 undefined，但 setOptionsData 已把查询结果写进 state.optionsData
  const firstRet = await reloader.tryReloadOptionsData("a");

  if (firstRet !== undefined || state.optionsStatus !== "ready") {
    throw new Error("unexpected tryReloadOptionsData first-caller return or status");
  }
  if (state.optionsData.length !== 1 || state.optionsData[0].value !== "a") {
    throw new Error("expected queryData('a') to update state.optionsData");
  }
}

void main();
```

若 `hint` 还需要拼业务参数（如国家码），直接在 `load` 闭包里读取业务上下文组装查询参数即可；同时保证
`load` 自己处理内部异常或让调用方理解上述 reject 规则。`tryReloadOptionsData` 内部的 `_last_hint` 是外部传入
的，如果想观察组件最近一次请求 hint 可另读 `_last_hint.LastHint.value`（它记录的是原始 hint）。

## 注意事项

- **`hasOptionsData` 别写成「列表非空」**：示例反模式 `hasOptionsData: () => !_.isEmpty(state.optionsData)`
  会在初始列表为空时让 `reloadOptionsData` 和 `tryReloadOptionsData` 都跳过加载——**永远无法完成首次加载**。
- **只读二次防守的真实顺序**：加载完成后先执行 `setOptionsData(re)`，再查一次 `isReadonly()` 决定把状态
  置 `'hide'` 还是 `'ready'`。所以等待期间切成只读时，数据**仍会被写入**，只是面板状态设为 `'hide'` 而不显示。
- **去重只按原始 hint 键，不挡跨 hint 乱序**：相同原始 hint 在途期间只发一次 `load`；但不同 hint 并发时
  没有任何版本号/序号比对，慢旧 hint 响应后完成会覆盖新 hint 已写入的列表。若业务要求「只有最新 hint 的
  结果生效」，需在 `load` 内部自行实现——例如闭包里记录最后一次请求的序号，在返回结果前比对序号丢弃过期
  结果，或在 `load` 内部维护 `AbortController` 取消上一次底层请求。
- **本 hook 自身不发 `AbortController`**：pending 队列去重靠 `LastHintApi`，底层取消取决于 `load` 自己。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-options-reloading.ts` —— 本 hook 实现。
  - `src/lib/input/combo/use-input-combo-api.ts` —— 唯一消费方。
  - `src/lib/input/box3/_fea/use-last-hint.ts` —— `LastHintApi` 队列实现。
- **相关文档**
  - 拉回数据后的拼装：[use-options-filter](./use-options-filter.md)。
  - hint 预处理：[use-value-pipe](../value/use-value-pipe.md)。
  - 字典 `queryData` 参数分支与缓存边界：[字典模型](../../10.concepts/06-dict-model.md)。
  - 消费方 `TiInputCombo`：[ti-input-combo](../../30.components/input/ti-input-combo.md)。
