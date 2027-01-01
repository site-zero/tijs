---
title: 构建与发布
keywords: [构建, build, vite, vue-tsc, tsc, dist, 产物, external, 发布]
status: draft
---

# 构建与发布

发包与自检命令统一走 `package.json` 的 `scripts`（`yarn` 与 `npm run` 等价，仓库锁文件为 `yarn.lock`）：

- **`build`**：执行全量类型检查、四段 Vite 构建（老根 ESM、按需运行时 `runtime/`、纯元数据 `meta/`、兼容 UMD）、自包含声明树生成与 `dist/` 收尾。
- **`test`**：执行 `vitest --silent=false`（watch 模式）。发布前自动化验收请直接用非 watch 的 `./node_modules/.bin/vitest run --silent=false`（或 `node node_modules/vitest/vitest.mjs run`），避免挂住终端；Vitest 的 `@site0/tijs` alias 指向 `dist/tijs.es.js`，跑前先 `npm run build`（详见 [测试约定](03-testing.md)）。
- **`test:package`**：执行 `node scripts/verify-package.mjs`，先跑安全删除回归测试，再做 `npm pack --dry-run` 文件、导出、声明与 JS chunk 引用闭包断言。
- **`test:safe-fs`**：执行 `node scripts/test-safe-fs.mjs`，在独立临时沙箱验证删除函数不穿透符号链接/junction。
- **`docs:check`**：执行 `node scripts/check-docs.mjs` 校验文档 front-matter、`INDEX` / `SOURCEMAP` 一致性与死链。
- **`preview`**：执行 `vite preview`，本地预览构建结果。

`package.json` 中不含 `sync:com-groups` 脚本键，同步组件分组清单直接执行：

```bash
# 写入同步（修改组件 *-meta.ts 的 group 字段或新增组件后执行）
node scripts/sync-com-groups.mjs
# 只校验不写入（有漂移时退出码 1；runtime-load-modes 测试已内置此检查）
node scripts/sync-com-groups.mjs --check
```

## `npm run build` 的步骤

`build` 脚本原样为：

```bash
vue-tsc --noEmit && vite build && vite build --config vite.runtime.config.ts && vite build --config vite.meta.config.ts && vite build --config vite.umd.config.ts && node scripts/safe-fs.mjs remove types && vue-tsc -p tsconfig.build.json && node scripts/finalize-dist.mjs
```

用 `&&` 串联，任一步非零退出即中断，不带病出包。所有清理统一走 `scripts/safe-fs.mjs` 的 `removeDirSafe`：先 `lstatSync` 判断类型，遇到符号链接/junction 只删除链接自身、绝不进入目标目录，不使用会穿透链接的原生递归删除接口。各段 Vite 配置里都不写 `manualChunks`，由 Rollup 原生按入口与动态 `import()` 边界分包，避免手工合并触发跨 chunk 循环警告。

**1. `vue-tsc --noEmit`** —— 对 `.ts` 与 `.vue` 做全量类型检查（含模板类型与 `src/test/` 测试源码）。`tsconfig.json` 通过 `paths` 把本地 `@site0/tijs` 绑定到 `./src/index.ts`，因此全新 checkout 尚未生成 `types/` 时也能先做类型检查，不依赖上一次构建残留。

**2. `vite build`** —— 按根 `vite.config.ts` 打包**老包根兼容入口**（单入口 `src/index.ts`，`formats: ["es"]`，`outDir: "dist"`，`assetsDir: "./assert"`，`sourcemap: true`，`rollupOptions.external: ["vue"]`，`chunkSizeWarningLimit: 1500`）：

- 产出固定入口名 `dist/tijs.es.js`（ES 导出壳）、`dist/index-<hash>.js` 共享主块、`dist/style.css` 以及拆出的异步块（如 `TiLbsMap`、`TiEditRichProse` 相关 chunk）。
- `src/index.ts` 末尾在 `if (!import.meta.env.VITEST)` 下调用 `installDefaultTiComs()`：生产构建时 `import.meta.env.VITEST` 为假值，根入口导入即预填全部 76 个默认组件，保持老项目 `full` 默认行为；Vitest 运行源码图时跳过该调用，避免源码与 `dist` 双世界交叉覆盖（详见下文「注册表双世界与跨入口单例」）。

**3. `vite build --config vite.runtime.config.ts`** —— 构建**按需运行时入口**到 `dist/runtime/`（`emptyOutDir: true`）：

- `lib.entry` 为 15 个显式入口：`index: src/runtime/index.ts`（输出固定名 `index.es.js`）加 14 个分组文件 `groups/<group>: src/runtime/groups/<group>.ts`（输出固定名 `groups/<group>.js`）；共享依赖与共享组件模块自动提取为带内容 hash 的 `dist/runtime/chunks/[name]-[hash].js`。
- 不设 `manualChunks`：`Rollup` 原生保证每个分组模块只出现一次（归属唯一 group chunk），多个 group 共享的依赖/模块被提取到共享 chunk。因此共享 chunk 带 hash 文件名的变化只随其自身内容变化，核心入口升级不一定改变共享依赖 chunk 的 hash。
- `resolve.alias` 把源码中的精确 `'../../..'` 与 `'@site0/tijs'` 兜底指向 `src/runtime/self-shim.ts`，同时 `plugins` 中的 `selfImportRewritePlugin()`（`scripts/vite-self-import-plugin.mjs`）在编译前用 TypeScript 类型检查器把桶文件自引用重写到各符号的源定义叶子文件，避免跨 chunk 桶转发循环。
- `external: ["vue"]`（`vue` 永不内联），`cssCodeSplit: false`，`chunkSizeWarningLimit: 1500`。
- `src/runtime/index.ts` 只静态依赖 `registry-store` 纯注册表内核、`load-mode` 纯常量、`com-metas` 纯元数据与 `group-loaders.ts` 的 `() => import("./groups/<group>")` 映射，**绝不静态 import 任何 `.vue`**（构建后用 `runtime-load-modes.test.ts` 断言 `index.es.js` 静态闭包 sourcemap 0 个 `.vue` 源码文件）。

**4. `vite build --config vite.meta.config.ts`** —— 构建**纯元数据物料入口** `src/meta/index.ts` 到 `dist/meta/`（`emptyOutDir: true`，输出 `index.es.js`，`external: ["vue"]`，同样带 `selfImportRewritePlugin()`）：

- 只聚合 76 份 `*-meta.ts` 纯元数据（`icon`/`race`/`name`/`text`/`i18n`/`exampleProps`/`group` 等）与 `mode_map`、`COM_GROUPS` 常量，供未来交互式 JSON 装配编辑器的物料面板使用。
- 测试断言 `dist/meta/index.es.js` 的 sourcemap `sources` 中没有任何 `.vue` 文件。

**5. `vite build --config vite.umd.config.ts`** —— 构建单文件 **UMD 兼容包** `dist/tijs.umd.js`（入口 `src/index.ts`，`formats: ["umd"]`，全局名 `Ti`，`inlineDynamicImports: true`，`emptyOutDir: false` 保留前面 ESM 产物，`external: ["vue"]` 且 `output.globals.vue = "vue"`）。

**6. 清理 `types/` 并执行 `vue-tsc -p tsconfig.build.json`** —— 每次先通过 `node scripts/safe-fs.mjs remove types` 安全删旧 `types/`（若它意外是指向别处的链接，只解除链接不动目标）防止幽灵声明残留，再按 `tsconfig.build.json`（`rootDir: "src"`、`outDir: "./types"`、`emitDeclarationOnly: true`）生成自包含声明树：

- `types/` 目录深度与源码 `src/` 一致（包含 `types/index.d.ts`、`types/runtime/index.d.ts`、`types/meta/index.d.ts`、全部组件与工具 `.d.ts` 以及 `*.vue.d.ts`，SFC Props 类型真实保留）。声明文件数随源码增减变化，以 `npm run test:package` 实测输出的 `dtsCount` 为准。
- `exclude` 只排除顶层 `src/test/**` 测试目录；不能写成 `**/test/**`，否则会删掉公开声明图引用的 `src/lib/edit/rich/prose/plugin/test/`。

**7. `node scripts/finalize-dist.mjs`** —— 校验 Vite 产物存在且非空后：

- 把 `dist/tijs.umd.js` 原样复制为 `dist/tijs.umd.cjs`。包根是 `"type": "module"`，`.cjs` 后缀让 Node `require()` 按 CommonJS 加载；`dist/tijs.umd.js` 物理保留供旧文件深路径引用。
- 写入 `dist/tijs.js`（内容 `export * from "./tijs.es.js";`），作为历史 `module` 文件名兼容壳，与 `tijs.es.js` 共享同一 ESM 模块实例。
- 清空并重建 `dist/sass/`（调用 `removeDirSafe`）：把 `src/assets/style/` 的 11 个 `.scss` 完整镜像复制过去，再写组合入口 `dist/sass/style.scss`（组合 `_all.scss` 与 `app.scss`），共 12 个 SCSS 文件。

## package.json 的产物字段与 `sideEffects`

`package.json` 关键入口字段（键顺序即当前配置顺序；`version` 字段随版本递增变化，此处省略版本号键）：

```json
{
  "sideEffects": ["**/*.css", "**/*.scss", "./dist/*.js"],
  "main": "./dist/tijs.umd.cjs",
  "module": "./dist/tijs.es.js",
  "types": "./types/index.d.ts",
  "files": ["types", "dist", "assets"],
  "exports": {
    ".": {
      "types": "./types/index.d.ts",
      "__import": "./dist/tijs.es.js",
      "import": "./dist/tijs.es.js",
      "require": "./dist/tijs.umd.cjs",
      "default": "./dist/tijs.es.js"
    },
    "./runtime": {
      "types": "./types/runtime/index.d.ts",
      "__import": "./dist/runtime/index.es.js",
      "import": "./dist/runtime/index.es.js",
      "default": "./dist/runtime/index.es.js"
    },
    "./meta": {
      "types": "./types/meta/index.d.ts",
      "__import": "./dist/meta/index.es.js",
      "import": "./dist/meta/index.es.js",
      "default": "./dist/meta/index.es.js"
    },
    "./package.json": "./package.json",
    "./index.d.ts": "./types/index.d.ts",
    "./style.css": "./dist/style.css",
    "./style.scss": {
      "sass": "./dist/sass/style.scss",
      "style": "./dist/sass/style.scss",
      "default": "./dist/sass/style.scss"
    },
    "./scss": {
      "sass": "./dist/sass/_all.scss",
      "style": "./dist/sass/_all.scss",
      "default": "./dist/sass/_all.scss"
    },
    "./sass/_all.scss": {
      "sass": "./dist/sass/_all.scss",
      "style": "./dist/sass/_all.scss",
      "default": "./dist/sass/_all.scss"
    },
    "./sass/app.scss": {
      "sass": "./dist/sass/app.scss",
      "style": "./dist/sass/app.scss",
      "default": "./dist/sass/app.scss"
    },
    "./sass/*": {
      "sass": "./dist/sass/*",
      "style": "./dist/sass/*",
      "default": "./dist/sass/*"
    },
    "./src/assets/style/*": {
      "sass": "./dist/sass/*",
      "style": "./dist/sass/*",
      "default": "./dist/sass/*"
    },
    "./dist/tijs.es.js": {
      "types": "./types/index.d.ts",
      "import": "./dist/tijs.es.js",
      "default": "./dist/tijs.es.js"
    },
    "./dist/tijs.js": {
      "types": "./types/index.d.ts",
      "import": "./dist/tijs.es.js",
      "default": "./dist/tijs.es.js"
    },
    "./dist/*": "./dist/*",
    "./types/*.d.ts": "./types/*.d.ts",
    "./types/*": "./types/*.d.ts"
  }
}
```

要点与兼容约定：

- **`exports["."]` 保持原样**：`types` 排第一，`__import`/`import`/`default` 同指 `./dist/tijs.es.js`，`require` 指 `./dist/tijs.umd.cjs`；老代码与旧深路径导入解析完全不变。
- **新增 `./runtime` 与 `./meta`**：两者只提供 ESM（`types` 分别指向 `./types/runtime/index.d.ts` 与 `./types/meta/index.d.ts`），没有 UMD `require` 条件。`./runtime` 同时 re-export 了注册表查询/安装 API 与 `mode_map` 常量；`./meta` 导出 `COM_TYPE_METAS`、`tiGetComMeta` 与 `mode_map`/`COM_GROUPS` 等纯数据。
- **`sideEffects` 不是一刀切的 `false`**：白名单列入 `**/*.css`、`**/*.scss` 与 `./dist/*.js`（只匹配 `dist` 根目录下的老入口与共享 chunk，包括负责默认 76 键预填的代码，防止消费方打包器把包根预填当纯副作用摇掉）。`dist/runtime/` 与 `dist/meta/` 在子目录里，不匹配 `./dist/*.js`，对消费方保持无副作用声明，按需入口加载与纯元数据引用都能充分摇树；`runtime-load-modes.test.ts` 对 `sideEffects` 字段和 `dist/style.css` 关键类名（`.ti-label`、`.ti-button`）有自动断言。
- `./dist/*` 通配同样覆盖 `dist/runtime/`、`dist/meta/` 下的 JS 文件深路径（仅 `./dist/tijs.es.js` 与 `./dist/tijs.js` 额外带 `types` 条件；按需入口请走 `./runtime`、`./meta` 子路径以获得精确 `.d.ts` 声明）。
- 顶层 `types` 与 `exports["."].types` 指向 `./types/index.d.ts`；仓库根 `index.d.ts` 保持 `export * from './src'` 仅供本地源码开发。包内不发布 `src/` 原始源码；`files` 为 `["types", "dist", "assets"]`（`scripts/` 不发布；仓库当前无根 `assets/` 目录，`assets` 为历史保留项）。`exports` 完整原文以上方代码块为准，键顺序与 `package.json` 一致。

## Vue 依赖与第三方依赖打包边界

- **构建 external 不等于 npm peer**：各段 `vite.*.config.ts` 的 `rollupOptions.external` 只有 `["vue"]`，Vue 运行时不内联进 `dist` 产物；同时 `package.json` 在 `dependencies` 里固定声明 `vue: "3.5.21"`，且**没有** `peerDependencies`。业务工程应确保应用与库共用同一个 Vue 实例。
- 其他运行时依赖（`lodash`、`crypto-js`、`leaflet`、`prosemirror-*`、`sortablejs` 等）在 `dependencies` 安装，未列入 `rollupOptions.external`：老根入口构建把共享依赖打进 `dist` 根 chunk；按需 `runtime` 构建则让依赖跟随引用它的分组或共享 chunk 分布（如 Leaflet 只在 `map` 组闭包、ProseMirror 只在 `rich-edit` 组闭包，不进 `./runtime` 首屏核心闭包）。
- `chance` 已移到 `devDependencies`（仅开发期示例/mock 使用；运行期组件示例使用轻量替代模块 `src/lib/_mock/light-chance.ts`，默认产物不内联第三方 `chance`）；`html2canvas` 只在 `src/lib/tile/image/use-image.ts` 的截图函数内部按需动态引用，默认全量构建也被完全摇掉。`crypto-js` 在 `src/core/alg/alg-sign.ts` 收敛为 `crypto-js/md5` 等子路径导入。

## 注册表双世界与跨入口单例

`ALL_TI_COMS` 在 `src/core/registry-store.ts` 中按 `import.meta.env.PROD` 分支创建：

- **生产构建产物**（`vite build` 各段 `PROD === true`）：使用 `globalThis[Symbol.for("@site0/tijs/ALL_TI_COMS")]` 兜底的全局唯一 Map。因此即使消费方同时加载包根 ESM（若引用了根导出）与 `./runtime`（`dist/runtime/index.es.js` 是独立 Rollup 构建产物），`tiAllComponents()` 返回的仍是同一个 Map 引用，`runtime-load-modes.test.ts` 用 `toBe` 严格断言引用相等。
- **源码 / Vitest 源码图**（`import.meta.env.PROD === false`）：使用模块局部 `new Map()`，与 `dist` 包的 Map 相互独立——因为部分单测从 `src/` 直接导入 SFC 与 `Info`（期望注册表 `.com` 与源码 SFC 严格相等），另一部分测试从 `@site0/tijs`（`test.alias` 指向 `dist/tijs.es.js`）导入并验证包产物（期望 `.com` 与 `dist` 导出严格相等）。纯预填模块 `src/core/preload-default-coms.ts` 只导出 `installDefaultTiComs(onlyIfAbsent?)` 函数、不在自身模块顶层自动执行；`src/index.ts` 入口显式调用保证构建产物预填不被 `sideEffects` 摇掉。

## 发布前检查与发版流程

`types/` 与 `dist/` 都是构建生成物、不进 git；仓库刻意不加 `prepack`/`prepare` 钩子，保证 `npm pack --dry-run` 快速、无构建副作用。**因此每次 `npm pack` 或 `npm publish` 前都必须先跑 `npm run build`。**

在 `tijs/` 目录按顺序执行：

```bash
npm run build
node node_modules/vitest/vitest.mjs run --no-cache
npm run test:package
npm run docs:check
node scripts/sync-com-groups.mjs --check
npm pack --dry-run --json --ignore-scripts
```

需要验证公共导出基线不减少（例如提供基线 JSON）或做干净 tarball 安装消费验证时：

```bash
node scripts/verify-package.mjs --baseline-exports /abs/path/public-exports.json
node scripts/verify-package.mjs --e2e-dir /abs/path/tmp-tijs-pkg-e2e
```

- `--e2e-dir` 会把真实 `npm pack` tarball 装到全新消费目录（`npm install` 失败时自动回退为真实解压 tarball + 真实复制本机第三方依赖），依次跑 `vue-tsc --noEmit`、纯 TS `tsc --noEmit`、`vite build`、Sass `NodePackageImporter` `pkg:` 探针与 ESM/CJS/深路径解析运行时导出一致性检查（`verify-package` 同时检查 `dist/` 全部 JS chunk 的引用闭包，覆盖 `dist/runtime/` 与 `dist/meta/`）。
- 跨库验证可把本包打出的真实 tarball 交给相邻 `ti-walnut` 的跨库检查：`node scripts/check-pack.mjs --tijs-tarball /abs/path/site0-tijs-<version>.tgz`（在 `ti-walnut` 仓库目录执行），会在全新目录安装双 tarball 并做严格类型与挂载 smoke 验证。

发版流程：

1. 按仓库版本规则递增 `version` 末位小版本号（满 99 向前一位进位且不加前导零，如 `1.10.99 → 1.11.0`）。一个功能/修复批次只递增一次；源码里 `version` 常量由 `src/core/_top/ti-env.ts` 从 `package.json` 读入，bump 后必须重新 `npm run build` 刷新产物。
2. 跑完上面全部发布前检查，确认 `npm pack --dry-run` 里有 `dist/tijs.es.js`、`dist/tijs.umd.cjs`、`dist/runtime/index.es.js`、`dist/meta/index.es.js`、`types/index.d.ts`、`types/runtime/index.d.ts`、`dist/sass/` 12 个 SCSS，且没有 `src/`、`types/test/` 或 `.tgz`。
3. 确认无误后执行 `npm publish`（公开发布动作，必须在维护者明确授权下执行；本仓库自动化任务默认只本地构建与本地提交，不执行 `npm publish`）。

## 体积与加载基准脚本（不进发布包）

`scripts/bench-bundle.mjs` 对当前 `dist` 打真实 `npm pack` tarball，为 4 个消费用例各建独立目录解压并硬链接依赖（零软链），跑纯默认 Vite `vite build`（`chunkSizeWarningLimit: 3000`、不设 `manualChunks`）：

- `case-a`：只 `import { TiLabel, TiInput } from "@site0/tijs"` 的最小老根入口工程。
- `case-b`：从老根 `@site0/tijs` 取 `tiGetComponent` 对 10 个常用组件做 JSON `comType` 装配。
- `case-c-site`：从 `@site0/tijs/runtime` 取 `tiInitComponents(app, { mode: "site", lang: "zh-cn" })` 后挂载同一份 10 组件 JSON。
- `case-d-admin`：同上但 `mode: "admin"`。

脚本统计 HTML 静态同步闭包 `sync`、（对后两用例）`mount` 前必须下载的 JS 闭包 `beforeMount`（`sync` ∪ Wave 1 分组 chunk 及其静态 import 依赖闭包，对应 `await tiInitComponents` 阶段必须拉取的全部代码）、全部 JS 产物总量与第三方库字符串指纹命中，输出 JSON 报告：

```bash
node scripts/bench-bundle.mjs --label my-bench --out-dir /abs/path/bench-out
```

## 本地链接工程源码联调（tijsSourcePlugin）

当应用（如 `ti-demo`、`bunya`）通过 `yarn link` / `npm link` 把 `node_modules/@site0/tijs` 指向本地 `tijs` 仓库工程目录时，包目录里存在 `src/`，但 `package.json` 默认入口仍指向 `dist/`。此时无需在应用的 `vite.config.ts` 里手写大量 `alias` 配置，只需两行：

```ts
import { tijsSourcePlugin } from "@site0/tijs/vite-plugin.mjs";

export default defineConfig({
  plugins: [vue(), tijsSourcePlugin()],
});
```

插件行为（按包目录 `src/index.ts` 是否存在自动判定，无需环境变量）：

- **开发场景（`vite dev`）**：链接工程下自动把 `@site0/tijs` 及 `meta` / `runtime` / `kit` 子入口、`style.css` / `sass` 样式入口映射到 `src/`，改 `tijs` 源码即热更新；同时注入 `dedupe: ["vue"]`（保证共用同一 Vue 实例）、`server.fs.allow`（保留宿主 root 并放行 `tijs` 目录）与 `optimizeDeps.exclude`。
- **编译场景（`vite build`）**：链接工程下直接打包 `tijs/src` 最新源码，即使 `tijs/dist` 是旧产物也无需先重编 `tijs`。
- **普通 npm 用户**：npm 包 `files` 不包含 `src/`（仅 `dist`、`types`、`assets` 与本插件文件），插件自动 no-op，正常消费 `dist`。

如需手动强制指定，可传 `tijsSourcePlugin({ mode: "source" | "dist" | "auto" })` 或设环境变量 `TIJS_SOURCE=source|dist`（兼容 `1|0`）。插件源文件为根目录 `vite-plugin.mjs`（类型声明 `vite-plugin.d.mts`），随包发布；导出子路径沿用包根文件约定为 `@site0/tijs/vite-plugin.mjs`。

## 注意事项

- **不要手写 `dist/` 或 `types/` 里的生成文件**；改完源码或配置重跑 `npm run build`。
- **不要手改自动生成的聚合清单**：`src/core/com-metas.ts`、`src/runtime/groups/*.ts` 与 `src/core/load-mode.ts` 标记块内 `COM_GROUP_MEMBERS` 均由 `node scripts/sync-com-groups.mjs` 生成，改组件归属只改该组件 `*-meta.ts` 的 `group` 字段。
- 新增 npm 子路径导出时，先确认目标文件在 `files` 与 `exports` 内，并用 `npm run test:package` 验证目标与闭包都在包内。
- 部分历史声明引用了外部类型包（如 `leaflet` 类型、`geojson`、`orderedmap`）；真实业务工程普遍开启 `skipLibCheck: true`。不要为了改声明去改 `vue` 依赖关系。

## 延伸阅读

- **源码入口**：`package.json`（`scripts` / `sideEffects` / `main` / `module` / `types` / `exports` / `files`）、`vite.config.ts`、`vite.runtime.config.ts`、`vite.meta.config.ts`、`vite.umd.config.ts`、`tsconfig.json`、`tsconfig.build.json`、`index.d.ts`、`src/index.ts`、`src/runtime/index.ts`、`src/meta/index.ts`、`src/core/load-mode.ts`、`src/core/registry-store.ts`、`src/assets/style/`、`scripts/finalize-dist.mjs`、`scripts/verify-package.mjs`、`scripts/sync-com-groups.mjs`、`scripts/vite-self-import-plugin.mjs`、`scripts/safe-fs.mjs`
- **相关文档**：[测试约定](03-testing.md)（测试写法与运行约定）、[仓库源码布局](01-source-layout.md)、[组件模型](../10.concepts/01-component-model.md)（两波加载与注册表机制）、[快速上手](../00.start-here/01-getting-started.md)（按模式接入示例）
