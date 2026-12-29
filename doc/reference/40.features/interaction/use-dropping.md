---
title: use-dropping 文件拖放
keywords: [hook, useDropping, use-dropping, drop, dragover, dragenter, 文件拖放, FileList, 上传区]
status: draft
---

# `use-dropping` 文件拖放

## 解决什么问题

`useDropping` 为文件上传区、拖拽导入区域提供 HTML5 Drag & Drop 监听绑定：在目标元素上拦截 `dragenter`/`dragover`/`drop` 默认行为，维护悬停状态回调，并从 `drop` 事件提取 `dataTransfer.files` 交给 `drop(files)` 回调（`src/lib/_features/use-dropping.ts`）。

> **关键限制（先读，`T04-F15` / `T04-F16`）**：
> - body 与 document 上的全局监听（`body` 的 `dragover`、`pointerup` 以及 `document` 的 `mouseleave`）**只在 `onEnter` 且同时满足「传了 `enter` 回调」且「`_drop_target` 非空」时才安装**（`use-dropping.ts:37-56` 的 `if (enter && _drop_target)` 守卫）。**没有提供 `enter` 回调时不会安装这组全局监听**（dragover 越界检测等也不生效）。
> - hook **没有返回销毁函数**：它返回的是「注册/绑定函数」，内部 `depose()` 不导出。目标元素自身上的 `dragenter`/`dragover`/`drop` 监听在组件卸载后随 DOM 一起丢弃，但如果组件卸载前 `_drop_target` 被重新赋成 `null`，内部 `depose()` 会因 `_drop_target` 判空跳过而漏摘全局监听（见注意事项）。

## 适用组件

- **包内使用位置**：
  - 上传逻辑 `src/lib/tile/upload/_support/use-uploader.ts`（上传 tile 拖放文件链路，`use-uploader` 被上传组件复用）；
  - `src/lib/tile/image/TiImage.vue`（图片 tile 内部拖放支持）。
- **公开 Props 边界**：`DropFileOptions` 是传给 `useDropping` 的参数对象，**不是 `TiUploadTile`/`TiImage` 上叫 `drop`/`enter` 的公开 props**。组件使用者按组件自身公开 props（如上传 accept、拖拽开关等）配置；直接写 `enter`/`leave`/`drop` 到组件 props 对象里不会被 `useDropping` 读取。
- 业务自建拖放区可直接在 setup 中调 `useDropping`，并在 `onMounted` 调用返回的绑定函数。

## 输入 Props

`useDropping(options: DropFileOptions)`（文件头部类型定义 `DropFileOptions`）：

- `target: () => HTMLElement | null`（必传）：返回拖放目标元素。`useDropping` 创建时先取一次 `let _drop_target = options.target()`；每次调用返回的绑定函数时**也会重新执行 `options.target()` 刷新 `_drop_target`**（`target()` 只在创建与每次 `register()` 时重取，**不是每次 drop 后自动重取**）。
- `enter?: (el: HTMLElement, src: HTMLElement) => void`：进入目标时触发，参数为 `(_drop_target, e.target)`；**同时充当是否安装全局监听的前提条件**。
- `over?: (el: HTMLElement, src: HTMLElement) => void`：全局 `dragover` 时若 `_drop_target.contains(e.target)` 为真则触发。
- `leave?: (el: HTMLElement, src: HTMLElement) => void`：离开触发条件包括：全局 `dragover` 时指针目标已不在 `_drop_target` 内、文档 `mouseleave`、以及 `drop` 或 `pointerup` 收尾。**源码并未直接给目标元素绑定 `dragleave` 事件监听**。
- `drop?: (files?: FileList) => void`：放置文件回调，`files` 取自 `e.dataTransfer?.files`（可能为 `undefined` 或空列表）。

## 返回值 API

- 返回值是一个无参函数（记作 `registerDrop`）：
  - 调用时重新执行 `_drop_target = options.target()`；
  - 若 `_drop_target` 非空，对 `['dragenter', 'dragover', 'drop']` 移除并重新添加 `preventDefaults` 监听（阻止浏览器默认打开文件/导航行为），再绑定 `dragenter → onEnter` 与 `drop → onDrop`（`removeEventListener` 先于 `addEventListener`，重复调用绑定函数不会在目标上叠加 `onEnter`/`onDrop`）。
  - 返回值不是 `stop`/`dispose` 清理函数。
- 回调时序细节（源码实测事实）：
  - `onDrop` 顺序：`preventDefaults(e)` → **先 `depose()` 摘全局监听** → 若 `drop && _drop_target` 调 `drop(files)` → **最后再调一次 `leave`**（`leave` 在 `drop` 之后执行，用于收起高亮态）。
  - `onPointerUp` 顺序：`preventDefaults` → `depose()` → `leave(...)`（同样是先摘监听再 `leave`）。
  - `onMouseLeaveDocument` 顺序则相反：先调 `leave(...)`，再 `depose()`。

## 配合使用

下面示例演示完整的「`enter` 开启高亮 → 全局 dragover 维持/离开高亮 → `drop` 拿到文件并在内部先 `depose`、后补一次 `leave`」状态流；`drop` 回调收到长度为 1 的 `FileList`，随后 `dragOver` 因补调 `leave` 回到 `false`：

```ts
import { ref } from 'vue';
import { useDropping } from '@site0/tijs';

// 组件 setup 中配置；onMounted(() => registerDrop()) 完成目标绑定
export function demoDropping(dropZone: HTMLElement, onFiles: (files: FileList | undefined) => void) {
  const dragOver = ref(false);
  const registerDrop = useDropping({
    target: () => dropZone,
    enter: () => { dragOver.value = true; }, // 提供 enter 才会在 dragenter 时安装 body/document 监听
    over: () => { dragOver.value = true; },
    leave: () => { dragOver.value = false; },
    drop: (files) => {
      onFiles(files);
      // 注意：内部在调用 drop 回调前已清理 body 监听，随后还会再调一次 leave
    },
  });

  return { registerDrop, dragOver };
}
```

组件中的标准用法：setup 中 `const registerDrop = useDropping({ target: () => elRef.value, enter: ..., over: ..., leave: ..., drop: ... })`，在 `onMounted(() => registerDrop())` 完成绑定。若目标元素是异步渲染出来的（v-if 切换后才出现），需在元素出现后再调用 `registerDrop()` 以刷新 `_drop_target`。

## 注意事项

- **漏传 `enter` 的行为差异**：若只传 `drop` 不传 `enter`，目标上的 `dragenter`/`drop` 监听仍绑定（`preventDefaults` 也在），文件仍能 drop 进来；但 body 的 `dragover`/`pointerup` 与 document 的 `mouseleave` 全局监听不会安装，`over`/`leave` 在全局越界场景下不会按预期触发，且 `enter` 回调本身不会被调用。需要完整拖放悬停反馈请务必提供 `enter`。
- **`depose()` 跳过清理的泄漏边界**：内部 `depose()` 开头有 `if (_drop_target && _drop_target.ownerDocument)` 守卫。若全局监听已装上（`_body_watched = true`），之后外部再次调用 `registerDrop()` 而此时 `options.target()` 返回了 `null`（例如目标已被 `v-if` 卸载），`_drop_target` 会被刷成 `null`，此后再发生 drop/pointerup 时 `depose()` 会跳过 `removeEventListener`，把旧 `body`/`document` 上的全局监听留在原地。目标卸载前请确保最后一次全局监听已由正常 `drop`/`pointerup`/`mouseleave` 清掉，或保证 `target()` 仍能返回原元素供清理。
- **事件参数 `src` 可能是子节点**：`enter`/`over`/`leave` 的第 2 参 `src` 来自 `e.target as HTMLElement`，若指针悬在拖放区内部的子图标/文字上，`src` 是那个子节点而不是根目标；第 1 参 `el` 才是 `_drop_target` 根元素。
- **多次调用绑定函数的幂等范围**：重复调 `registerDrop()` 对同一目标安全（先 remove 再 add），但若旧目标 A 换到新目标 B，A 上旧的 `onEnter`/`onDrop` 不会被解绑（内部只对当前 `_drop_target` 解绑再绑）。切换目标容器时请谨慎处理生命周期。
- 与 `useDrag`/`useDragging` 不同，`useDropping` 处理的是操作系统/外部文件的 HTML5 `DragEvent`（带 `dataTransfer.files`），不处理页面内 Pointer 位移拖拽。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-dropping.ts`
  - `src/lib/tile/upload/_support/use-uploader.ts`
  - `src/lib/tile/image/TiImage.vue`
- **相关文档**
  - [TiImage 图像](../../30.components/tile/ti-image.md)
  - [TiUploadTile 上传贴片](../../30.components/tile/ti-upload-tile.md)
