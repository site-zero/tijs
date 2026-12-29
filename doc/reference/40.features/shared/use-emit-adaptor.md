---
title: use-emit-adaptor 子事件适配转发
keywords: [hook, useEmitAdaptor, use-emit-adaptor, EmitAdaptor, events, 事件适配, 容器组件, stopPropagation, 事件改名]
status: draft
---

# `use-emit-adaptor` 子事件适配转发

## 解决什么问题

`useEmitAdaptor` 把「子组件抛出的事件名」映射成「父组件希望转发的事件名」，并返回一张可直接给 `v-on` 使用的事件监听表。它在容器类组件（如 `TiBlock`）中用于把内部块的事件改名后向上冒泡，或对原生事件做过滤（`src/lib/_features/use-emit-adaptor.ts:7-120`）。

> **关键限制（先读）**：boolean 型规则（`true`/`false`）与 `options.handler` 的全部转发逻辑**整段包在 `if (ignoreNativeEvents)` 分支内**（`src/lib/_features/use-emit-adaptor.ts:30-49`）。当 `ignoreNativeEvents` 为 `false` 时，boolean 规则不会按直觉「放行或屏蔽事件」，自定义规则也不会走该分支的统一处理。

## 适用组件

- **`TiBlock`**：公开 `BlockProps` 经由 `BlockSchema = ComRef & EmitAdaptorProps`（`layout-types.ts:22`）继承 `EmitAdaptorProps`，因此 `events` 是 `TiBlock` 公开支持的 prop。模板链路为 `<TiBlock :events="..." @happen="onHappen">`；`TiBlock` 内部触发 `happen` 时载荷为 `{ ...payload, block }`（`src/lib/shelf/block/TiBlock.vue:29-38`）。
- **`TiTextSnippet`**：`TextSnippetProps` 继承 `EmitAdaptorProps`（`text-snippet-types.ts:15`），同样公开支持 `events`；注意其内部 handler 在 `text-snippet-types.ts:18` 附近带有无条件的 `console.log` 调试输出（现状如实说明）。
- `EmitAdaptorProps` 定义在 `src/_type/core-types.ts:1055-1077`：`events?` 本身可选，键是子事件名，值是转发配置。

## 输入 Props

`useEmitAdaptor(comType, props, options?)`（`src/lib/_features/use-emit-adaptor.ts:7-120`）：

- `comType: string`：来源组件标识，仅作为日志/追踪上下文。
- `props`：含可选 `events?: Record<string, EmitAdaptor>`。`EmitAdaptor` 支持：
  - 字符串（如 `'saved'`）：把事件改名为指定名称后转发；若未配置 `options.handler` 则静默落入空分支（`:25` 附近的规则过滤与 `:30-49` 的 handler 调用）。
  - `true`：同名转发；`false`：在 `ignoreNativeEvents` 分支内被跳过。注意布尔/空串值 `false`、`''` 会在入口规则过滤（`:25` 附近）被跳过，不会生成监听键。
  - 自定义函数规则：直接按自定义规则处理，**不经过 `options.handler`**。
- `options`（默认 `{}`）：
  - `ignoreNativeEvents?: boolean`：默认行为分支开关。开启时原生 `Event` 实例（或原生类事件）会被 `stopPropagation()` 拦截且不转发；非原生载荷才走规则转发（`:30-49`）。关闭时上述 boolean/`options.handler` 逻辑不生效。
  - `handler?: (ev: EmitAdaptorEvent) => void`：收到转发事件后的回调，`EmitAdaptorEvent` 字段为 `{ eventName, orginName, data }`（注意字段拼写是 `orginName` 而非 `originName`，见 `src/_type/core-types.ts:1055-1077`）。

## 返回值 API

返回 `Record<string, Function>`（监听表，`src/lib/_features/use-emit-adaptor.ts:7-120`）：

- 键为 `events` 中通过过滤的事件名；值为事件处理函数，接收子组件抛出的原始载荷。
- 在 Vue 模板中通过 `v-on="listens"` 展开到子组件或元素上（文字说明即可，见下例）。
- `events` 未传或为空时返回 `{}`。

## 配合使用

下面示例演示字符串改名、`true` 同名转发、`false` 被跳过，以及原生 `Event` 在 `ignoreNativeEvents: true` 下被拦截：返回的 `keys` 只有 `change`、`click`（`disabledEvt` 因 `false` 不生成监听键），`forwarded` 只收到 `saved` 一条（因为 `click` 传入的是 `new Event('click')`）：

```ts
import { useEmitAdaptor, type EmitAdaptorEvent } from '@site0/tijs';

// 生成事件监听器表，在模板里通过 v-on 展开到子组件或元素上
export function demoEmitAdaptor() {
  const forwarded: EmitAdaptorEvent[] = [];
  const listens = useEmitAdaptor(
    'DemoContainer',
    { events: { change: 'saved', click: true, disabledEvt: false } },
    {
      ignoreNativeEvents: true,
      handler: (ev) => forwarded.push(ev),
    },
  );

  listens['change']?.({ id: 7 });            // 非原生载荷：字符串规则改名为 'saved' 后转发
  listens['click']?.(new Event('click'));    // 原生 Event：被 stopPropagation 后不转发
  return { keys: Object.keys(listens).sort(), forwarded };
}
```

真实链路参考 `TiAppModal`：它在 `src/lib/_modal/TiAppModal.vue:176-188` 构造 `BlockEmitAdaptors`（把模型事件名映射为同名），传给 `<TiBlock :events="BlockEmitAdaptors" @happen="onBlockEvent">`（`:366-370`），在 `onBlockEvent` 中从 `{ eventName, data }` 解构分发。

## 注意事项

- 原生事件拦截依赖 `ignoreNativeEvents` 为 `true`；若你的容器需要透传原生 DOM `click`，请确认该开关及规则组合，不要假设 `click: true` 在任何配置下都等价于原生冒泡。
- 转发回调里的 `orginName` 是源码既定拼写，外部代码解构或做类型注解时必须按 `orginName` 写。
- `options.handler` 不存在时，字符串改名规则也不会把事件发到任何地方；调用方必须提供 `handler`（或使用组件自带 handler）才能接住转发结果。
- 返回的监听表是普通对象快照；当 `events` 配置变化时需在 `computed` 中重新调用 `useEmitAdaptor`。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-emit-adaptor.ts`
  - `src/_type/core-types.ts`
  - `src/lib/shelf/block/TiBlock.vue`
  - `src/lib/tile/text-snippet/TiTextSnippet.vue`
- **相关文档**
  - [事件绑定](../../10.concepts/03-event-binding.md)
