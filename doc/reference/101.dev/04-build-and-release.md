---
title: 构建与发布
keywords: [构建, build, vite, vue-tsc, tsc, dist, 产物, external, 发布]
status: draft
---

# 构建与发布

发包与自检命令统一走 `package.json` 的 `scripts`（`yarn` 与 `npm run` 等价，仓库锁文件为 `yarn.lock`）：

- **`build`**：执行完整类型检查、Vite 库构建、自包含声明树生成与 `dist/` 收尾。
- **`test`**：执行 `vitest --silent=false`（watch 模式）。发布前自动化验收请直接用非 watch 的 `./node_modules/.bin/vitest run --silent=false`（或 `npx vitest run --silent=false`），避免挂住终端；Vitest 的 `@site0/tijs` alias 指向 `dist/tijs.es.js`，跑前先 `npm run build`（详见 [测试约定](03-testing.md)）。
- **`test:package`**：执行 `node scripts/verify-package.mjs`，先跑安全删除回归测试，再做 `npm pack --dry-run` 文件、导出、声明与 JS chunk 引用闭包断言。
- **`test:safe-fs`**：执行 `node scripts/test-safe-fs.mjs`，在独立临时沙箱验证删除函数不穿透符号链接/junction。
- **`preview`**：执行 `vite preview`，本地预览构建结果。

## `npm run build` 的步骤

`build` 脚本原样为：

```bash
vue-tsc --noEmit && vite build && node scripts/safe-fs.mjs remove types && vue-tsc -p tsconfig.build.json && node scripts/finalize-dist.mjs
```

用 `&&` 串联，任一步非零退出即中断，不带病出包。所有清理统一走 `scripts/safe-fs.mjs` 的 `removeDirSafe`：
先 `lstatSync` 判断类型，遇到符号链接/junction 只删除链接自身、绝不进入目标目录，不使用会穿透链接的原生递归删除接口。

**1. `vue-tsc --noEmit`** —— 对 `.ts` 与 `.vue` 做全量类型检查（含模板类型）。
`tsconfig.json` 通过 `paths` 把本地 `@site0/tijs` 绑定到 `./src/index.ts`，因此全新 checkout
尚未生成 `types/` 时也能先做类型检查，不依赖上一次构建残留。

**2. `vite build`** —— 按 `vite.config.ts` 的库模式打包（下面为 **`build` 配置结构示意片段（非完整 `vite.config.ts`）**，省略了 `plugins`/`resolve.alias`/`css`/`test` 等配置，不可单独复制成配置文件直接编译；完整文件见仓库根 `vite.config.ts`）：

```text
import path from "path";

export default {
  build: {
    // 单位是 KB
    chunkSizeWarningLimit: 800,
    outDir: "dist",
    assetsDir: "./assert",
    lib: {
      entry: path.resolve(__dirname, "src/index.ts"),
      name: "Ti",
      fileName: (format) => `tijs.${format}.js`,
    },
    sourcemap: true,
    rollupOptions: {
      external: ["vue"],
    },
  },
};
```

- 固定产出 `dist/tijs.es.js`（ESM）、`dist/tijs.umd.js`（UMD，UMD 全局名为 `Ti`）与 `dist/style.css`，并生成对应 sourcemap。
- 按需拆出业务 chunk（如 `dist/index-<hash>.js`、`dist/TiLbsMap-<hash>.js`、`dist/TiEditRichProse-<hash>.js`），hash 名随构建变化，不硬编码进配置。
- 完整 `vite.config.ts` 中的 `resolve.alias`（上面示意片段已省略）用精确正则把源码内的 `@site0/tijs` 与相对自引用 `'../../..'` 绑定到 `src/index.ts`，把 `@site0/tijs/sass` 绑定到 `src/assets/style`，避免把旧 `dist` 拉进新构建或产生模块双实例。
- `assetsDir: "./assert"` 为既有资源配置，保持原样。

**3. 清理 `types/` 并执行 `vue-tsc -p tsconfig.build.json`** —— 每次先通过 `node scripts/safe-fs.mjs remove types`
安全删旧 `types/`（若它意外是指向别处的链接，只解除链接不动目标）防止幽灵声明残留，
再按 `tsconfig.build.json`（`rootDir: "src"`、`outDir: "./types"`、`emitDeclarationOnly: true`）生成自包含声明树：

- 输出约 886 个 `.d.ts`，其中包含全部 94 个 `*.vue.d.ts`（SFC 的 Props 类型真实保留，不要求消费方写 `*.vue` shim）。
- `exclude` 只排除顶层 `src/test/**` 测试目录；不能写成 `**/test/**`，否则会删掉公开声明图引用的 `src/lib/edit/rich/prose/plugin/test/`。
- 声明树放在包根 `types/`，与源码 `src/` 深度一致，所有相对引用层级不变。

**4. `node scripts/finalize-dist.mjs`** —— 校验 Vite 产物存在且非空后：

- 把 `dist/tijs.umd.js` 原样复制为 `dist/tijs.umd.cjs`。包根是 `"type": "module"`，`.cjs` 后缀让 Node `require()` 按 CommonJS 加载；`dist/tijs.umd.js` 物理保留供旧文件深路径引用。
- 写入 `dist/tijs.js`（内容 `export * from "./tijs.es.js";`），作为历史 `module` 文件名兼容壳，与 `tijs.es.js` 共享同一 ESM 模块实例。
- 清空并重建 `dist/sass/`（同样调用 `removeDirSafe` 安全清理）：把 `src/assets/style/` 的 11 个 `.scss` 完整镜像复制过去，再写组合入口 `dist/sass/style.scss`（组合 `_all.scss` 与 `app.scss`），共 12 个 SCSS 文件。

## package.json 的产物字段

`package.json` 关键入口字段（键顺序即配置顺序）：

```json
{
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

要点与 legacy 兼容约定：

- `exports["."]` 的 `types` 排第一，TypeScript 优先命中声明；`__import` 与 `import` 同指 `./dist/tijs.es.js`，任何消费方式都拿到同一个 ESM 实例。`require` 指 `./dist/tijs.umd.cjs`。
- 顶层 `types` 与 `exports["."].types` 都直接指向包内自包含的 `./types/index.d.ts`（上面 `exports` 为完整原文，键顺序与 `package.json` 一致）。仓库根 `index.d.ts` 保持 `export * from './src'`，仅供本地源码开发（源码里 5 处相对 `../../..` 引用在 `types/` 未生成时也指向它）；对外的 `./index.d.ts` 子路径导出已映射到 `./types/index.d.ts`。包内不发布原始 `.ts` 源码，也不把运行子路径伪装映射到 `.d.ts`。
- `./types/*` 采用 `./types/*.d.ts` 后缀映射，因此深路径类型导入不带扩展名（如 `@site0/tijs/types/lib/tile/label/ti-label-types`）也能解析；公开夹具声明 `types/lib/edit/rich/prose/plugin/test/` 依赖 `.npmignore` 中 `/test/` 等根级锚定规则保留，不能去掉斜杠锚定。
- `./dist/*` 放行 `dist` 下产物深路径。`./dist/tijs.es.js` 与 `./dist/tijs.js` 额外带 `types` 条件指向 `./types/index.d.ts`，避免 `strict` TS 深路径导入报无类型声明。
- Sass 子路径统一给 `sass` / `style` / `default` 三个同目标条件且 `default` 最后，兼顾 Sass `pkg:` 导入器与 Vite/Webpack 裸路径解析：
  - `./sass/_all.scss`、`./sass/app.scss` → `./dist/sass/` 下同名文件（依赖子树 11 个文件全部在包内）。
  - `./style.scss` → `./dist/sass/style.scss`（修复了历史拼错的 `./srsc/style.scss`；`srsc` 目录从未存在，该路径此前从未可用）。
  - `./scss` → `./dist/sass/_all.scss`（恢复早期存在、后在样式系统重构中删掉的历史子路径）。
  - `./sass/*` 与 `./src/assets/style/*` → `./dist/sass/*`，覆盖颜色/尺度子文件与旧源码样式子路径。
- `style.css` 仍指向 `./dist/style.css`，原样不变。
- `files` 中的 `assets` 为历史保留项，仓库当前无根 `assets/` 目录，实际不会打入文件。`scripts/` 不在 `files` 内，打包校验脚本不会进 tarball。

## Vue 依赖与打包边界

- **构建 external 不等于 npm peer**：`vite.config.ts` 的 `rollupOptions.external` 只有 `["vue"]`，所以 Vue 运行时不内联进 `dist` 产物；同时 `package.json` 在 `dependencies` 里固定声明 `vue: "3.5.21"`，且**没有** `peerDependencies`。npm 安装时会按普通依赖装上该版本，业务工程自己引入 Vue 组件时仍应使用同一 Vue 3.5 实例，避免应用与库各挂一份 Vue。
- 其他运行时依赖（`lodash`、`leaflet`、`prosemirror-*` 等）同样按 `package.json` 的 `dependencies` 安装；它们**没有**被列入 `rollupOptions.external`（当前 external 只有 `["vue"]`），库构建会按 Vite/Rollup 默认规则把它们打进或拆分到 `dist/` 的 JS chunk 中（不是像 `vue` 那样 external）。`verify-package.mjs` 输出里的 `externalSpecifiers` 只从 **`.d.ts` 声明文件**的非相对引用收集（见该脚本 `:253-280`），是声明图外部说明符集合，不要误当成 JS chunk 的 external 清单。

## 发布前检查与发版流程

`types/` 与 `dist/` 都是构建生成物、不进 git；仓库刻意不加 `prepack`/`prepare` 钩子，保证 `npm pack --dry-run` 快速、无构建副作用。**因此每次 `npm pack` 或 `npm publish` 前都必须先跑 `npm run build`。**

在 `tijs/` 目录按顺序执行：

```bash
npm run build
npx vitest run --silent=false
npm run test:package
npm pack --dry-run --json --ignore-scripts
```

需要验证公共导出基线不减少（例如提供基线 JSON）或做干净 tarball 安装消费验证时：

```bash
node scripts/verify-package.mjs --baseline-exports /abs/path/public-exports.json
node scripts/verify-package.mjs --e2e-dir /abs/path/tmp-tijs-pkg-e2e
```

`--e2e-dir` 会把真实 `npm pack` tarball 装到该临时目录下的全新消费工程，依次跑 `vue-tsc --noEmit`、纯 TS `tsc --noEmit`（样本不引 `.vue`）、`vite build`（含新旧 Sass 入口）、Sass `NodePackageImporter` `pkg:` 编译探针，以及 ESM/CJS/深路径解析与运行时导出一致性检查。优先用本地已装 bin，临时目录放在仓库外。

发版流程：

1. 按仓库版本规则递增 `version` 末位小版本号（满 99 向前一位进位且不加前导零，如 `1.10.99 → 1.11.0`）。一个功能/修复批次只递增一次；源码里 `version` 常量由构建从 `package.json` 读入，bump 后必须重新 `npm run build` 刷新产物。
2. 跑完上面全部发布前检查，确认 `npm pack --dry-run` 里有 `dist/tijs.es.js`、`dist/tijs.umd.cjs`、`types/index.d.ts`、`dist/sass/` 12 个 SCSS，且没有 `src/`、`types/test/`、`index.d-*` chunk 或 `.tgz`。
3. 确认无误后执行 `npm publish`（公开发布动作，必须在维护者明确授权下执行；本次构建/打包修复验证不执行该命令）。

## 注意事项

- **不要手写 `dist/` 或 `types/` 里的生成文件**；改完源码或配置重跑 `npm run build`。
- 新增 npm 子路径导出时，先确认目标文件在 `files` 与 `exports` 内，并用 `npm run test:package` 验证目标与闭包都在包内。
- 部分历史声明引用了外部类型包（如 `leaflet` 类型、`geojson`、`orderedmap`）；真实业务工程普遍开启 `skipLibCheck: true`。不要为了改声明去改 `vue` 依赖关系。

## 延伸阅读

- **源码入口**：`package.json`（`scripts` / `main` / `module` / `types` / `exports` / `files`）、`vite.config.ts`、`tsconfig.json`、`tsconfig.build.json`、`index.d.ts`、`src/index.ts`、`src/assets/style/`、`scripts/finalize-dist.mjs`、`scripts/verify-package.mjs`、`scripts/safe-fs.mjs`
- **相关文档**：[测试约定](03-testing.md)（测试写法与运行约定）、[仓库源码布局](01-source-layout.md)、[样式体系](../10.concepts/05-style-system.md)（SCSS 入口与变量体系）
