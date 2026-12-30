---
title: 仓库源码布局
keywords: [源码布局, 目录结构, src, core, lib, _type, i18n, test, 组件目录]
status: draft
---

# 仓库源码布局

接手一个组件库，最先要回答的是：**某段代码放哪、改完会影响哪条出口**。TiJS 源码按「共享类型 → core 工具与注册表 → lib 组件层 → 测试」分层，但有两个容易误读的历史边界要先说在前面：**`core/` 当前含有 Vue 依赖**，而 **`lib-com-types.ts` 只是旧字符串常量表、不是运行时注册表**。

## 目录树

```text
tijs/
├── index.d.ts              # 本地源码开发用声明转发（export * from './src'）；发布包不依赖它
├── package.json            # version / scripts / main / module / types / sideEffects / exports
├── vite.config.ts          # 包根 ESM 构建 + Vitest 配置（test.alias 指向 dist/tijs.es.js）
├── vite.runtime.config.ts  # 按需运行时构建（14 个分组多入口 + runtime/index.ts -> dist/runtime/）
├── vite.meta.config.ts     # 纯元数据物料入口构建（src/meta/index.ts -> dist/meta/）
├── vite.umd.config.ts      # 兼容 UMD 单文件构建（src/index.ts -> dist/tijs.umd.js）
├── tsconfig.json           # 本地 TS 配置（paths 把 @site0/tijs 指向 ./src/index.ts）
├── tsconfig.build.json     # 构建声明树用（rootDir: src、outDir: ./types、emitDeclarationOnly）
├── scripts/                # 构建收尾/包校验/同步脚本（不进入 npm 发布包）
└── doc/                    # reference / skill / note（note 不发布站点）
（源码目录结构见下）

src/
├── index.ts            # 源码总出口：re-export _type / core / lib，并在非测试生产构建末尾执行默认全量预填
├── style.scss          # 全局样式源入口（@use _all + @use app；源码入口里默认未在 index.ts 引入）
├── assets/style/       # 全局样式源：_all、_mixins、app、color、measure、feature
├── _type/              # 共享类型契约：TiComInfo（含可选 group）/ TiComRace / 共享 Props / ComRef
├── core/               # 通用工具与组件注册表（部分模块耦合 Vue）
│   ├── _top/           # 顶级 API：TiComImpl、环境变量 _ENV、Bus、随机数、矩形等
│   ├── alg/ dict/ fuse/ g2d/ match/ net/ num/ storage/ text/ time/ tmpl/ util/ web/
│   ├── registry-store.ts     # 纯注册表内核：ALL_TI_COMS、安装/查询/语言包合并 API（不 import all-*.ts）
│   ├── preload-default-coms.ts # 默认 76 键预填函数（显式调用，不在模块顶层自执行）
│   ├── ti-coms.ts      # 老入口的 10 个注册表公开函数转发出口
│   ├── ti-i18n-store.ts # 纯 i18n 字典存储（与 ti-i18n.ts 共享同一全局消息表）
│   ├── load-mode.ts    # COM_GROUPS / ComGroup / mode_map / ComMode 与成员反查表
│   ├── com-metas.ts    # 自动生成的 76 键 -> 纯元数据聚合表
│   └── ti-exports.ts   # 工具命名空间聚合导出（Str / I18n / Num / Match / Dicts 等）
├── runtime/            # 按需加载运行时入口（./runtime 子路径源码）
│   ├── index.ts        # tiInitComponents / tiLoadGroup / tiPreloadComponent / tiRegisterMode
│   ├── group-loaders.ts# 14 个分组的 () => import("./groups/<group>") 映射表
│   ├── self-shim.ts    # 构建期兜底自引用 shim（纯类型/纯内核，无 .vue）
│   └── groups/<group>.ts # 自动生成的 14 个分组 SFC 聚合文件（由脚本生成）
├── meta/               # 纯元数据物料入口（./meta 子路径源码，导出 COM_TYPE_METAS / tiGetComMeta）
├── i18n/               # 核心语言包 zh-cn.ts / en-us.ts 与 match/ 子包
├── lib/                # 组件层本体
│   ├── index.ts        # 再导出 _features、_modal、_toast、_vue、六类 all-*.ts，并挂 globalThis.Ti 部分 API
│   ├── lib-com-types.ts# 旧 COM_TYPES 字符串常量表（新组件不在这里登记）
│   ├── _mock/          # 轻量示例数据生成器 light-chance.ts（替代第三方 chance 运行时引用）
│   ├── _features/      # 可复用 composable hooks（含 field/ 标准字段与标准列初始化）
│   ├── _modal/ _toast/ _tipbox/ _vue/   # 弹窗、轻提示、提示框与 Vue 辅助
│   ├── action/ edit/ input/ shelf/ tile/ view/   # 六类组件目录与 all-*.ts
│   └── <类>/all-*.ts   # 每类一份默认 TiComSet 映射 + 组件命名再导出
└── test/               # Vitest 测试（setup.ts 与 core/input/action/features/tile/validate 等领域目录）
```

## 各层职责与真实耦合边界

- **`src/_type/`**：共享类型契约为主（个别文件含校验或解析小函数，如 `isEventInfo`、`makeFieldUniqKey` 等，不要把「目录叫 _type」等同于每个文件只有 `type` 声明、没有运行时代码）。组件 `types.ts` 从这里取 `CommonProps` 等基类交叉组合，不重复定义共享字段。
- **`src/core/`**：按命名空间组织工具与核心机制，但**不是脱离 Vue 的纯 TypeScript 包**：
  - `src/core/util/util-lang.ts:2` 从 `vue` 导入 `isProxy, isRef, toRaw`；
  - `src/core/web/web-dom.ts:2` 从 `vue` 导入 `ref`；
  - 注册表拆成三层：`registry-store.ts` 是纯 Map 内核（只 import `_type` 类型、`TiComImpl` 与纯 i18n 存储），`preload-default-coms.ts` 才静态 import 六个 `all-*.ts` 做默认预填，`ti-coms.ts` 只是纯转发；按需入口 `./runtime` 只走纯内核与元数据，不经过预填模块；
  - 另外 `ti-env.ts` 用 `import * as PKG from "../../../package.json"` 把包 `version` 读进运行时常量（因此 bump `version` 后必须重新 `npm run build` 才会刷新产物内嵌版本）。若要把某段工具抽到无 Vue 项目复用，只能限定到核实过不经过 Vue 依赖链的具体模块，不能笼统说整个 `core` 框架无关。
- **`src/lib/`**：组件与 feature 层。`src/lib/index.ts` 把六类 `all-*.ts` 命名再导出，`src/index.ts` 再 re-export `./lib`，所以加进 `all-*.ts` 的组件 `export *` 会自动到包根导出；**`src/lib/lib-com-types.ts` 没有被根桶文件再导出，也不是注册表数据源**（`ALL_TI_COMS` 来自六个 `all-*.ts` 的默认映射）。
- **`src/i18n/`**：核心语言包；组件局部文案放在各自组件目录（内联在 index 或拆 `i18n/` 子目录）。
- **`src/test/`**：Vitest 工程，按领域分目录（详见 [测试约定](03-testing.md)）。
- **根 `index.d.ts` vs 包 `types` 字段**：仓库根 `index.d.ts` 保持 `export * from './src'`，供本地源码开发和源码内 5 处 `'../../..'` 相对自引用解析；发布包对外 `package.json` 的 `types` 与 `exports["."] .types` 指向 `./types/index.d.ts`（由 `tsconfig.build.json` 生成），对外 `./index.d.ts` 导出键也映射到 `./types/index.d.ts`。不要把新组件写到根 `index.d.ts` 手工清单里，也不要把包 `types` 改回 `./index.d.ts`。构建入口是 `vite.config.ts` 的 `lib.entry = src/index.ts`，同样不要写回 `index.d.ts`。

## 六个类注册表

六个 `all-*.ts` 默认导出 `TiComSet` 对象（当前合计 76 个键，运行时 `ti-coms.ts` 按对象属性键 kebab 化后装入 `ALL_TI_COMS`）：

| 分类目录 | 注册表文件 | 当前默认映射键数 | 导出形态 |
| --- | --- | --- | --- |
| `action/` | `action/all-actions.ts` | 6 | 默认 `TiComSet` 映射 + 每个组件 index 命名导出 |
| `edit/` | `edit/all-edit.ts` | 8 | 同上 |
| `input/` | `input/all-input.ts` | 27 | 同上 |
| `shelf/` | `shelf/all-shelf.ts` | 9 | 同上 |
| `tile/` | `tile/all-tiles.ts` | 13 | 同上 |
| `view/` | `view/all-views.ts` | 13 | 同上 |

数字为当前源码现扫值（`6 + 8 + 27 + 9 + 13 + 13 = 76`；变更后用 `tiAllComponents().size` 或脚本现扫核对）。这 76 个 `all-*.ts` 默认对象键也是运行时注册键（`COM_GROUP_MEMBERS` 与 `COM_TYPE_METAS` 的键）的唯一来源：维护脚本 `scripts/sync-com-groups.mjs` 读取六个 `all-*.ts` 的映射键与指向的 `*Info` 文件，再结合各组件 `*-meta.ts` 里的 `group` 字段生成 `com-metas.ts`、`src/runtime/groups/<group>.ts` 与 `load-mode.ts` 成员块。每份 `all-*.ts` 里：

- 默认 `export default { TiXxx: TiXxxInfo, ... } as TiComSet` 决定 `ALL_TI_COMS` 的查找键（经 `_.kebabCase`）以及 `installTiComponents` 的批量遍历范围；对象属性键是 Map 键的来源。
- 底部 `export * from "./<dir>/<name>-index"` 决定该组件的 `Info`、SFC、Props 类型是否经 `src/lib/index.ts` 进入包根导出。默认映射里有键但没有 `export *`（或反过来）会造成运行时与类型/模块导出面不一致，新增时两处都要加。

另外存在未进入默认映射的独立组件导出（如按需的 `TiRichTinyMCEditor`）：`COM_TYPES` 中有字符串常量或文件存在于 `src/lib/` 都不代表它在 `installTiComponents` 的 76 项里。组件文档统计 72 篇常规组件篇、3 个弃用组件不建教程、加 1 个 `BatchFormName` 不单独成篇，与 76 键正好对应。

## 单个组件目录的组成（按复杂度拆分）

现行结构规范以 `doc/skill/write-tijs-com.skill.md` 为准：**`index` / `types` / 视图 SFC 是最低必需三项，其它目录按需生成，不建空壳**。以现有源码对照：

| 文件 / 目录 | 现实例 | 职责与命名提示 |
| --- | --- | --- |
| `<name>-meta.ts` | `ti-button-meta.ts`、`ti-input-text-meta.ts` | 纯元数据 `XxxMeta`（`icon/race/name/text/i18n/group/defaultProps/exampleProps` 等，不含 `.vue` 与 `install`）及局部语言包/类型常量 |
| `<name>-index.ts` | `ti-input-text-index.ts`、`ti-button-index.ts` | 引入 `XxxMeta` 与 SFC 组装完整 `TiComInfo`（补 `com`/`install`、本地 `COM_TYPE`）并做组件/类型统一导出 |
| `<name>-types.ts` | `ti-input-text-types.ts`、`ti-button-types.ts` | `XxxProps`、`XxxEmitter`，按需 `XxxApi` 与事件载荷类型 |
| 视图 `.vue` | `TiInputText.vue`、`TiButton.vue` | Props / emits 声明与默认值、模板与事件接线、watch 生命周期接线 |
| API 文件（可选） | `ti-input-text-api.ts`（历史命名） | `useXxxApi` 集中内部计算与动作；新组件优先用 skill 的 `use-<name>-api.ts` 命名 |
| `example/`（可选） | `input/text/example/` | 示例较多时拆 `ex-*.ts` + `index.ts`；少量示例内联 `exampleProps` 即可 |
| `support/`（可选） | `input/text/support/` | 多关注点内部辅助模块，按交互职责分文件并考虑 `support/index.ts` |
| SCSS（可选） | `ti-input-text.scss` 或组件 `style/` 子目录 | 私有样式（注意：SFC `<style>` 由 Vite 抽取进预编译 CSS，不进入发布的 `dist/sass/` 源码树） |
| `i18n/`（可选） | 语言包较大的组件目录 | 拆分时由 `i18n/index.ts` 汇总四个语言组 |

注意源码中存在 `use-input-combo-api.ts`、`input-combo-types.ts`、`ti-input-text-api.ts` 等历史命名差异：**修改旧控件与相邻文件保持一致，新建控件按 `write-tijs-com.skill.md` 的 `my-com-*` 模式**。

### 本地 `COM_TYPE` 的现行写法

现行目录规范把「不依赖 SFC 实现的元数据」与「组件实现组装」分开：`-meta.ts` 存纯元数据 `XxxMeta`（含必填声明的 `group?: ComGroup`），**禁止在 `-meta.ts` 中 import `.vue`、`defineAsyncComponent` 或业务桶文件 `'@site0/tijs'`/`_type` 目录桶**（类型用 `import type` 直达具体叶子 `.ts`，运行时枚举 `TiComRace` 从相对路径 `_type/core-types` 叶子导入——否则会重新把包根桶拉进按需入口图或测试循环）；`-index.ts` 引入 `XxxMeta` 与 SFC 组装 `XxxInfo: TiComInfo`，并在本文件保留非导出的本地常量 `const COM_TYPE = "TiXxx";` 供 `install` 闭包与 `comType` 字面量基线检查使用（`export *` 不会导出它，不增加包根重复导出）。不再去 `lib-com-types.ts` 为全新组件增加 `COM_TYPES.Xxx`（仅历史旧控件沿用既有 `COM_TYPES` 引用）。完整可编译双文件骨架见 [新增一个组件](02-add-component.md)。旧常量对照实例：`src/lib/input/box3/ti-input-box3-index.ts` 保留本地 `const COM_TYPE = "TiInput";`，目录名虽为 `box3`，公开类型名与全局标签是 `TiInput`（不要臆造 `<TiInputBox3>` 全局别名）。

## 延伸阅读

- **源码入口**：`src/index.ts`、`src/lib/index.ts`、`src/core/ti-coms.ts`、`src/core/registry-store.ts`、`src/core/load-mode.ts`、`src/runtime/index.ts`、`src/meta/index.ts`、`src/lib/input/all-input.ts`、`src/lib/action/button/ti-button-meta.ts`、`src/lib/lib-com-types.ts`（旧常量表对照）
- **相关文档**：[新增一个组件](02-add-component.md)（按现行 skill 与 `init-vue` 落地）、[测试约定](03-testing.md)（`src/test/` 六个领域目录）、[组件模型](../10.concepts/01-component-model.md)（Map 键、`info.name` 与 Vue 全局名的区别）、[构建与发布](04-build-and-release.md)（`index.d.ts`、`dist` 与 `types` 的关系）
