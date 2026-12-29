---
title: 事件绑定
keywords: [事件, emit, emits, EmitAdaptor, exampleModel, 事件适配, change, value, 事件回写]
status: draft
---

# 事件绑定

## 要解决的问题

组件发出一次事件，在不同场景下有三条完全不同的处理路径：

1. **组件本身**：按 Vue 标准声明 `emits` 并在用户操作时 `emit` 载荷；业务用 `@事件名` 监听。
2. **容器组件的事件适配**：容器用 `events` Prop 描述子组件事件是改名、拦截原生冒泡，还是交给自定义函数，再用 `useEmitAdaptor` 生成监听函数映射。
3. **外部演示工程的配置回写**：`ti-demo` 的 Playground 想把组件事件自动写回右侧可编辑的 `comConf` JSON，用 `TiComInfo.exampleModel` 描述规则。

**这三层不要混成一套公共运行时机制**：第 2 层的 `useEmitAdaptor` 在 TiJS 包内导出；第 3 层的 `exampleModel` 只是 `TiComInfo` 上的一个描述字段，TiJS 包内没有处理它的执行器，实际消费方是外部 `ti-demo` 的 `use-playground-api.ts`（路径与分支见下）。

## 解决思路

### 第一层：组件 `emits` 与真实发出

组件在 `ti-xxx-types.ts` 声明 Emitter 类型并在 `.vue` 中 `defineEmits`。例如 `TiButton` 的类型源码就是：

```ts
export type ButtonEmitter = {
  (event: "click", payload: any): void;
};
```

但类型声明不等于一定发出。`TiButton.vue` 实际声明的是 `(event: string, payload: any) => void`，并在 `onClick` 分支里判断：若配置了 `props.action` 回调则调用 `props.action(props.value)`（不再 `emit`），否则执行 `emit("click", props.value)`。所以看组件事件要核对 **`XxxEmitter` 类型 + `.vue` 的 `defineEmits` + 实际 `emit` 调用点 + 回调接管分支**；包装组件还要查 `v-bind` / attrs fallthrough 是否把监听透传到了子组件。

`TiComImpl` 构造时读取运行时 `this.com.emits`，用 `_.forEach(this.com.emits, eventName => this.events.push(eventName))` 生成 `events: string[]`。这依赖 `com.emits` 的运行时值是可迭代的键/值结构：`<script setup>` 编译出的字符串数组正常；若手写选项式 `emits` 对象带校验函数，`_.forEach` 遍历的是对象的值，可能把校验函数放进 `events`。因此不要手工在 `TiComInfo` 里另写 `events` 字段（类型中也不存在）。

### 第二层：`EmitAdaptorProps` 与 `useEmitAdaptor`

类型定义（`src/_type/core-types.ts`）：

- `EmitAdaptor = boolean | string | EmitAdaptorHandler`
- `EmitAdaptorHandler = (payload: EmitAdaptorEvent) => void`
- `EmitAdaptorEvent = { eventName: string; orginName: string; data: any }`（注意公开字段名拼写是 **`orginName`**）
- `EmitAdaptorProps = { events?: Record<string, EmitAdaptor> }`

`useEmitAdaptor(COM_TYPE, props, options = {})` 遍历 `Object` 键（`_.keys(props.events)`）生成 `Record<string, Function>` 返回，**它只返回监听函数表，不会自动挂到子组件上**；容器组件还要把这组函数绑定到子组件事件（或经模板 `v-on` 绑定）。`options` 类型为 `{ ignoreNativeEvents?: boolean; handler?: EmitAdaptorHandler }`，`ignoreNativeEvents` 缺省为 `true`。

它的真实分支有几处反直觉的 legacy 细节，使用前先看清下面这张表（以下行为已在构建产物上逐分支实测）：

| `adaptEmit` 取值 | 生成监听? | `ignoreNativeEvents: true`（默认） | `ignoreNativeEvents: false` |
| --- | --- | --- | --- |
| `false` / `""` 等假值 | **否**（`if (!adaptEmit) continue`） | 该事件在返回表中**没有函数** | 同左 |
| `true` | 是 | 原生 `Event`：`stopPropagation()` 后返回；非原生：若有 `options.handler` 则调用（原事件名） | **监听器存在但函数体什么都不做**（既不 stop，也不调 `handler`） |
| 非空字符串模板 | 是 | 原生 `Event`：stop 后返回；否则按 `{ eventName, payload }` 上下文执行 `Tmpl.exec` 改名后调 `options.handler`（未提供 handler 则无外部动作） | 原生 `Event` 不 stop，照样改名并调 `options.handler` |
| 自定义函数 `adapt` | 是 | 原生 `Event`：stop 后返回（**不再调用 `adapt` 自定义函数**）；非原生：直接调 `adapt({ eventName, orginName: eventName, data })` | 原生/非原生都直接调 `adapt`，**不经过 `options.handler`** |

概括成一句：`useEmitAdaptor` 里的 `ignoreNativeEvents` 实际更像「外层总开关 + 原生事件闸门」——为 `true` 时布尔 `true` 才在非原生事件上走 `options.handler`，为 `false` 时布尔分支反而整个失效。下面代码锁定这几个已核实的边界：

```ts
import { useEmitAdaptor } from "@site0/tijs";

// false 是假值：不会生成监听函数
const falseMap = useEmitAdaptor("Demo", { events: { click: false } });
if ("click" in falseMap) {
  throw new Error("adaptEmit=false 当前被跳过，不应生成监听");
}

// 布尔 true + ignoreNativeEvents=false：非原生载荷也不会调用 options.handler
let calls = 0;
const boolMap = useEmitAdaptor(
  "Demo",
  { events: { click: true } },
  { ignoreNativeEvents: false, handler: () => { calls++; } },
);
boolMap.click({ v: 1 });
if (calls !== 0) {
  throw new Error("ignoreNativeEvents=false 下布尔分支当前不调用 handler");
}

// 字符串模板上下文是 { eventName, payload }，改名结果传给 options.handler
const seen: string[] = [];
const strMap = useEmitAdaptor(
  "Demo",
  { events: { rowClick: "item-${payload.id}" } },
  { handler: (e) => seen.push(`${e.eventName}|${e.orginName}|${e.data.id}`) },
);
strMap.rowClick({ id: 7 });
if (seen[0] !== "item-7|rowClick|7") {
  throw new Error(`字符串适配结果不符：${seen[0]}`);
}

// 自定义函数分支调用自身，调用的是 EmitAdaptorHandler 形参（不经过 options.handler）
let customName = "";
const fnMap = useEmitAdaptor(
  "Demo",
  { events: { click: (e) => { customName = `${e.eventName}:${e.data}`; } } },
);
fnMap.click("ok");
if (customName !== "click:ok") {
  throw new Error(`自定义适配结果不符：${customName}`);
}
```

### 第三层：`exampleModel` 与外部 Playground 回写

`TiComInfo.exampleModel` 的类型是：

- 记录表 `Record<string, TiComExampleModelTarget | TiComExampleModelTarget[]>`；`TiComExampleModelTarget` 可以是字符串、对象 `{ key, val, mode?, scope? }` 或函数 `(val, oldComConf) => Vars`；
- 或者顶层函数 `(eventName, payload) => void`；未声明时 `TiComImpl` 补默认 `{ change: "value" }`（`_.cloneDeep` 后存入）。

**消费方位置**：`ti-demo/src/components/playground/use-playground-api.ts`（不在 `@site0/tijs` 包内）。核对行号以当前工作区文件为准：核心函数是 `__handle_sub_event`（约 `:62-145`）与生成监听表的 `getLiveEventHandlers`（约 `:147-164`）。

数据流顺序：

1. `getLiveEventHandlers()` 先取 `models = comInfo.exampleModel ?? { change: "value" }`，对 `_.keys(models)` 中每个事件名返回 `__handle_sub_event`；再遍历 `comInfo.events`，对不在 `re` 里的其余事件生成一个**只向 `_bus.emit(eventName, payload)` 广播、不改配置**的函数。
   - **顶层 `exampleModel` 是函数的接线缺口**：`__handle_sub_event` 内部虽然写了 `if (_.isFunction(model)) { model(eventName, payload); return; }`，但外层 `_.keys(函数)` 返回 `[]`（已实测为 0），所以当前 `ti-demo` 对纯函数形式的 `exampleModel` **不会为它绑定任何 `__handle_sub_event` 监听**。不要把顶层函数分支写成「当前 Playground 已正常调用的能力」。常用且能接线的是记录表形式。
2. `__handle_sub_event` 收到适配后的 `EmitAdaptorEvent`（解构出 `eventName` 与 `data: payload`）后，第一件事是 `_bus.emit(eventName, payload)` 广播到总线，然后才处理回写；事件没命中 `model[eventName]`（或 `target` 为假值）时，只广播不更新配置。
3. `target` 存在时用 `_.concat(target)` 归一成数组，逐个处理（支持一个事件写多个目标）：

   - **字符串 target（如 `{ change: "value" }`）**：执行 `key = Tmpl.exec(target, payload)`，再 `_.set(delta, key, payload)` 把**原始 `payload` 原样**放进 `delta`。这里 `Tmpl.exec` 的上下文就是 `payload` 本身（所以路径写 `data.${name}` 读的是 `payload.name`，不是 `payload.payload.name`）。字符串 target 没有 `mode` 字段，`update_mode` 保持 `"assign"`。因为更新阶段用的是 `_.assign(scopedData, delta)` 而不是 `_.set` 到 `scopedData`，若 `key` 是多级路径如 `data.name`，`_.set` 先生成嵌套 `delta = { data: { name: val } }`，浅 `_.assign` 会把 `scopedData.data` 整个替换掉同级兄弟字段（例如 `{ a: 1 }` 变成 `{ name: ... }`）。需要深合并时用下面的对象 target 并设 `mode: "merge"`。
   - **对象 target `{ key, val, mode?, scope? }`**：
     - `key = Tmpl.exec(target.key, payload)`（上下文同样是 `payload`）；
     - `val = Util.explainObj(payload, target.val, { jsValue: { autoNum: false, autoBool: false, autoJson: false, autoDate: false } })`——常见写法 `val: "=value"` 从 `payload.value` 取值，且这里显式关闭了数字/布尔/JSON/日期自动转换，所以 `payload.value === "123"` 时 `val` 仍是字符串 `"123"`；
     - `mode`：传了就用 `target.mode`，否则 `"assign"`；
     - `scope`：若提供，先算 `scopeKey = Tmpl.exec(target.scope, payload)`（上下文也是 `payload`），再 `scopedData = _.get(scopedData, scopeKey)`；随后若 `!scopedData`（子对象不存在或为空值）直接 `continue` 跳过本次写入，`scope` 不会自动创建缺失层级；
     - `key === "..."` 时用 `_.assign(delta, val)` 把 `val` 的键铺进 `delta`，否则 `_.set(delta, key, val)`；
     - 最后 `mode === "assign"` 执行 `_.assign(scopedData, delta)`（顶层浅合并），否则执行 `_.merge(scopedData, delta)`（深合并）。
   - **函数 target**：执行 `_cus_config_var.value = target(payload, _cus_config_var.value ?? {})` 并 `continue`——用函数的返回值**替换**整个配置对象，不经过 `scopedData` / `mode` 合并。若同一数组后面还有字符串/对象 target，它们会继续基于这个新 `_cus_config_var.value` 写入。

4. **Map 转换只在对象 target 链上出现，不是通用承诺**：
   - 字符串 target 直接把原始 `payload` 交给 `_.set(delta, key, payload)`，**不做 Map → 普通对象转换**。
   - 函数 target 把原始 `payload` 直接交给用户函数，也不做该转换。
   - 对象 target 中，先经上面的 `Util.explainObj` 计算 `val`：路径取值 `=path` 会走 `Str.toJsValue(v, options.jsValue)`，其中 `autoMap` 未关闭、默认 `true`，所以 `v instanceof Map` 时在 `ti-str.ts` 内就先转成 `Util.mapToObj(v)`；随后 `use-playground-api.ts` 还做一次兜底判断 `if (val && val instanceof Map) val = Util.mapToObj(val)`（兜住未经路径 `toJsValue` 分支返回的 Map）。因此 Map 规则应限定为**对象 target 的 `val` 计算链**，不能概括成「字符串/函数 target 的 Map 载荷也会先转普通对象」。
5. 只要循环结束后进入过 `if (target)` 分支（包括 `scopedData` 被跳过的情况），消费方都会执行 `_cus_config_txt.value = JSON5.stringify(_cus_config_var.value, null, 2)` 刷新右侧文本。

上面的类型与对象形态可用公开 `TiComInfo` 类型核对（示例采用 `TiTableInfo` 中真实存在的 `row-change` 形态）：

```ts
import type { TiComInfo } from "@site0/tijs";

const model: NonNullable<TiComInfo["exampleModel"]> = {
  change: "value",
  "row-change": {
    scope: "data.${rowIndex}",
    key: "...",
    val: "=changed",
    mode: "assign",
  },
  select: [
    { key: "currentId", val: "=currentId" },
    { key: "checkedIds", val: "=checkedIds" },
  ],
};

void model;
```

这段配置的含义：当事件名 `change` 发出且 `getLiveEventHandlers` 为它绑了监听时，走默认字符串 target 写 `value`；`row-change` 要求 `payload` 里有 `rowIndex` 与 `changed`（分别用于定位 `scope` 和经 `val: "=changed"` 取值），并要求当前配置里已有 `data[rowIndex]` 这个可写入对象，否则 `scope` 取出空值会被跳过。`select` 演示一个事件同时往 `currentId` 与 `checkedIds` 两个路径写值（`mode` 未传均为 `assign`）。

### 整体数据流（按当前 `ti-demo` 实现）

```text
组件 emit(eventName, payload)
   │
   ├── 业务直接使用组件：@eventName 监听 / props.action 回调接管（依组件实现）
   │
   └── 经容器 events 适配（useEmitAdaptor 返回监听表并已由容器绑定）后：
         getLiveEventHandlers 是否给 eventName 绑了 __handle_sub_event？
           ├── 否（不在 _.keys(exampleModel) 内）：仅 _bus.emit 广播
           └── 是：_bus.emit 广播 → 查 exampleModel[eventName]
                   ├── 函数 target：返回新对象替换 _cus_config_var
                   ├── 字符串 target：Tmpl.exec key + _.set(delta,key,payload) → _.assign
                   └── 对象 target：explainObj 取 val（此处含 Map 转换）→ scope/assign/merge
```

## 关键细节

- **`orginName` 拼写不要改**：适配回调载荷字段是 `orginName`，解构写成 `originName` 会拿到 `undefined`。
- **原生 `Event` 判断依赖当前全局 `Event`**：跨 iframe 或不同 realm 的事件若 `payload instanceof Event` 为假，会按非原生分支处理。
- **`exampleModel` 默认项也会占用监听键**：`TiComImpl` 未传 `exampleModel` 时已补 `{ change: "value" }`，所以 `TiCom` 上的 `exampleModel` 恒为对象或函数；业务代码直接使用组件并不受它影响，它只服务外部配置器。
- **改名与回写都靠 `Tmpl.exec`，但上下文不同**：`useEmitAdaptor` 字符串改名上下文是 `{ eventName, payload }`（模板里写 `${payload.xxx}`）；Playground 的 `key` / `scope` 模板上下文直接是 `payload`（模板里写 `${xxx}`）。

## 主要代码入口

- `src/lib/_features/use-emit-adaptor.ts` —— `useEmitAdaptor` 与 `EmitAdaptorOptions`。
- `src/core/_top/ti-com.ts` —— `events` 收集、`exampleModel` 缺省 `{ change: "value" }`。
- `src/_type/core-types.ts` —— `EmitAdaptor`、`EmitAdaptorEvent`（`orginName`）、`EmitAdaptorProps`、`TiComExampleModelTarget`、`TiComInfo.exampleModel`。
- `src/core/util/util-explain.ts`、`src/core/util/explain/str-explainer.ts`、`src/core/text/ti-str.ts` —— 对象 target 的 `val` 取值、`jsValue` 选项与 `autoMap` 默认行为来源。
- 外部消费方 `ti-demo/src/components/playground/use-playground-api.ts` —— `__handle_sub_event` 与 `getLiveEventHandlers`。

## 延伸阅读

- **源码入口**：`src/lib/_features/use-emit-adaptor.ts`、`src/core/_top/ti-com.ts`、`src/_type/core-types.ts`
- **相关文档**：[组件模型](01-component-model.md)（`TiComInfo` 字段与 `events` 清单来源）、[_top 顶级工具](../20.core-utils/160-top.md)（`TiAppBus` 等总线工具）；各组件实际事件名与载荷见对应组件篇「控件参数 · 事件」小节（如 [TiButton](../30.components/action/ti-button.md)）
