---
title: Vitest 测试约定
keywords: [测试, vitest, test, core, setup.ts, 断言, yarn test]
status: draft
---

# Vitest 测试约定

TiJS 用 Vitest 跑单测。测试**早已不局限于 `src/core/` 或纯函数**：当前 `src/test/` 有六个领域目录，既有 core 工具测试，也有直接挂载 `.vue` 组件、测 composable/feature、字段/字典校验与竞态的测试。新测试按被测领域放进对应现有目录，不要另造 `src/test/lib/` 或把组件回归硬塞进 `core/`。

在跑测试前还要先记住两条命令事实（操作前必读）：

1. **`npm test` / `yarn test` 是 watch 模式**：对应 `package.json` 的 `"test": "vitest --silent=false"`，不会自动退出，自动化验收或一次性跑测请用下面列出的 `vitest run` 非 watch 命令。
2. **Vitest 的 `@site0/tijs` alias 指向 `dist/tijs.es.js`**（`vite.config.ts:40-42`，注释明确要求先构建）：凡是源码改动或被测文件内部经包根自引用 `@site0/tijs` 时，跑 Vitest 前先执行 `npm run build` 刷新 `dist`，否则可能读到旧产物或产生源码/dist 双实例不一致。全新 checkout 没有 `dist/` 时尤其如此。

## 目录与覆盖现状

```text
src/test/
├── setup.ts        # Vitest setupFiles：beforeAll 安装 en-us 核心 i18n
├── action/         # 动作/feature hook 用例（如 use-async-fire.test.ts）
├── core/           # core 工具、字典与组件注册表安装测试（数量最多）
├── features/       # 值/选项/字段链路与文档示例 legacy 测试
├── input/          # 输入组件挂载、事件与竞态回归（如 combo.input-race.test.ts）
├── tile/           # 小片类组件测试（如 ti-html-frame.test.ts）
└── validate/       # 字段校验规则与 validateDelta 测试
```

当前 worktree 实测 `find src/test -name '*.test.ts'` 共 **40 个测试文件**（`core/` 27、`input/` 4、`features/` 4、`validate/` 3、`action/` 1、`tile/` 1），全量非 watch 运行结果为 **40 文件 / 406 用例全通过**（新增测试后用命令现扫核对，不手抄数字）。可用下面只读命令核对文件数与分布：

```bash
find src/test -name '*.test.ts' | wc -l
find src/test -maxdepth 1 -mindepth 1 -type d -exec sh -c 'echo "$1: $(find "$1" -name "*.test.ts" | wc -l)"' sh {} \;
```

## 目录与命名规范

- 测试文件后缀 `.test.ts`，放在 `src/test/<领域>/` 下（例如 `src/test/input/`、`src/test/action/`、`src/test/validate/`、`src/test/features/`、`src/test/core/`、`src/test/tile/`）。
- core 工具测试常保留模块点分层级命名，如 `src/test/core/text.str.test.ts`；组件与专题回归用描述行为的 `<对象>.<主题>.test.ts`（如 `box3.input-race.test.ts`、`ti-com-install.test.ts`、`field-validate-doc-examples.test.ts`），两种命名在仓库中并存。
- **被测对象 import 两条路径都在真实使用，按目的选择**：
  - 相对源码路径（如 `../../core/` 桶文件、`../../lib/input/box3/TiInputBox3.vue`）直接测当前源码实现；
  - `from "@site0/tijs"` 走 Vite/Vitest alias 到已构建的 `dist/tijs.es.js`，适合锁定对外包入口导出形态与产物内聚行为。若混用两者，先确认你知道哪些断言在打源码、哪些在打 dist。

## `setup.ts` 做了什么

`src/test/setup.ts` 已登记在 `vite.config.ts` 的 `test.setupFiles` 里，无需在测试中手动引入。它的核心逻辑只有一件事：

- 在 `beforeAll` 中调用 `installTiCoreI18n("en-us")`，即所有测试启动前默认装入英文核心消息。

因此断言依赖翻译结果时默认按 `en-us` 写。全局消息表在 `globalThis.TI_I18N_SET` 上共享：若某个用例为了测试中文切换调用了 `installTiCoreI18n("zh-cn")` / `updateInstalledComponentsLangs("zh-cn")`，应在 `afterEach` 中切回 `"en-us"`（或保存/恢复相关 key），避免同进程后续测试读到被覆盖的中文 key。也不要在每个测试文件里无意义地重复执行全局 `beforeAll` 安装。

## 现有写法（不要强行规定成单一风格）

仓库里同时存在几种已落地的写法，改某个文件时跟它相邻风格一致即可，新测试按场景选最合适的：

- **纯工具函数**：`import { expect, test } from "vitest"` 平铺 `test(...)`，使用 Chai 链式断言 `.eq(...)`（如 `src/test/core/num.test.ts`）。
- **feature / 异步行为 / 组件逻辑**：`import { describe, expect, it } from "vitest"`（需要 spy/mock 时加 `vi`），用 `describe` 分组 + `it(...)`，`expect(...).toBe(...)`、`await expect(p).rejects.toThrow(...)` 等 Vitest 断言（参照 `src/test/action/use-async-fire.test.ts`、`src/test/validate/field-invalid-chars.test.ts`）。**不要写「现有用例一律平铺、不用 describe」——该说法已被现有测试否定。**
- **组件挂载 / 竞态测试**：文件首行加 `// @vitest-environment happy-dom`（仓库默认环境是 Node，不加这行没有 `document`）。参照 `src/test/input/box3.input-race.test.ts` 与 `src/test/core/ti-com-install.test.ts`：
  - 用 `createApp` + `h(Component, props)` 或本地 import 的 `.vue` SFC 挂载（比依赖 Vue 运行时模板编译器的字符串 `template` 更稳，因为 `vue` 包默认入口形态可能是 runtime-only）；
  - 需要的浏览器全局补齐（现有测试补了 `ResizeObserver` 空实现等），事件派发用 `new Event(..., { bubbles: true, cancelable: true })` 后 `dispatchEvent`，再 `await nextTick()` / 受控 Promise 刷新微任务；
  - 在 `afterEach` 里执行 `app?.unmount()`、`root?.remove()` 并清掉挂在 `globalThis` 上的临时 mock（如 `tinymce`、自定义 storage 等），不留悬挂定时器或未卸载 app。

下面是一段符合上述组件 smoke 规则的完整测试示例（本方案已在 happy-dom Vitest 中实际执行通过）：

```ts
// @vitest-environment happy-dom
import { createApp, h, nextTick } from "vue";
import { afterEach, describe, expect, it } from "vitest";
import { TiLabel } from "@site0/tijs";

describe("TiLabel smoke example", () => {
  let app: ReturnType<typeof createApp> | undefined;
  let root: HTMLDivElement | undefined;

  afterEach(() => {
    app?.unmount();
    root?.remove();
    app = undefined;
    root = undefined;
  });

  it("renders a literal value without std field init", async () => {
    root = document.createElement("div");
    document.body.appendChild(root);
    app = createApp({
      render: () => h(TiLabel, { value: "待处理" }),
    });
    app.mount(root);
    await nextTick();
    expect(root.textContent).toContain("待处理");
    expect(root.querySelector(".ti-label")).not.toBeNull();
  });
});
```

写 Promise 永不 resolve / 异步悬挂类回归时，用「有限但充足的超时 + 补派收尾事件」避免测试进程永久挂住或产生未处理 rejection；涉及冷模块动态重载（`vi.resetModules()`）的用例阈值要留足 CPU 并行争抢余量（现有 `core-t02-tistore-ssr.test.ts` 因全量冷加载超过过紧阈值而用过 15000ms，不要随意压回几百毫秒）。

## 怎么跑（非 watch 与 watch 分清）

下面都是**非 watch** 命令，执行完自动退出。在仓库根目录运行：

```bash
# 全量非 watch（也可写 npx --no-install vitest run --silent=false）
./node_modules/.bin/vitest run --reporter=dot
```

只跑某个文件、或按用例名过滤（同样是非 watch）：

```bash
./node_modules/.bin/vitest run src/test/core/num.test.ts
./node_modules/.bin/vitest run -t scrollIndex
```

交互开发想要 watch 时，才在终端手动运行 `npm test`（即 `vitest --silent=false`，不压制打印）或 `yarn test`，用完 Ctrl+C 结束。定向文件也可加在 `vitest run` 后面（如上面第二条），`vitest run` 子命令已经把模式固定为非 watch。

构建与发版时的完整检查链（`npm run build`、非 watch Vitest、`npm run test:package`、包 dry-run 与干净 tarball E2E）见 [构建与发布](04-build-and-release.md)。`npm run test:package` 与 `npm run test:safe-fs` 属于打包与安全删除校验脚本，不是 Vitest 用例；当前仓库也没有 `.github/workflows/` CI 工作流文件，不要给读者承诺某条 CI 先后规则。

## 延伸阅读

- **源码入口**：`src/test/setup.ts`、`src/test/core/num.test.ts`、`src/test/input/box3.input-race.test.ts`、`vite.config.ts`（`test` 配置段）、`package.json`（`scripts.test` / `test:package` / `test:safe-fs`）
- **相关文档**：[构建与发布](04-build-and-release.md)（发布前先 build 与非 watch 测试的包验证流程）、[仓库源码布局](01-source-layout.md)（`src/test/` 在源码分层中的位置）、[组件模型](../10.concepts/01-component-model.md)（注册表安装测试背景）
