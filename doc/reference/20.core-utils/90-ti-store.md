---
title: TiStore 本地存储
keywords: [TiStore, TiStorage, localStorage, sessionStorage, 本地存储, 会话存储, 缓存, getObject, getInt, getBoolean, JSON5]
status: done
---

# `TiStore` 本地存储

## 职责

`TiStore` 是 `src/core/storage/ti-storage.ts` 导出的本地 / 会话存储封装。它在 Web 原生
`Storage`（`localStorage` / `sessionStorage`）之上补了三件事：**按类型自动读写**（字符串、
数字、布尔、对象数组）、**对象读取走 JSON5 容错解析**、**空值写入即删除**。

需要区分两层：导出的 **类 `TiStorage`** 接受任意 `Storage` 实例构造；以及模块预建好的两个
**实例 `local` / `session`**：它们在模块求值（构造）时读取并保存当时的全局 `sessionStorage`/
`localStorage` 引用，之后替换全局 `Storage` 对象不影响已建实例。浏览器业务代码直接用即可。

## 导出清单

### 类 `TiStorage`（构造时传入一个 `Storage`）

**读取（键不存在时返回缺省值）**

- **`get<T>(key, dft, formater)`** —— 通用读取：取出原始串后交给 `formater` 转换；
  键不存在直接返回 `dft`。
- **`getString(key, dft="")`** —— 读字符串，原样返回。
- **`getObject(key, dft={})`** —— 读对象，用 `JSON5.parse` 容错解析。
- **`getStrArray(key, dft=[])`** —— 读字符串数组，同样走 `JSON5.parse`。
- **`getInt(key, dft=-1)`** —— 读整数（`parseInt`），缺省 `-1`。
- **`getNumber(key, dft=-1)`** —— 读浮点数（`parseFloat`），缺省 `-1`。
- **`getBoolean(key, dft=false)`** —— 读布尔；仅当原始串匹配 `true|yes|on|ok`
  （大小写敏感）时为 `true`。

**写入与删除**

- **`set(key, val)`** —— 写任意值；`val` 为 `null/undefined` 时转成 `remove`；否则用
  `Str.anyToStr` 转字符串后写入。
- **`setObject(key, obj?)`** —— 写对象（`JSON.stringify`）。
- **`mergeObject(key, obj?)`** —— 读取已有对象后用 `_.merge` 深合并再写回；`obj` 为空
  直接跳过。
- **`remove(key)`** —— 删除单个键。
- **`clear()`** —— 清空整个绑定的 `Storage` 域。

### 预建实例

- **`TiStore.local`** —— 绑 `globalThis.localStorage` 的实例，跨会话持久。
- **`TiStore.session`** —— 绑 `globalThis.sessionStorage` 的实例，随标签页会话结束。

```markdown
> **运行前先看（环境边界）**：模块加载时会读取并保存当时的 `globalThis.sessionStorage` 与 `globalThis.localStorage` 引用。
> - 全局属性不存在（如部分 Node/SSR 环境）：模块 import 本身不抛错，但预建 `TiStore.local` / `TiStore.session` 的读写方法会在访问底层 Storage 时抛 `TypeError`；可在模块成功 import 后自行 `new TiStorage(自定义Storage)`。
> - 宿主对全局属性定义了读取即抛 `SecurityError` 的 getter（如某些沙箱 iframe 策略）：模块在求值读取引用时就会抛错，import 失败。
> - 以下示例假定浏览器（或测试环境）已提供可用的 `localStorage` / `sessionStorage`。
```

## 典型用法

以下 `TiStore` 示例需在浏览器或已提供 `localStorage` / `sessionStorage` 的环境执行。

```ts
import { TiStore } from "@site0/tijs";

// 直接用预建实例，无需自己 new；写入统一走 set
TiStore.local.set("user.name", "xiaobai");
TiStore.local.getString("user.name")            // "xiaobai"
TiStore.local.getString("nope", "未设置")        // "未设置"

TiStore.local.set("age", 18);
TiStore.local.getInt("age")                      // 18

TiStore.local.set("dark", true);
TiStore.local.getBoolean("dark")                // true

// 对象读取走 JSON5，容忍尾逗号等宽松写法
TiStore.local.setObject("profile", { name: "qing", tags: ["a", "b"] });
TiStore.local.getObject("profile")               // { name: "qing", tags: [...] }

// 深合并已有对象
TiStore.local.mergeObject("profile", { city: "bj" });

// 空值写入等价于删除
TiStore.local.set("age", null);                 // 删除 "age"

// 会话级存储：关标签页即失效
TiStore.session.set("draft", "编辑中...");
```

> 类 `TiStorage` 的全部 12 个方法、`local/session` 预建实例与模块加载期无 `Storage` 的三种环境分支，已由 `src/test/core/core-t02-dom-promise.test.ts` 和 `src/test/core/core-t02-tistore-ssr.test.ts` 实测覆盖。

## 注意事项

- **`setObject` 的空值写入疑点**：源码中 `obj` 为 `null/undefined` 时先调用了 `remove(key)`，但**缺少 `return`**，随后仍执行 `JSON.stringify(obj)` 并调用 `setItem` 把结果写回：传 `undefined` 留下字符串 `"undefined"`，传 `null`（运行时值）留下字符串 `"null"`。即「写空对象」并不会真正删键，反而留下脏数据。另注意 TS 签名是 `setObject(key: string, obj?: Vars)`（`Vars = Record<string, any>`，`src/_type/core-types.ts:535`），`null` 字面量在 strict TS 下需类型断言才能传入。需要明确删键时请改用 `set(key, null)`（`set` 的 `if/else` 分支在 `remove` 后不会继续 `setItem`，`ti-storage.ts:43-52`）。
- **读与写的序列化不对称**：`set` 用 `Str.anyToStr`（对象走 `JSON.stringify`，数组则逗号拼接成 `"x,y"` 而非 JSON 数组串），但 `getObject/getStrArray` 用 `JSON5.parse`。因此字符串数组请用 `setObject` 写入（或直接写合法 JSON5 数组串）后再 `getStrArray`；用 `set` 直接写数组再 `getStrArray` 会解析报错。
- **`getBoolean` 只认四个词**：`true / yes / on / ok`，其余（含 `"1"`、`"True"`）一律
  判为 `false`。
- **缺省值口径**：`getInt/getNumber` 默认缺省是 `-1` 而非 `0`，用之前确认语义符合预期。
- **无 `Storage` 环境的模块加载与调用边界**（分三种情况）：① 全局属性不存在或值为 `undefined`（如部分 Node/SSR 环境）时，模块 import **不抛错**，但预建 `local/session` 实例在后续方法里访问底层 Storage（如 `getItem`）会抛 `TypeError`；② 宿主为全局属性定义了读取即抛 `SecurityError` 的 getter（如某些沙箱 iframe 策略）时，`ti-storage.ts:76-77` 在模块求值读取引用时就抛错，动态 `import()` 直接 reject，连该模块导出的 `TiStorage` 类也拿不到；③ 只有在模块能成功 import 的前提下，非浏览器环境才可显式 `new TiStorage(自定义Storage)` 读写。
- **`clear()` 是整域清空**：会清掉该 `Storage` 域下全部键，不只是本库写入的。

## 延伸阅读

- **源码入口**
  - `src/core/storage/ti-storage.ts` —— `TiStorage` 类与 `local/session` 预建实例。
- **相关文档**
  - [10-str](10-str.md) —— `set` 序列化底层的 `Str.anyToStr`。
