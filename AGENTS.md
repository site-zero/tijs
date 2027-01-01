# AGENTS.md — TiJS

控件库 + 工具核心（`Ti*` 组件、注册表、两段式 GUI、schema 渲染）。人类读者先看 `README.md`。

> 维护：本文件由智能体自己维护；改之前先读 [如何编写AGENTS.md](../dev-tools/doc/write-AGENTS.md)。

## 先读

1. **不知道关键词 / Prop 名、只知道想做什么**：`doc/reference/TASK-INDEX.md` — 按任务找入口（级联、联动、校验、布局……）；
2. `doc/README.md` — 文档站首页；
3. `doc/reference/INDEX.md` — 全量篇目索引（已知组件 / API / 关键词时直达）；
4. `doc/reference/10.concepts/README.md` — 六篇共同地基（组件模型 / 注册表 / schema / 数据 / 事件 / 主题）；
5. `doc/reference/SOURCEMAP.md` — 源码 ↔ 文档反查；
6. 动手前：`doc/reference/101.dev/` 对应篇。

**写组件前必读** `doc/skill/write-tijs-com.skill.md`；**写文档前必读** `doc/skill/write-tijs-doc.skill.md`。

## 组件与注册表

- 组件按六类划分，通过 `TiComInfo` 注册（`icon/race/name/text/i18n/group/com/install`）；纯元数据在 `*-meta.ts`（含 `group`，禁 import `.vue`/桶），`XxxInfo` 在 `*-index.ts` 组装；
- 范本：最简 `src/lib/action/button/`、完整 `src/lib/input/text/`、复杂 `src/lib/view/table/`；
- 公共 Props 见 `doc/reference/10.concepts/02-common-props.md`；新增组件步骤见 `101.dev/02-add-component.md`；改 `group` 或新增组件后跑 `node scripts/sync-com-groups.mjs`。

## 纪律

- 源码为准；文档冲突改文档；
- 版本号按 `write-tijs-com.skill.md` 维护；
- 弃用/占位组件清单与规则见 `101.dev/05-doc-and-deprecation.md`；
- 构建/发布见 `101.dev/04-build-and-release.md`；常用命令见 `package.json`。
- 宿主应用链接本仓库联调：在 `vite.config.ts` 加 `tijsSourcePlugin()`（`@site0/tijs/vite-plugin.mjs`），有 `src/` 自动走源码、无 `src/` 自动走 `dist`，勿在各应用手写 alias。

## 多智能体并行（worktree）

- 多个智能体同时改本仓库时，各自 `git worktree add <路径> -b <分支>` 开独立 worktree，禁止共用主工作区，也禁止跑 `yarn link` / `yarn unlink`（改全局软链会互相踩踏）。
- 联调验证必须连 `ti-demo` 一起隔离（同样开 worktree 或独立副本）：共用一个 ti-demo 会经全局 yarn link 解析回主工作区的 `tijs`（`tijsSourcePlugin` 按 realpath 定位包根），worktree 改动根本不会被加载。
- 新 `tijs` worktree 内先跑 `yarn install`：`ti-demo` 未安装 `prosemirror-*`、`sortablejs` 等依赖，靠 tijs 源码所在目录向上找自己的 `node_modules` 解析。`yarn.lock` 被 gitignore，在线全新解析慢且易漂版本；追求稳定快速可直接复制主工作区的 `node_modules`（含 `.bin`）到 worktree。
- 在隔离的 ti-demo 里只改本地 `node_modules/@site0/tijs` 软链指向自己的 tijs worktree（Windows 用 `mklink /J` 建 junction），不改 `ti-demo` 的 `vite.config.ts` 或提交其配置改动；起 Vite 显式传 `--port` 错开端口。
- 并行分支都会 bump `package.json` 版本号同一行，后合并者遇冲突时重新 bump 即可。
