---
title: 文档与弃用规则
keywords: [文档同步, SOURCEMAP, INDEX, TASK-INDEX, 任务索引, 弃用, deprecated, TiFilter, 文档规范]
status: draft
---

# 文档与弃用规则

本页面向**撰写和维护参考文档的作者**。组件使用者想查共享 Props 含义请直接去 [共享 Props](../10.concepts/02-common-props.md)，那里只讲使用语义；组件篇该怎么组织素材、能力型 Props 如何留入口、示例与事件怎么核对、索引与弃用如何同步，集中在本篇维护（不在概念篇重复作者规则）。

## 文档与源码冲突时，以源码为准

Props 名、Events、默认值、示例配置一律回读当前 `src/` 源码。文档与源码不一致时改文档；源码里确实读不到或尚未接线的行为，如实标边界（或「待补充」具体待核点），不把类型注释或理想设计当成运行保证。

## 组件篇怎么核对与写作（从共享概念篇移入的作者规则）

一篇组件参考页按 `write-tijs-doc.skill.md` 第 4.3 节模板组织：front-matter 三键（`title` / `keywords` / `status`）、`## 介绍`、`## 例子`（`json` 配置与 `xml` Vue 标签）、`## 控件参数` 下六个固定分组（数据 / 行为 / 外观 / 回调 / 嵌套 / 事件）、`## 更多例子`、`## 总结`、`## 延伸阅读`。参数用分组无序列表，不改成 Props/Events 大表；标签片段代码围栏统一用 `xml`，Vue 完整 SFC 也用 `xml`，TS 用 `ts`，SCSS 用 `scss`，命令用 `bash`，目录树/伪代码片段用 `text`，所有代码围栏必须标语言。

### 1. Props 核对「声明 → 默认 → 消费 → 落点」四步

- **声明**：从 `ti-xxx-types.ts` 的 `XxxProps` 及交叉类型找全部自有与继承字段，标清可选 `?` 与联合类型。参数归属拿不准时看「数据 / 行为 / 外观」语义定义，而不是只看字段名猜。
- **默认**：核对 `.vue` 的 `withDefaults` 与 hook 内 `??` 默认值；类型 JSDoc 的 `@default` 可能与实现不一致（例如 `useRowIndent` 未传 `rowIndicators` 时实际返回 `undefined`，未传 `rowStauts` 时忽略 `rowIndents`），文档以运行行为为准。
- **消费与落点**：必须打开 `TiXxx.vue` / `*-api.ts` 查实际读取和 DOM 绑定位置。类型继承了 `CommonProps` 的 `style` 不等于根模板绑了 `:style`；类型声明了 `DockingOptions.space` 不等于计算用了 `space`；props 名或 `EmitAdaptorEvent.orginName` 等历史拼写按源码原样写并提醒。
- **读者影响前置**：影响选型、数据安全、丢草稿、远端删除、固定分页或静默不生效的限制，写在首个操作示例**之前**，不要藏到文末「注意事项」。

### 2. Events 核对「声明 + 实际 emit + 回调接管 + fallthrough」

- 从 `XxxEmitter` 与 `.vue` 的 `emits` 声明抽取事件名与载荷类型，再到视图代码找真实 `emit(...)` 调用点与触发条件；`action` 等回调接管分支不再 emit 时明确写出（如 `TiButton` 有 `props.action` 时调 `props.action(props.value)` 而不 emit `click`）。
- 声明了但未 emit、只在特定模式 emit、或参数个数/载荷结构与文档不同的，按真实源码写清。检查包装组件 `v-bind="$attrs"` / `inheritAttrs` 是否把监听器透传给子组件，或 `defineEmits` 是否截断了 attrs 事件透传，不凭 Props/标签外表猜。
- 组件对外事件写在 `## 控件参数` 的 `### 事件` 无序列表小节（不写旧称 `## Events` 表）；说明载荷形态与触发时机。

### 3. 机械共享 Props 与能力型 Props 分开处理

继承 Props 必须分两类处理，不能一句「共享 Props 见概念篇」全部带过：

- **机械共享 Props**（`CommonProps`、`ReadonlyProps`、`PlaceholderProps` 等横切外观/状态字段）：在 `10.concepts/` 写一次机制，组件篇用一句话指向共享 Props 并写清本组件继承了哪几组即可，不复制全量清单；但若某字段在该组件实际消费方式特殊（如只合并 `className` 不消费 `style`），仍须在该组件对应参数处点明差异。
- **能力型 Props（能力型继承 Props）**：来自 feature hook、会改变使用场景的能力——如选项过滤 `optionFilter` / `optionFilterVars` / `fixedOptions` / `showCleanOption` / `optionKeepRaw`、字典 `options` / `dictVars`、值管道 `valuePiping` 等——**必须在组件篇留下可发现入口**：写进相关参数分组（通常是「数据」）或单列「继承能力」小节，写清实际 prop 名、类型/默认值（源码可查时）与用途并链接对应 feature 页。不能因为「共享内容只写一次」让能力从组件页消失。

feature 篇反向按同一口径核对：「适用组件」以 `XxxProps` 实际声明或交叉继承为准（只看 hook 被 import 不算支持；内部调用但 `XxxProps` 未声明的字段注明「配置里写这些 prop 不生效」）；有组件级或字段级配置用法时给出含必要前置（如 `dynamic: true`、`explainOptions`、`=field` 等按实际条件）的完整示例；组件篇「延伸阅读」链到 feature 页，feature 篇「适用组件」/相关文档回链组件页。

### 4. 示例先能跑，再与注册表示例对齐

- 示例优先复用 `example/ex-*.ts` 的 `comConf`，与 `ti-xxx-index.ts` 的 `exampleProps` 对得上。**但可运行性优先于与内置示例逐字一致**：若内置示例依赖特殊宿主（缺字段初始化、缺字典注册、依赖外部服务或 Playground 上下文），不要照抄成裸的最小配置；给出在声明前置下可运行的最小配置，并在正文中说明补了哪些前置。
- 每个 JSON `comConf` 例子配一个等价 `<TiXxx ... />` Vue 标签 `xml` 块，两者字段与值等价（初始值在候选内，字典/字段/语言等前置补齐）；两个围栏块前各写一行加粗引导语 `**JSON 配置**` 与 `**Vue 标签**`，引导语与代码围栏之间留空行。JSON 对象里放组件引用时用 `ComRef` 的 `comType` + `comConf`，不要把组件名写成 `type`，也不要把只有 `value` 的裸 `comConf` 叫成完整 schema 引用。
- 示例出现的每个关键字段后文都要有解释，不在注释里藏必要 Props；`ts` 示例代码应能通过 `vue-tsc --noEmit`（或按上下文用 `tsc --noEmit`），组件 DOM 交互示例尽量同时有挂载 smoke 或说明未在真实浏览器验证的边界（只写实际运行过的命令和结果）。
- 未完成全量 API 核对的页面 `status: draft`；补完最小使用契约后仍保持 `draft`，`done` 留给完成声明/消费/事件/示例核线的范围。已知安全/副作用限制就近前置，草稿也不用「请读者去读源码」代替使用答案。

## 同步清单（索引信息变化时必做）

新增、删除篇目，或修订导致标题、分区归属、源码入口、任务入口变化时，按 `write-tijs-doc.skill.md` 第 8 节同步；只调整正文措辞或示例且 `title` / `keywords` / 归属 / 首源码入口不变时，不必机械修改索引：

1. **`doc/reference/INDEX.md`** —— 在对应分区增删或更新一行：
1. **`doc/reference/INDEX.md`** —— 全量篇目索引，收录 `doc/reference/` 下**除 `INDEX.md`、`SOURCEMAP.md` 自身外**的全部 `.md`（含 `TASK-INDEX.md` 与全部 7 个 `README.md`）：每个应收录路径恰一行、INDEX 每条路径存在且无重复：
   `` - `相对路径.md` — 标题 — 模块：源码模块 — 关键词：关键词 ``。`标题` 取 front-matter `title` 原文，`模块` 非空（既有行惯例：组件篇取源码目录 `src/lib/<类>/<组件>`，其余多取「延伸阅读」首个源码入口），`关键词` 按 front-matter `keywords` 数组顺序以 `, ` 连接逐字**全量照抄**（不加省略号、不只列前 8 个）；一句话说明放在分区 `README.md`，不在索引行重复写。
2. **`doc/reference/SOURCEMAP.md`** —— 按表格行维护「源码路径 ↔ 文档」映射：左列反引号源码路径（含同格简写相对前项解析）与右列 `.md` 链接全部真实存在、无完全重复行；凡「延伸阅读」列出 `src/` 源码入口的文档（`INDEX.md`/`SOURCEMAP.md` 自身除外，含带源码入口的 README）都至少在 SOURCEMAP 被回链一次；及时清理冲突的孤立错映射行。提交前跑 `npm run docs:check` 验证以上全部规则。
3. **所属分区的 `README.md` 索引** —— 新增、删除、改名或分组计数变化时，同步计数与「标题链接 + 一句话说明」列表（人类阅读入口）。
4. **`doc/reference/TASK-INDEX.md`** —— 人工策划的任务导航（按「场景域 → 任务（带同义词）→ 首选 / 备选 / 误区」组织，不是第二份 INDEX）：
   - 新增或修改组件、hook、能力型 Props 时检查是否有合理任务入口：有对应场景就补/改 L2 任务条目的首选/备选与误区，链接必须真实存在；
   - 确实不属于任何读者任务（如纯内部实现细节或仅维护者使用的工程步骤）时，在提交说明或任务回报写明「不进 TASK-INDEX 的理由」，不要默认略过。

另外自检：剥离代码围栏与行内代码后，相对 Markdown 链接目标文件都存在（包括 `TASK-INDEX.md` 指向本篇的链接）；若改动了已有文档记录的源码行为（Props、Events、示例），回读引用它的总览/README/概念篇，确认前页概括没有被后页专题否定。

## 跨库路径与关键词格式

- **跨库纯文本路径唯一格式**（用于 TiJS 与 ti-walnut 文档互引时写纯文本路径、不用跨仓库相对链接）：ti-walnut 引用 TiJS 写 `` `tijs/doc/reference/<相对路径>.md` ``，TiJS 引用 ti-walnut 写 `` `ti-walnut/doc/reference/<相对路径>.md` ``。两者都相对 `site-zero` 工作区根、**不带 `./` 或 `../` 前缀**、整体包在反引号里；同行可括注中文标题，但路径字符串本身保持该格式。正例（真实存在的导航文件）：`ti-walnut/doc/reference/README.md`。反例：`../ti-walnut/doc/...`、只写「见 Walnut 字典文档」而不给可定位路径。
- 仓库内部文件路径写反引号包裹的仓库相对路径（如 `` `src/core/ti-coms.ts` ``），或写指向本仓库文件的真实相对 Markdown 链接；`ti-demo` 源码文件等外部工程路径用反引号路径（如 `` `ti-demo/src/main.ts` ``）并在文字中说明是外部演示工程文件，不写跨仓 `../../../../` Markdown 链接。
- front-matter 三键（`title` / `keywords` / `status`）与 `keywords` **5～12 个**规则适用于 `doc/reference/` 下**每一篇** `.md`（含 `INDEX.md`、`SOURCEMAP.md`、`TASK-INDEX.md` 与各 `README.md`，无导航豁免）；`keywords` 各项非空、不重复且单个词不含英文逗号，同时覆盖三类抓手：
  - **API / 组件名**：组件名、hook 名、Prop 名或工具函数名；
  - **用户任务同义词**：级联、联动、动态选项、清空子字段等真实用户说法，按主题选不堆砌；
  - **中文俗称与英文俗名**：帮助中英文与近义检索。
`INDEX.md` 按数组顺序以 `, ` 连接逐字全量照抄最终 `keywords`（含导航 README 页在内逐篇双向核对），`TASK-INDEX.md` 则按任务组织入口，两者不混用。

## 版本与构建纪律（改文档时也要知道）

- 只改文档措辞或示例（不改 `src/` 行为、打包配置或脚本行为）通常不强制递增版本；非琐碎源码、打包或工具行为变更按仓库规则递增 `package.json` `version` 末位小版本号（末位 +1，满 99 向前一位进位且不加前导零：`1.10.99 → 1.11.0`）。并行子 Issue 任务以规划者指定的合并 bump 分工为准。
- 公开文档涉及 npm 入口、Sass 或构建说明时，以 `package.json` 当前真实字段、`vite.config.ts`（`lib.entry` 为 `src/index.ts`）和 [构建与发布](04-build-and-release.md) 为准：不要写回 `exports["."].import = "./index.d.ts"`、包 `types: "./index.d.ts"` 或 `lib.entry: "index.d.ts"`，也不要把 Sass 入口指回未发布的 `src/assets/style` 源路径。修改构建或包入口后重跑 `npm run build` 与 `npm run test:package`，并用干净消费工程验证。

## 弃用组件的处理

`TiFilter`、`TiComboFilter`、`TiFilterBar` 在 `src/lib/lib-com-types.ts` 中有如下源码标注（同时它们仍在六个 `all-*.ts` 映射中，属于注册表 76 键与 `installTiComponents` 批量安装范围）：

```text
// TODO: vvvvvvvvvvvvvvvvvv 下面这三个要删掉
Filter: "TiFilter",
ComboFilter: "TiComboFilter",
FilterBar: "TiFilterBar",
// TODO: ^^^^^^^^^^^^^^^^^^^ 上面这三个要删掉
```

规则：

- **新代码不要使用**这三个组件；维护旧代码时优先寻找替代控件并在迁移说明中写明差异。
- **不为它们写使用教程**：不新建带 Props 展开与示例的组件参考页；在 `30.components/README.md` 的弃用区与相关索引中以「待删除 / `deprecated`，不写使用教程」标注（参考手册当前 72 篇常规组件篇不含它们）。
- 若未来真正删除源码或移出 `all-*.ts` 映射，先确认源码注册数、全局安装行为与公共兼容基线评估，再按上面的同步清单清理 `INDEX.md`、`SOURCEMAP.md`、分区 `README.md` 与 `TASK-INDEX.md` 残留；公开导出/全局组件名的移除受最高兼容约束限制，不能借清理文档顺手执行。

## 延伸阅读

- **源码入口**：`src/lib/lib-com-types.ts`（弃用标注段与旧常量表）、`src/lib/input/all-input.ts`（类映射实例）
- **相关文档**：[文档写作规范](../../skill/write-tijs-doc.skill.md)（第 3、4、7、8 节模板与同步细则）、[组件开发规范](../../skill/write-tijs-com.skill.md)（组件代码结构与命名）、[组件手册](../30.components/README.md)（当前组件与弃用索引写法）、[新增一个组件](02-add-component.md)（新组件落地流程）、[共享 Props](../10.concepts/02-common-props.md)（纯使用侧机制）
