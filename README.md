# TiJS —— 基于 Vue 3 的 Web UI 组件库与工具核心库

`@site0/tijs` 是 site-zero 体系下的一套前端基础库，由两层组成：

- **core 工具层**：以字符串、国际化、日期时间、字典、模板、匹配规则、网络、数值、存储、算法等通用工具命名空间为主，但当前并非完全脱离 Vue 的纯函数包——部分工具直接引入 Vue 的 `isRef/isProxy/toRaw` 或 `ref`，注册表模块还汇总 Vue 组件。
- **lib 组件层**：按输入、动作、编辑、搁架、小片、视图六类组织的 Vue 3 组件，配套 composable 特性层、标准表单字段/表格列、全局弹窗与提示。参考手册为 **72 个常规组件**各写一篇；`all-*.ts` 默认映射汇总成 **76 个注册表键**（72 篇组件对应项 + 3 个标记待删除的组件 + 1 个不单独成篇的 `BatchFormName` 内部子控件），`installTiComponents(app)` 会遍历这 76 项执行各自的 `install`。三者数量口径不要混用。

仓库地址：<https://github.com/site-zero/tijs> ｜ 许可证：BSD-3-Clause ｜ 作者：Peter Zhang

## 技术栈

- 框架：Vue `3.5`。库构建的 `rollupOptions.external` 为 `["vue"]`（不打进产物），同时 `package.json` 的 `dependencies` 固定声明 `"vue": "3.5.21"`，**没有** `peerDependencies`；业务工程应确保运行时共用同一个 Vue 实例。
- 语言与构建：TypeScript `5.9`、Vite `5.4`、Sass
- 测试：Vitest，用例分布在 `src/test/` 的 `core`、`input`、`action`、`features`、`tile`、`validate` 等领域目录（含纯工具测试与 happy-dom 组件/竞态测试）。`npm test` 是 watch 模式，非 watch 全量用 `./node_modules/.bin/vitest run`。
- 主要三方依赖：`lodash`、`crypto-js`（子路径导入）、`json5`、`sprintf-js`、`sortablejs`、`leaflet`（含 `leaflet.markercluster`）、`prosemirror` 系列（富文本编辑器底层）；`chance` 在 `devDependencies`（仅开发期 mock 参考，运行期示例用内置轻量替代模块），`html2canvas` 仅在截图函数内按需动态引用

## 在业务项目中使用

本页最小示例以**本仓库当前源码 `npm pack` 打包并真实安装后的本地 tarball** 为准验证，不是公共 npm registry 上的旧版本。实测时公共 registry 的 `@site0/tijs` `latest` 仍为 `1.1.0`（2026-12-29 只读查询），不包含本仓库 `1.11.1` 与 T-PKG 的包入口/Sass 修复；`ti-demo`、`bunya`、`wn-hub` 等内部工程当前通过 Yarn link 指向本地 `tijs` 检出并消费其已构建的 `dist/` 与 `types/`，采用 link 模式时须先在链接目标仓库执行 `npm run build` 并在改源码后重建。

完整的包来源选型、本地 tarball 打包与安装命令见 [快速上手 · 安装与包来源](./doc/reference/00.start-here/01-getting-started.md)。安装好本地 tarball 与消费工程的 `sass` 后，按下面文件接入即可在首屏看到 `TiLabel`。

### 样式与全局最小引导

`src/style.scss` 保留两行公开 Sass 入口，负责变量、mixin 与全局基础样式；组件 SFC 的预编译规则在 `@site0/tijs/style.css` 中，两者需要一起引入（只写两行 `@use` 不会输出组件 CSS 规则）：

```scss
@use "@site0/tijs/sass/_all.scss" as *;
@use "@site0/tijs/sass/app.scss";
```

`src/main.ts`（全局注册组件；最小 `TiLabel` 不需要 `init_ti_std_fields` / `init_ti_std_columns`）：

```ts
import { createApp } from "vue";
import {
  installTiComponents,
  installTiCoreI18n,
  updateInstalledComponentsLangs,
} from "@site0/tijs";
import type { I18nLang } from "@site0/tijs";
import App from "./App.vue";
import "./style.scss";
import "@site0/tijs/style.css";

const lang: I18nLang = "zh_cn";

installTiCoreI18n(lang);
const app = createApp(App);
installTiComponents(app);
updateInstalledComponentsLangs(lang);
app.mount("#app");
```

`src/App.vue`（`installTiComponents` 已注册全局标签 `TiLabel`）：

```xml
<template>
  <TiLabel value="待处理" />
</template>
```

顺序要点：

- `I18nLang` 是下划线键联合类型 `"en_us" | "en_uk" | "zh_cn" | "zh_hk"`，所以这里写 `"zh_cn"`；而 `installTiCoreI18n(lang)` 等参数类型为 `string` 的函数内部会调 `toLangKey`，传 `"zh-cn"` 也能归一化。
- 语言写入与 Vue 注册是两条独立动作：`updateInstalledComponentsLangs(lang)` 遍历全局注册表写消息表，不检查 Vue `app` 是否已安装组件。把 `installTiComponents` 放在 `app.mount` 前即可保证全局标签可解析；若自定义组件用 `tiPutComponents` 追加并希望自己的局部文案在同次语言合并中生效，应在该次语言合并前放入注册表。
- 只想用单个组件、不想批量注册全局组件时，可在 `App.vue` 的 `<script setup lang="ts">` 中 `import { TiLabel } from "@site0/tijs"` 本地引入，并从 `main.ts` 省略 `installTiComponents`；对照示例见 [快速上手](./doc/reference/00.start-here/01-getting-started.md)。
- 使用 `TiForm` / `TiGridFields` 的**字符串或元组标准字段引用**（如 `#INPUT`）前，需启动时调用一次 `init_ti_std_fields()`；`TiTable` 的标准列键引用同理需要 `init_ti_std_columns()`。完整配置对象字段/列不依赖这两个函数，重复调用会覆盖同键定义并打印重复告警。可编译运行的标准字段表单完整例见 [快速上手 · 标准字段表单闭环](./doc/reference/00.start-here/01-getting-started.md)。
- **可选的按模式按需加载（不修改老项目行为）**：默认从包根导入就是 `full` 全量模式。若希望首屏只加载部分分组、其余组件在 JSON `comType` 渲染时自动按分组下载，可改用 `@site0/tijs/runtime` 的 `await tiInitComponents(app, { mode: "site" })`（内置 `full`/`site`/`admin`，可用 `tiRegisterMode` 扩展），以及纯元数据物料入口 `@site0/tijs/meta`；完整示例与边界见 [快速上手](./doc/reference/00.start-here/01-getting-started.md)。

### 继续查阅

- 各组件 Props / 事件与内置示例：[组件手册](./doc/reference/30.components/README.md)
- 按任务找组件、hook 与避坑：[任务索引](./doc/reference/TASK-INDEX.md)
- 组件模型、`dft` 查询现状与 `ComRef` 形态：[组件模型](./doc/reference/10.concepts/01-component-model.md)
- 可交互演示：本地运行 [ti-demo](https://github.com/site-zero/ti-demo)，按 hash 路由 `/:comType?/:example?` 浏览内置示例。

## 开发本仓库

| 命令 | 脚本（见 `package.json`） | 说明 |
| --- | --- | --- |
| `yarn install` | — | 安装依赖（仓库锁文件为 `yarn.lock`） |
| `npm run build` / `yarn build` | `vue-tsc --noEmit && vite build && vite build --config vite.runtime.config.ts && vite build --config vite.meta.config.ts && vite build --config vite.umd.config.ts && node scripts/safe-fs.mjs remove types && vue-tsc -p tsconfig.build.json && node scripts/finalize-dist.mjs` | 类型检查、打包老根 ESM + `dist/runtime/` 按需入口 + `dist/meta/` 纯元数据入口 + UMD、生成自包含 `types/` 声明树、收尾兼容产物与 `dist/sass/` |
| `node scripts/sync-com-groups.mjs` | — | 按各组件 `*-meta.ts` 的 `group` 与 `all-*.ts` 键同步生成 `com-metas.ts`、分组聚合与 `COM_GROUP_MEMBERS`（`--check` 只校验） |
| `npm run test:package` | `node scripts/verify-package.mjs` | 先跑安全删除回归，再校验打包文件清单、exports 覆盖与声明/JS 引用闭包 |
| `npm run test:safe-fs` | `node scripts/test-safe-fs.mjs` | 在隔离临时沙箱验证安全删除不穿透链接/junction |
| `./node_modules/.bin/vitest run` | `vitest run` | 非 watch 跑全量单测；Vitest alias 把 `@site0/tijs` 指到 `dist/tijs.es.js`，跑前先 `npm run build` |
| `npm test` / `yarn test` | `vitest --silent=false` | watch 模式且不压制打印；自动化验收不要用这条裸命令 |
| `npm run preview` / `yarn preview` | `vite preview` | 本地预览构建产物 |

打包发布、公共导出基线比对与干净 tarball 端到端安装验证见 [构建与发布](./doc/reference/101.dev/04-build-and-release.md)；测试写法与定向命令见 [Vitest 测试约定](./doc/reference/101.dev/03-testing.md)。

## 工程目录导览

```text
tijs/
|-- src/                      # 全部源代码
|   |-- core/                 # 通用工具与注册表（部分模块耦合 Vue 响应式/DOM/组件注册）
|   |   |-- registry-store.ts # 纯注册表内核（ALL_TI_COMS / 安装 / 查询）
|   |   |-- ti-coms.ts        # 老入口注册表公开函数转发
|   |   |-- load-mode.ts      # COM_GROUPS / ComGroup / mode_map 加载模式与分组定义
|   |   `-- ti-exports.ts     # 命名空间聚合导出：Str / I18n / DateTime / Match / Dicts / Num 等
|   |-- runtime/              # ./runtime 按需加载运行时入口源码（tiInitComponents、groups/ 分组聚合）
|   |-- meta/                 # ./meta 纯元数据物料入口源码（零 .vue 引用）
|   |-- lib/                  # UI 组件层与特性 hooks、弹窗、Toast
|   |   |-- action/ edit/ input/ shelf/ tile/ view/   # 六类组件及各自 all-*.ts 映射
|   |   |-- _features/        # composable 复用钩子与标准字段/列初始化
|   |   `-- lib-com-types.ts  # 旧 COM_TYPES 字符串常量表（新组件不在此登记）
|   |-- _type/                # TypeScript 类型契约（TiComInfo / CommonProps / ComRef 等）
|   |-- i18n/                 # 核心语言包 zh-cn.ts / en-us.ts（zh_hk/en_uk 映射复用）
|   `-- test/                 # setup.ts 与 core/input/action/features/tile/validate 测试目录
|-- doc/                      # 文档体系（reference 参考手册 / skill / note）
|-- index.d.ts                # 本地源码开发用转发声明（export * from './src'）；包 types 字段指向 types/index.d.ts
|-- dist/                     # 构建生成（不入 git、含预编译 style.css 与产物 JS）
|-- types/                    # 构建生成的自包含 .d.ts 树（不入 git、作为发布 types 入口）
|-- vite.config.ts            # Vite 库构建与 Vitest 配置（lib entry: src/index.ts，external: vue）
|-- package.json              # version / scripts / main / module / types / exports
`-- LICENSE                   # BSD-3-Clause
```

## 文档与 AI 协作

- **文档入口**：[`doc/README.md`](./doc/README.md)；站点生成配置见 [`doc/www-gen-site.json5`](./doc/www-gen-site.json5)。
- **参考手册**：[`doc/reference/`](./doc/reference/README.md)，附任务导航 [`TASK-INDEX.md`](./doc/reference/TASK-INDEX.md)、全量索引 [`INDEX.md`](./doc/reference/INDEX.md) 与源码映射 [`SOURCEMAP.md`](./doc/reference/SOURCEMAP.md)。`status` 表示逐篇核对状态，`draft` 不等同于未建文件。
- **写作与开发规范**：[`doc/skill/write-tijs-doc.skill.md`](./doc/skill/write-tijs-doc.skill.md) 与 [`doc/skill/write-tijs-com.skill.md`](./doc/skill/write-tijs-com.skill.md)。
- **AI 入口**：[`AGENTS.md`](./AGENTS.md)。
- **工作笔记**：`doc/note/` 为通读源码的非正式记录，可能过时，不作为契约来源。

## 注意事项

- 文档与源码不一致时以源码实现为准，修订文档使其对齐。
- `TiFilter`、`TiComboFilter`、`TiFilterBar` 在 `src/lib/lib-com-types.ts` 中标注待删除，新代码不要使用；它们仍占注册表 76 键中的 3 键，但参考手册不为其写使用教程。
- `.gitignore` 忽略的目录与产物（`dist/`、`types/`、`node_modules/` 等）不要手工编辑。

## License

[BSD-3-Clause](./LICENSE)
