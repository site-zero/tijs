---
title: use-app-bus 应用级消息总线
keywords: [hook, createAppBus, watchAppResize, use-app-bus, TiAppBus, 消息总线, BUS, APP_RESIZE, AppEvents]
status: draft
---

# `use-app-bus` 应用级消息总线

## 解决什么问题

`createAppBus` 与 `watchAppResize` 为应用或模态框提供一条事件总线以及窗口尺寸变化的广播通道：创建总线、写入环境变量 `BUS`、监听 `window` resize 并转发为总线上的 `APP_RESIZE` 事件（`src/lib/_features/use-app-bus.ts:6-35`）。

> **关键限制（先读）**：「组件卸载」不等于「彻底销毁总线」。卸载回调只会把环境变量 `BUS` 清为 `null` 并调用 `bus.depose()`；而 `TiBusImpl.depose()`（`ti-bus.ts:301-304`）**只把自己从全局注册表 `ALL_BUS` 移除**，既不清除总线上的 `.on` 监听器，也不移除 `window` 上的匿名 `resize` 监听。此外多实例并存时共享 `BUS` 会互相覆盖、任一实例卸载都会把共享 `BUS` 清成 `null`（详见下节与注意事项）。

## 适用组件

- **唯一组件消费方**：`src/lib/_modal/TiAppModal.vue:35-37`——`:35` 调 `createAppBus` 建总线、`:36` 单独执行 `provide(BUS_KEY, bus)`（向弹窗子树提供总线注入键，这是除了环境变量 `BUS` 之外的另一条分发通道）、`:37` 挂接窗口 resize 广播。
- **非组件 Props**：`createAppBus`/`watchAppResize` 是函数 API，不是通过组件 props 传入配置的 `*Props`。`TiAppModal` 的使用者不需要（也不应）给弹窗传 `bus` prop；内部块组件通过 `inject` 对应的 bus 键或事件机制接收消息。
- 业务代码也可在自己的模块/弹窗外壳中调用这两个函数自建总线，但需自行承担下述多实例与清理边界。

## 输入 Props

- `createAppBus(deposer: (hook: () => void) => void)`（`src/lib/_features/use-app-bus.ts:6-14`，形参名 `deposer`，类型 `BusDeposeCallback` 见 `:4`）：
  - 内部 `new TiBusImpl(...)` 时会在构造函数里把实例注册进全局 `ALL_BUS`（`ti-bus.ts:92-97`），并调用 `setEnv('BUS', bus)` 把实例写进共享环境对象（示例 B11 实测创建后 `getEnv('BUS') === bus` 为 `true`）。
  - 第 1 个**必传**参数（`deposer`）是**接收卸载回调的注册函数**：源码 `:9` 无条件调用 `deposer(hook)`，没有 `?` 可选标记，省略时 TypeScript 编译报错、运行时抛 TypeError。形如 `(hook: () => void) => void`。在组件 setup 中通常传 `onUnmounted`（例如 `createAppBus(onUnmounted)`）；测试或非组件环境可像示例一样传一个回调捕获器把 `hook` 存下来手动调用。内部生成的 `hook` 执行 `setEnv('BUS', null)` 与 `bus.depose()`。
- `watchAppResize(bus, win = window)`（`src/lib/_features/use-app-bus.ts:31-35`）：
  - `bus`：已创建的 `TiBus` 实例，resize 时向它发送 `AppEvents.APP_RESIZE` 消息；
  - `win`：窗口对象，**默认参数为全局 `window`**；可通过第 2 参显式传入以适配多窗口/iframe 或测试替身。

## 返回值 API

- `createAppBus(...)` 返回 `TiBus` 实例（底层 `TiBusImpl`）：
  - `bus.on(eventName, handler)` / `bus.off(...)`（`ti-bus.ts:181-235`）：订阅/退订事件；handler 收到的是 **`BusMsg` 消息对象**（`ti-bus.ts:42-45,127-134`），事件名在 `msg.name` 上（如示例中 `msg.name` 为 `'app-resize'`），业务载荷在消息数据的相应字段上，不要直接把第 1 参当成业务 payload。
  - `AppEvents.APP_RESIZE` 是窗口尺寸广播事件名常量（示例字符串值为 `'app-resize'`）。
  - `bus.depose()`（`ti-bus.ts:301-304`）：从 `ALL_BUS` 注销，但不清监听表（见上）。
- `watchAppResize(...)`：在 `win` 上注册匿名 `resize` 监听器，回调里通过总线发出 `APP_RESIZE`（源码未返回用于手动解绑的句柄，见 `:31-35`）。

## 配合使用

下面示例在纯 JS 环境里注册卸载回调、监听 `APP_RESIZE` 并派发一次窗口 resize，随后手动调用卸载回调：卸载前 `getEnv('BUS')` 是总线本身、收到了 `['app-resize']`；卸载后 `getEnv('BUS', 'cleared')` 回退为 `'cleared'`（即共享 env `BUS` 已被清为 `null`）：

```ts
import { AppEvents, createAppBus, getEnv, watchAppResize } from '@site0/tijs';

// deposer 在组件里传 onUnmounted；也可传自定义回调注册器便于测试
export function demoAppBus() {
  const events: string[] = [];
  let disposeBus!: () => void;
  const bus = createAppBus((hook) => { disposeBus = hook; }); // 内部 setEnv('BUS', bus)
  watchAppResize(bus, window);                                 // 默认 win=window，可显式传入

  bus.on(AppEvents.APP_RESIZE, (msg) => { events.push(msg.name); });
  const busInEnvBeforeDispose = getEnv('BUS') === bus;
  window.dispatchEvent(new Event('resize'));

  disposeBus(); // 卸载回调：setEnv('BUS', null) + bus.depose()（不清 bus 监听器，不移除 resize 监听）
  return {
    busInEnvBeforeDispose,
    eventsBeforeDispose: events,
    busInEnvAfterDispose: getEnv('BUS', 'cleared'),
  };
}
```

在组件里照 `TiAppModal` 的方式组合：setup 中 `createAppBus(onUnmounted)`、按需 `provide(BUS_KEY, bus)`、`watchAppResize(bus)`，子组件用注入的 bus 或总线引用 `.on(...)` 订阅。

## 注意事项

- **多实例共享 `BUS` 覆盖**：env `BUS` 是全局单槽位。若同时存在两个总线 A、B，B 创建后 `getEnv('BUS')` 变为 B；此时卸载 A（执行卸载 hook）也会把共享 env `BUS` 置为 `null`，导致仍存活的 B 在 `getEnv('BUS')` 上找不到自己。需要可靠隔离时请走组件树 `provide`/`inject`（如 `TiAppModal.vue:36` 的 `BUS_KEY`）或显式传递 `bus` 引用，不要依赖全局 `getEnv('BUS')` 做多实例寻址。
- **匿名 resize 监听不移除**：`watchAppResize` 在 `win` 上挂的是匿名函数，卸载 hook 并不会调用 `removeEventListener('resize', ...)`；长生命周期窗口里反复挂载/卸载会累积匿名监听器，每个都会尝试向各自的 bus 发消息（且 `bus` 引用被闭包持有无法随 `depose` 释放）。
- **`depose` 不清事件监听**：若调用方仍持有已 `depose` 的 `bus` 引用，其 `.on` 注册过的回调仍在总线内部，手动 `bus.emit`/派发事件时仍可能被触发。要退订请显式 `bus.off`。
- **SSR 边界**：`watchAppResize(bus)` 的默认参数 `win = window` 在函数调用时才求值——在 Node SSR（无全局 `window`）中省略第 2 参调用会立即抛 `ReferenceError: window is not defined`。SSR 或测试无 DOM 环境必须避免无保护调用或显式传安全窗口替身。
- `BusMsg` 的完整字段（`name` 与数据字段结构）以 `ti-bus.ts` 中类型定义为准；读取 `msg.data` 前先做类型收窄。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-app-bus.ts`
  - `src/lib/_modal/TiAppModal.vue`
- **相关文档**
  - [_top 顶级工具](../../20.core-utils/160-top.md)
