---
title: use-app-model-binding 应用模型绑定
keywords: [hook, makeAppModelDataProps, makeAppModelEventListeners, getAppModelListenEvents, use-app-model-binding, AppModelBinding, 模型绑定, v-on, 动态事件]
status: draft
---

# `use-app-model-binding` 应用模型绑定

## 解决什么问题

`makeAppModelDataProps`、`makeAppModelEventListeners` 与 `getAppModelListenEvents` 把弹窗（`TiAppModal`）的「模型双向绑定描述」编译成两组配置：一组是传给内部业务组件的 props 映射，一组是把内部组件事件写回结果对象的监听器表（`src/lib/_features/use-app-model-binding.ts:18-190`）。由此弹窗内部块组件只需正常发事件、带数据 props，弹窗统一维护 `_result` 与 `ModalApi`。

> **关键限制（先读，`T04-F01` 3.2 降为 P2 的事实核心）**：`makeAppModelEventListeners` 为字符串/数组/映射规则生成的 handler 签名是 `async (_api, payload) => ...`（**两个参数**，`AppModelActionHandler`，见 `core-types.ts:1301-1304` 与源码 `:18-190`）。在真实 `TiAppModal` 链路里由 `onBlockEvent` 调用 `handler(ModalApi.value, data)` 注入 `api`（`src/lib/_modal/TiAppModal.vue:167-173`），没有问题；**但如果你把这个返回表直接 `<子组件 v-on="listeners">`（或解构 `onSelect` 直接绑定），Vue 只会传 1 个事件载荷参数**——载荷会落进 `_api`，真正的 `payload` 变成 `undefined`，导致结果写入失败或 `setResult(undefined)`。直接用 `v-on` 时必须写包装函数 `(ev) => handler(api, ev)`。

## 适用组件

- **唯一直接内部消费组件**：`src/lib/_modal/TiAppModal.vue`。其内部绑定链路为：
  - 默认 `model` 为 `{ event: 'change', data: 'value' }`（`TiAppModal.vue:48-51`）；
  - `BodyComConf` 在 `:62-73` 把 `makeAppModelDataProps(model.data, () => _result.value)` 浅合并进内部组件 `comConf`（`:66-71`）；
  - `Listeners` computed（`:135-165`）调 `makeAppModelEventListeners` 并 `_.assign(modListeners, props.handleBlocks)`（`:159-161`，**同名时 `handleBlocks` 会覆盖模型监听器**，且其键也会加入转发）；
  - `BlockEmitAdaptors`（`:176-188`）把 `getAppModelListenEvents(model.event)` 的所有事件名与 `handleBlocks` 键映射给 `<TiBlock :events="BlockEmitAdaptors" @happen="onBlockEvent">`（`:366-370`）；`TiBlock` 触发 `happen` 时载荷是 `BlockEvent`（`{ eventName, data, ... }` 形态，见 `src/lib/shelf/block/TiBlock.vue:29-38` 与 `ti-block-types.ts:10-12`），`onBlockEvent` 解构出 `{ eventName, data }` 后调用 `handler(ModalApi.value, data)`（`:167-173`）。
- **公开 Props 边界**：这三个函数本身是纯函数/工具导出，**不是组件 `XxxProps` 上的 props 名**。弹窗使用者通过 `TiAppModal` 的 `model`、`handleBlocks`、`convertor`、`asyncConvertor` 等公开配置间接使用它们；若在自己的自定义弹窗/表单容器里直接复用这三个函数，则按纯函数契约调用。

## 输入 Props

1. `makeAppModelDataProps(bindingData: AppModelBindingData, getResult: () => any)`（`src/lib/_features/use-app-model-binding.ts:18-52`）：
   - `bindingData` 为 falsy（如 `undefined`/`null`）→ 返回 `{}`；
   - 字符串如 `'value'` → `{ [bindingData]: _.cloneDeep(getResult()) }`（注意字符串分支做了 `cloneDeep`）；
   - 数组如 `['label', 'checkedIds']` → 逐键 `{ [key]: _.get(result, key) }`（`_.get` 取值，不做深拷贝）；
   - 映射对象如 `{ label: 'title' }` → 把结果里的 `fromKey` 映射为组件 prop `toKey`（`_.get(result, fromKey)`）。
2. `makeAppModelEventListeners(options)`（`src/lib/_features/use-app-model-binding.ts:54-60,70-163`）：
   - `options.COM_TYPE: string`：组件类型标识（日志追踪用）；
   - `options.bindingEvent?: AppModelBindingEvent`：
     - 字符串无点 `'change'` → 监听 `change`，`convertResult` 后整个结果传给 `setResult`；
     - 字符串带点 `'select.checkedIds'`（首个 `.` 下标 `pos > 0`）→ 事件名为点前的 `select`，路径为点后的 `checkedIds`；**先对整个 payload 执行 `convertResult`**，再 `_.get(re, path)` 取子值传给 `setResult`；
     - 映射对象：`{ evt: (api, payload) => ... }` 自定义函数原样作为 handler；`{ evt: ['a', 'b'] }` 对转换后数据 `_.pick` 出指定键调 `assignResult`；`{ evt: { a: 'x' } }` 按键映射（源支持 `_.get` 路径、目标用 `_.set` 支持嵌套路径）构造 `meta` 调 `assignResult`；
     - falsy（未传）→ 返回 `{}`。
   - `options.convertResult?: (result: any) => Promise<any>`：可选异步转换器；在 `TiAppModal` 内部由 `props.convertor` 与 `await props.asyncConvertor` 组合（`TiAppModal.vue:140-149`，先同步后异步）。
   - `options.setResult: (result: any) => Promise<void>`：整体写回（`TiAppModal` 中为 `_result.value = result`，`:150-152`）。
   - `options.assignResult: (meta: any) => Promise<void>`：部分合并写回（`TiAppModal` 中为 `_.assign(_result.value, meta)`，`:153-155`）。
3. `getAppModelListenEvents(bindingEvent?)`（`:171-190`）：falsy → `[]`；字符串取首个 `.` 之前（或无点原串）返回单元素数组；对象返回 `_.keys(bindingEvent)`。

## 返回值 API

- `makeAppModelDataProps` 返回普通 props 对象 `Record<string, any>`。
- `makeAppModelEventListeners` 返回 `Record<string, AppModelActionHandler>`；键为事件名（如 `'select'`、`'change'`），值为 `async (_api, payload) => ...`（或你提供的自定义函数）。`TiAppModal` 的 `ModalApi`（`TiAppModal.vue:75-92`）包含 `result`（响应式 ref）、`getComConf`/`assignComConf`/`mergeComConf`、`onClose(callback)`、`close()`，供自定义函数 handler 的第 1 参使用。
- `getAppModelListenEvents` 返回去重后按规则提取的事件名字符串数组（字符串分支只含一个事件名）。

## 配合使用

下面示例按真实 modal 链路的参数形态显式传入 `api` 调用 `listeners['select'](api, { checkedIds: ['x', 'y'] })`，演示 `'select.checkedIds'` 把事件载荷的 `checkedIds` 路径写入 `state.checkedIds`，返回 `{ labelProp: '初始', checkedAfter: ['x', 'y'], eventNames: ['select'] }`：

```ts
import { ref } from 'vue';
import {
  makeAppModelDataProps,
  makeAppModelEventListeners,
  getAppModelListenEvents,
  type AppModelApi,
} from '@site0/tijs';

// api 为 ModalApi.value；Listeners 的处理函数必须显式注入 api，不能直接把单个事件载荷传给第 1 参
export async function demoAppModelBinding(api: AppModelApi) {
  const state = ref<{ checkedIds: string[]; label: string }>({ checkedIds: [], label: '初始' });

  const dataProps = makeAppModelDataProps(['label'], () => state.value);
  const listeners = makeAppModelEventListeners({
    COM_TYPE: 'DemoModal',
    bindingEvent: 'select.checkedIds',
    setResult: async (v) => { state.value.checkedIds = v as string[]; },
    assignResult: async (meta) => { Object.assign(state.value, meta); },
  });

  // 真实 modal 链路：TiBlock @happen -> handler(ModalApi.value, data)；直接 v-on 需写包装函数：
  await listeners['select']?.(api, { checkedIds: ['x', 'y'] });

  return {
    labelProp: dataProps['label'],
    checkedAfter: state.value.checkedIds,
    eventNames: getAppModelListenEvents('select.checkedIds'),
  };
}
```

若脱离 `TiAppModal` 把监听器绑到普通 Vue 组件上，请写包装绑定（文字说明）：模板中不写 `v-on="listeners"`，而写 `:onSelect`（或 `v-on="{ select: ev => listeners.select?.(myApi, ev) }"`）显式把 `myApi` 补到第 1 参。

## 注意事项

- `convertResult` 在路径提取之前执行：配 `'select.checkedIds'` 时，`convertResult` 收到的是整个 `payload`，必须返回含 `checkedIds` 的对象（或能 `_.get` 出该路径的对象），不要只返回内层数组。
- `string` 分支 `makeAppModelDataProps` 返回的是 `_.cloneDeep` 后的副本；数组/映射分支是 `_.get` 引用。若结果含大对象或函数引用，注意两者差异。
- 自定义 `handleBlocks` 在 `TiAppModal.vue` 后合并进 `modListeners`，键名与 `model.event` 相同时会覆盖自动生成的写回 handler；同时这些 handler 也会经 `onBlockEvent` 以 `(api, data)` 调用，因此写 `handleBlocks` 函数时应按 `(api, payload)` 两个参数声明。
- `TiBlock` 只负责把子块事件通过适配转发成 `happen`；未列入 `BlockEmitAdaptors` 的事件名不会出现在 `@happen` 里（见 `use-emit-adaptor.md` 与 `TiAppModal.vue`）。
- 所有内置异步 handler 都不吞异常：`convertResult`/`setResult`/`assignResult` 抛错会使返回的 Promise reject，由调用链处理。

## `AppModalProps` 移动、缩放、keepName 记忆与图标菜单

`TiAppModal`（`openAppModal`、`Alert`/`Confirm`/`Prompt` 及所有走 `openAppModal` 的内部弹窗均包含）默认支持位置移动与尺寸缩放：

- **`movable?: boolean`（默认 `true`）**：拖顶部标题栏非交互区域移动（排除左上角图标、标题栏 ActionBar 按钮及表单控件）。基于原生 Pointer Events 实现，不使用 `useDragging`；用户真正移动后弹窗从遮罩 flex 定位切换为视口 `fixed` 像素定位，并保持水平至少露出 80px、标题栏不飞出视口。
- **`resizable?: boolean`（默认 `true`）**：弹窗边缘/四角共 8 个方向句柄缩放（在 `TiAppModal` 内部实现，不修改 `TiBlock` API），尊重 `minWidth`/`minHeight`/`maxWidth`/`maxHeight` 约束，西/北边缘缩放时对侧边缘保持锚定。
- **贴边行为（初始 `position` 与 move/resize 后均生效）**：贴住视口某条边（容差 2px）时，与这条边相邻的角不显示圆角（圆角为 `0`），未贴边的角保持圆角；贴边一侧的边框句柄及相邻角句柄自动隐藏禁用（例如贴左边时禁用 `w`/`nw`/`sw`）。拖离该边后圆角与句柄自动恢复；带 `keepName` 时恢复的矩形同样按贴边状态计算。`position="left"` / `"right"`（无论 `showMask` 与否）在指定 `height` 时默认垂直居中。
- **吸边预览与自动吸附（Windows 窗口停靠式）**：拖动移动或拖句柄缩放时，当弹窗对应边缘距视口边缘不超过 `SNAP_THRESHOLD_PX`（10px，`modal-geometry.ts`）时，在弹窗下层显示一个带高亮边框与半透明底色的亮块（`.modal-snap-preview`）指示吸附后的目标位置，弹窗本身继续跟随鼠标；松开鼠标后弹窗自动吸附到该位置（移动时同时靠近两条相邻边则吸附到角部），并写入 `keepName` 记忆。缩放时只吸附当前句柄方向涉及的边并保持对侧锚点不动。
- **`keepName?: string`**：指定后按 `useKeep` 持久化 `{ left, top, width, height }`（拖动/缩放结束时写入一次；`local:` / `session:` 前缀透传给 `useKeep`，存储键统一带 `Ti-AppModal-` 前缀）。下次打开命中记录时覆盖 `width/height/left/top` 并做当前视口内夹取。
- **左上角图标菜单**：当弹窗有图标（`icon`）时，鼠标悬停（或点击）标题栏 `.as-icon` 弹出 hover 菜单，仅一项「重置位置和大小」（i18n 键 `reset-position-and-size`）。无论是否传 `keepName` 都提供；点击后恢复 props 声明的初始宽高与原 `position` 布局、清除 `keepName` 存储记录，后续再次拖动/缩放时才重新记忆。
- 纯几何计算见 `src/lib/_modal/modal-geometry.ts`（`moveModalBox` / `resizeModalBox` / `fitModalBoxToViewport`），持久化封装见 `src/lib/_modal/modal-keep.ts`。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-app-model-binding.ts`
  - `src/lib/_modal/TiAppModal.vue`
- **相关文档**
  - [事件绑定](../../10.concepts/03-event-binding.md)
  - [use-app-bus 应用级消息总线](use-app-bus.md)
