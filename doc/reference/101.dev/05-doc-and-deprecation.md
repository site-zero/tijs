---
title: 文档与弃用规则
keywords: [文档同步, SOURCEMAP, INDEX, TASK-INDEX, 任务索引, 弃用, deprecated, TiFilter, 文档规范]
status: draft
---

# 文档与弃用规则

文档不是写完一次就结束的快照：组件改了 Props、加了示例、删了文件，文档就要跟着改。
本仓库的写作规范（`doc/skill/write-tijs-doc.skill.md`）对同步、可发现性与弃用有硬性约定，
提交代码时一并遵守。

## 文档与源码冲突时，以源码为准

Props 名、事件名、默认值、示例配置一律从 `src/` 抽取。文档与源码不一致时**改文档**，
不是反过来迁就旧描述——源码是唯一真相。源码里读不到的行为，标「待补充」，不编造。

## 同步清单（索引信息变化时必做）

新增、删除篇目，或修订导致标题、分区归属、源码入口、任务入口变化时，按需同步以下四处；
只调整正文措辞或示例且索引信息不变时，不必机械修改索引：

1. **`doc/reference/INDEX.md`** —— 在对应分区增删或更新一行
   `` - `相对路径.md` — 标题 — 模块：源码模块 — 关键词：关键词 ``（Agent 检索口径，
   关键词照抄本篇 front-matter）；一句话说明写在分区 `README.md` 的篇目列表里。
2. **`doc/reference/SOURCEMAP.md`** —— 按本篇「延伸阅读 · 源码入口」增删或更新
   「源码路径 ↔ 文档」映射，反向定位某个源码文件该看哪篇文档。
3. **所属分区的 `README.md` 索引** —— 新增、删除或改名时，同步计数与篇目列表
   （例如 `30.components/README.md` 按六类维护控件索引）。
4. **`doc/reference/TASK-INDEX.md`** —— 人工策划的任务导航，按「场景域 → 任务（带同义词）
   → 首选入口 / 备选 / 误区」组织，服务于「不知道关键词、只知道想做什么」的读者。
   新增或修改组件、hook、能力型 Props 时，检查任务索引里有没有让读者找到它的入口：
   - 有对应场景：补 / 改任务条目，把本篇链接进「首选入口」或「备选方案」；
   - 确实不属于任何读者任务（例如纯内部实现细节）：写明「不进 TASK-INDEX 的理由」，
     不要默认略过。

另外自检相对链接可解析，包括 `TASK-INDEX.md` 中指向本篇的链接；`TASK-INDEX.md` 不是
`INDEX.md` 的改名或第二份全量清单，每一层都要有「想做什么 → 去哪里」的表达，链接必须指向
真实存在的文档。若改动了已有文档记录的源码行为（Props、Events、示例），回对应组件篇核对
一遍是否仍然成立，并核对 `TASK-INDEX.md` 描述的首选方案是否仍成立。

## 组件篇素材如何核对

写或改 `30.components/` 下某篇组件文档时，素材按固定来源回读：

- **Props / Events**：`ti-xxx-types.ts` 的 `XxxProps`、`XxxEmitter`；拿不准消费方式时
  回看 `TiXxx.vue` 里实际怎么用。
- **示例**：`example/ex-*.ts` 的 `comConf`，与 `ti-xxx-index.ts` 的 `exampleProps` 对得上；
  不允许写跑不通的伪配置。
- **中文名、race、示例清单**：`ti-xxx-index.ts` 的 `TiComInfo`。

继承的 Props 要分两类处理，不能一句「共享 Props 见概念篇」全部带过：

- **机械共享 Props**（`CommonProps`、`ReadonlyProps`、`PlaceholderProps` 等横切外观 / 状态
  字段）：只在 `10.concepts/` 写一次，组件篇一句话指向即可，不复制清单。
- **能力型 Props（能力型继承 Props）**（来自 feature hook、会改变使用场景的能力，如选项过滤 `optionFilter` /
  `optionFilterVars` / `fixedOptions` / `showCleanOption` / `optionKeepRaw`、字典 `options` /
  `dictVars`、值管道 `valuePiping` 等）：必须在组件篇有可发现入口——写进相关参数分组或集中
  的「继承能力」说明，写清实际 prop 名并链接 feature 页；能力不能因为共享 Props 只写一次就
  从组件页消失。

feature 篇按同一口径反向核对：存在组件 / 字段级配置用法的 hook，必须列出「适用组件」
（以 `XxxProps` 实际声明为准，内部调用但未声明的要标注不生效）、给出字段级或完整用法示例与
任务同义词，并与组件页互相链接。

## 关键词与任务同义词

front-matter 的 `keywords` 允许 5~12 个，必须同时包含：

- **API / 组件名**：组件名、hook 名、Prop 名或工具函数名，供知道名字的人直达；
- **用户任务同义词**：用户会怎么描述「想做什么」，如级联、联动、动态选项、依赖选项、二级下拉、
  条件选项、清空子字段等，按主题选择，不堆砌无关词。

`INDEX.md` 逐行照抄本篇 `keywords`（规则不变），任务同义词随 keywords 一并进入总索引；
`TASK-INDEX.md` 另按任务组织入口，两者不是同一份东西。

## 弃用组件的处理

`TiFilter`、`TiComboFilter`、`TiFilterBar` 在 `src/lib/lib-com-types.ts` 中被
`TODO … 下面这三个要删掉` 标注为待删除：

```ts
// TODO: vvvvvvvvvvvvvvvvvv 下面这三个要删掉
Filter: "TiFilter",
ComboFilter: "TiComboFilter",
FilterBar: "TiFilterBar",
// TODO: ^^^^^^^^^^^^^^^^^^^ 上面这三个要删掉
```

规则：

- **新代码不要使用**这三个组件；引用旧代码时优先寻找替代控件。
- 文档只标 `deprecated` 状态，**不为它们写使用教程**（无 Props 展开、无示例）；
  在组件索引里以「待删除，不写使用教程」列出即可。
- 真正删除源码后，记得按上面的同步清单把 `INDEX.md`、`SOURCEMAP.md`、分区 `README.md` 与
  `TASK-INDEX.md` 里的残留一并清掉。

## 延伸阅读

- **源码入口**：`src/lib/lib-com-types.ts`（弃用标注段）、`doc/skill/write-tijs-doc.skill.md`（第 4.3、4.4、5、8、9 节）
- **相关文档**：[任务导航](../TASK-INDEX.md)（不知道关键词、只知道想做什么时先看）、[组件手册](../30.components/README.md)（弃用组件索引写法）、[新增一个组件](02-add-component.md)（新组件的文档补登位置）
