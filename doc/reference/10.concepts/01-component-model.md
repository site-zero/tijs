---
title: 组件模型
keywords: [组件模型, TiComInfo, TiComRace, 注册表, install, 组件注册, TiCom, race]
status: draft
---

# 组件模型

## 要解决的问题

TiJS 除了把组件挂到 Vue 应用上，还要让表单字段、动态配置器和演示区**只凭一个类型名字符串**（如 `"TiButton"` 或 `"ti-button"`）回答这些问题：

- 这个组件属于哪一类、展示名和图标是什么、局部语言包有哪些文案？
- 默认展示哪份 `comConf`，内置了哪些示例？示例找不到时如何处理？
- 组件声明了哪些运行时 `emits`，演示时收到事件要把值写回配置哪里？
- 演示容器需要多大尺寸（`liveStyle`）？

**Vue 的 `app.component(name, component)` 只保存组件实现，保存不了这些元数据。** 因此 TiJS 在 Vue 全局组件注册之外，再维护一层「`TiComInfo` 静态描述 → `TiComImpl` 运行时包装 → `ALL_TI_COMS` Map」的注册表。

## 解决思路

### 三层结构与三条名字

```text
┌─────────────────────────────────────────────────────────────────┐
│ TiComInfo（每个组件 ti-xxx-index.ts 里的描述对象）                 │
│  name / race / icon / text / i18n / com / install /               │
│  defaultProps / exampleProps / exampleModel / liveStyle …         │
└──────────────────────────────┬──────────────────────────────────┘
                               │ new TiComImpl(info)
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│ TiComImpl（src/core/_top/ti-com.ts）                              │
│  补默认字段、cloneDeep exampleProps、从 com.emits 收集 events     │
└──────────────────────────────┬──────────────────────────────────┘
                               │ 以 _.kebabCase(集合对象键) 为 Map key
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│ ALL_TI_COMS: Map<string, TiCom>（src/core/registry-store.ts 定义） │
│  包根默认装入六个 all-*.ts；./runtime 按模式装纯元数据+真 SFC；      │
│  tiPutComponents 可继续追加/覆盖                                   │
└─────────────────────────────────────────────────────────────────┘
```

读源码时最容易混淆的是三条名字，它们多数组件相同，但**源码不强制三者相等**：

1. **Map 查找键**：`registry-store.ts` 的 `_put_com_set(coms)`（`ti-coms.ts` 的 `tiPutComponents` 也走这里）用对象属性的键 `key` 做 `_.kebabCase(key)` 存入 `ALL_TI_COMS`，不是用 `info.name` 生成键。例如 `src/lib/edit/all-edit.ts` 写的是 `TiEditRich: TiEditRichProseInfo`，所以 Map 键是 `ti-edit-rich`；`tiPutComponents({ MyKey: info })` 同理由 `MyKey` 决定查找键。
2. **`TiCom.name`**：直接取 `info.name`。例如 `TiEditRichProseInfo.name` 是 `"TiEditRichProse"`；`TiComImpl.toString()` 也用它做展示标识。
3. **Vue 全局组件名**：由各组件自己的 `install` 闭包里 `app.component(COM_TYPE, SFC)` 的 `COM_TYPE` 决定。对 `TiEditRichProse` 来说它同样是 `"TiEditRichProse"`——于是出现「`tiGetComponent("TiEditRich")` 查得到，`tiGetComponent("TiEditRichProse")` 默认查不到，而模板写 `<TiEditRichProse />` 有效」的真实组合。

新增组件时应让 `all-*.ts` 的映射键、`info.name` 与 `install` 注册名保持一致，避免读者踩这三条名字分叉的历史案例；消费现有组件时按实际 `tiGetComponent` 键与全局名区分。

### 模块加载与 `installTiComponents(app)`

**从包根 `@site0/tijs` 导入时**，根入口 `src/index.ts`（以及源码 `src/core/ti-coms.ts`）会执行默认全量预填，把六类 `all-*.ts` 的默认映射装入 `ALL_TI_COMS`——**不需要先调用任何 init 函数，包根导入后注册表就有 76 个键**（`ti-coms.ts` 只做这 10 个注册表公开函数的纯转发，预填函数定义在 `preload-default-coms.ts`，纯 Map 内核在 `registry-store.ts`）。当前 76 键对应 72 个有参考文档的常规组件、3 个标记待删除组件（`TiFilter`、`TiComboFilter`、`TiFilterBar`）和 1 个不单独成篇的 `BatchFormName`。另外源码内部还有两种「内部」标记，口径不同不要混：

- `asInner === true` 的条目当前 2 个：`batch-form-name`（`BatchFormName`）与 `ti-block`（`TiBlock`）；
- `race === TiComRace.INNER` 的条目当前 2 个：`batch-form-name` 与 `ti-grid-fields`（`TiGridFields`）。

`installTiComponents(app)` 只做一件事：遍历 `ALL_TI_COMS.values()`，对每个 `TiCom` 调 `app.use(com.install)`。`com.install` 来自 `info.install`，Vue 的 `app.use(fn)` 会把函数插件以 `fn(app)` 执行，从而走到各组件的 `app.component(COM_TYPE, SFC)`。默认 `full` 模式下先 `tiInitComponents` 再调用 `installTiComponents` 时安装的也是这 76 项；按需 `site`/`admin` 模式下 `tiInitComponents(app, options)` 内部已自动执行了这轮全局安装（不必再手动调 `installTiComponents`）。因此：

- 它注册的是注册表当前全部 76 项（含 3 个待删除组件和内部子控件），不是只注册 72 个文档组件；当前实测产生 76 个互不重复的全局组件名。
- `TiRichTinyMCEditor` 不在六个 `all-*.ts` 默认映射里（未进这 76 键），如需使用要按它的描述对象单独 `info.install(app)` 或 `app.use(...)`；这与 `lib-com-types.ts` 中存在 `RichTinyMCEditor` 常量是两回事——**`COM_TYPES` 常量存在不等于进了运行时注册表**。

下面是仓库内核对过的查询与自定义组件注册示例（可直接编译运行）：

```ts
import { tiGetComponent, tiPutComponents, tiAllComponents } from "@site0/tijs";
import type { App } from "vue";
import type { TiComInfo } from "@site0/tijs";

const probeMapSize = tiAllComponents().size;
if (probeMapSize < 76) {
  throw new Error(`注册表键数异常：${probeMapSize}`);
}

// tiGetComponent 的 key 经 Str.toComType -> _.kebabCase 归一化
const btnA = tiGetComponent("TiButton");
const btnB = tiGetComponent("ti-button");
if (btnA !== btnB || !btnA) {
  throw new Error("TiButton 与 ti-button 应指向同一 TiCom");
}

// tiPutComponents 放入后立即进 ALL_TI_COMS；键由对象属性名决定
const customInfo: TiComInfo = {
  race: btnA.race,
  name: "DemoCustomBox",
  com: btnA.com,
  install: (app: App) => {
    app.component("DemoCustomBox", btnA.com);
  },
};
tiPutComponents({ MyCustomBox: customInfo });
if (tiGetComponent("my-custom-box")?.name !== "DemoCustomBox") {
  throw new Error("tiPutComponents 后应立即能按 kebab 键查到");
}
```

`tiPutComponents` 只是把 `TiComInfo` 包装进 `ALL_TI_COMS`（相同 kebab 键会覆盖 Map 项），**不会自动改 Vue app 上已注册的组件**。若要在 Vue 模板里用自定义全局标签，可单独调用该 `info.install(app)`，或在应用启动早期 `tiPutComponents` 之后再执行一次批量安装流程；若希望 `installTiComponents(app)` 这一次批量循环包含自定义组件，就须在调用它之前 `tiPutComponents`。

### 组件分类：`TiComRace`

`race` 表示组件在界面中的角色，也用于组件篇分类目录：

- `INPUT`：产出单一简单数据的输入控件（如 `TiInput`、`TiSwitcher`）。
- `EDIT`：编辑较复杂数据的控件（如 `TiEditPairs`、`TiEditRecords`）。
- `SHELF`：组合子控件/字段的布局容器（如 `TiForm`、`TiGridFields`、`TiLayoutGrid`）。
- `ACTION`：执行命令的动作控件（如 `TiButton`、`TiTabs`）。
- `TILE`：小面积信息展示（如 `TiLabel`、`TiIcon`、`TiTags`）。
- `VIEW`：大面积复杂数据视图（如 `TiTable`、`TiTree`、`TiList`）。
- `INNER`：枚举保留的内部角色（当前如 `TiGridFields` 使用该枚举值，但仍可从包根导入并按需使用）。
- `PLAY`：枚举预留分类（当前默认映射没有以它为标签的独立文档分类）。

### `TiComInfo` 字段与 `TiComImpl` 默认值

`TiComInfo` 的核心字段：

- `race: TiComRace`、`name: string`、`com`：分类、描述名与 Vue 组件实现。
- `install(app)`：执行 `app.component(...)` 的注册函数（类型上为必填；运行时包装直接保存引用，未传会在 `installTiComponents` 调 `app.use(com.install)` 时报错，不要省略）。
- `icon?: string`：列表/设计器图标，缺省补 `"fas-question"`。
- `text?: string`：展示名（支持 `i18n:` 前缀），`TiComImpl` 中缺省回退到 `info.name`。
- `i18n?: I18nSet`：组件局部语言包，缺省补四个语言键各为 `{}` 的对象。
- `tags?: string[]`：检索标签，缺省 `[]`；`asInner?: boolean` 缺省 `false`。
- `group?: ComGroup`：组件所属加载分组（`COM_GROUPS` 字面量联合，见下文「模式、分组与两波加载」）。`TiComImpl` 缺省补 `"basic"`；内置 76 个注册键在各组件 `*-meta.ts` 的纯元数据里显式声明了所属分组。
- `liveStyle?: Vars`：演示区容器样式，缺省 `{}`。
- `defaultProps?: string`：默认示例名，缺省 `"_auto_"`。
- `exampleProps?: ComPropExample[]`：示例集合，构造时 `_.cloneDeep` 后存入包装对象；每项 `name` 是示例名，`text?` 是展示文本，`expectWidth?` 是演示宽度提示，`comConf` 是 `Vars | (() => Vars)`。
- `exampleModel?`：事件回写配置，缺省 `{ change: "value" }`；详见 [事件绑定](03-event-binding.md)。

`TiComImpl.getProps(name?)` 在未传 `name` 时读 `this.defaultProps`，用 `==` 找 `exampleProps` 中 `it.name` 匹配的项：若 `comConf` 是函数则执行 `comConf()` 返回结果，否则 `_.cloneDeep(it?.comConf)`；找不到示例时返回 `undefined`。`checkProps(name?)` 调用 `getProps`，当结果为假值时抛 `Error`，消息为 `Fail to found props: <name或undefined>`——它检查的是「取到的配置是否真值」，不是专门验证 schema。

### 注册表查询与管理 API

- **`tiGetComponent(key: string, dft: string = "TiUnknown"): TiCom | undefined`** —— 先用 `_.kebabCase(key)` 归一化待查 `key` 查 `ALL_TI_COMS.get(comType)`；查不到且 `dft` 为真值时，执行 `ALL_TI_COMS.get(dft)`，**`dft` 不做 kebab 归一化**。
- **`tiCheckComponent(key: string): TiCom`** —— 调 `tiGetComponent(key)`（带着默认 `dft = "TiUnknown"`），结果为空时抛出一个**字符串** `` `Ti: Component Undefined : '${key}'` ``（不是 `Error` 实例）。
- **`tiAllComponents()`** —— 直接返回当前 `ALL_TI_COMS` Map 引用（不是副本）。生产构建的包根入口与 `./runtime` 共享同一个全局 Map 实例（单测以 `toBe` 验证严格引用相等）；源码开发/Vitest 源码图按模块局部 Map 隔离源码与 `dist` 两套测试对象，普通业务应用只消费一种入口形态，感知不到这层隔离。
- **`tiFindComponents(filter?)`** —— 遍历 Map values，返回满足 `filter(info)` 的 `TiCom[]`；不传 filter 返回全部 76 项数组。

下面这段代码已在构建产物上运行核对，精确演示 `dft` 直查与默认 `TiUnknown` 未注册的现状：

```ts
import { tiGetComponent, tiCheckComponent } from "@site0/tijs";

const labelByKebabDft = tiGetComponent("not-exists", "ti-label");
const labelByPascalDft = tiGetComponent("not-exists", "TiLabel");
const defaultDft = tiGetComponent("not-exists");

if (labelByKebabDft?.name !== "TiLabel") {
  throw new Error("已注册的 kebab dft（ti-label）应能直查到");
}
if (labelByPascalDft !== undefined || defaultDft !== undefined) {
  throw new Error("未注册的 'TiUnknown' 与未归一化的 PascalCase dft 当前都返回 undefined");
}

let thrown: unknown;
try {
  tiCheckComponent("not-exists");
} catch (e) {
  thrown = e;
}
if (typeof thrown !== "string" || !thrown.includes("not-exists")) {
  throw new Error("tiCheckComponent 当前抛出字符串消息");
}
```

因此调用方**不要依赖默认 `dft` 回退到 `TiUnknown`**：`COM_TYPES.Unknown = "TiUnknown"` 只是字符串常量，源码没有注册 `TiUnknownInfo`。需要兜底时传一个已注册组件的 **kebab 键**（如 `"ti-label"`）或显式规范化名称（`Str.toComType(name)`），更稳妥的是显式处理 `undefined` 或使用 `tiCheckComponent`（并接住字符串异常）。跨库懒代理等封装也不应把正确性建立在 `dft` 回退上。

### 模式、分组与两波加载（`./runtime` 与 `./meta`）

老入口「模块一导入就静态装好 76 个组件」对完全不改代码的老项目是最省心的默认，但也会让只想用少量组件的工程把全部组件 SFC 与首屏无关的重型库静态拉进首屏依赖图。为此在**不改动任何 `comType` 写法、不改变包根默认行为**的前提下，新增了两条独立的纯 ESM 子路径入口：`@site0/tijs/runtime`（按需运行时）与 `@site0/tijs/meta`（纯元数据物料清单）。

```text
  @site0/tijs/meta                    @site0/tijs/runtime（纯 ESM，不静态引用 .vue）
  ┌──────────────────────────┐        ┌───────────────────────────────────────────────┐
  │ COM_TYPE_METAS（76 键纯数据）│       │ tiInitComponents(app?, { mode, lang })        │
  │ tiGetComMeta / mode_map   │        │   ① 未预加载组：写入纯元数据 + 异步壳定义       │
  │ 0 个 .vue 实现引用        │        │   ② 并行 import() 预加载 mode 命中的 group chunk │
  └──────────────────────────┘        │      → 注入真实 SFC 覆盖注册表项                 │
                                      │   ③ 写入核心 i18n 与全部 76 组件 i18n            │
  src/core/registry-store.ts          │   ④ 传了 app 则执行全局组件 install              │
  （纯注册表内核 ALL_TI_COMS +         └───────────────┬───────────────────────────────┘
   安装 / 查询 / i18n API）                             │ 渲染 JSON 中非首屏 comType
          ▲                                             ▼
          │                    GROUP_LOADERS[g] = () => import("./groups/<group>")
          └────────────────────  Vue 异步壳触发整组下载 → 原地升级 .com / .install 为真 SFC
```

三层设计把「分组」「模式」「包根兼容」分开，规则固定：

- **一个组件只属于一个分组**：`COM_GROUPS` 定义 14 个字面量分组（`ComGroup = (typeof COM_GROUPS)[number]`），76 个注册键互斥完备地分属这 14 组（成员表由脚本按各 `*-meta.ts` 的 `group` 字段生成）。组件代码在构建产物里只归属其唯一的 `dist/runtime/groups/<group>.js` chunk，跨组共享依赖由 Rollup 自动提为 `dist/runtime/chunks/*` 共享 chunk。
- **模式只关联分组列表**：`mode_map` 形如 `{ full: [...], site: [...], admin: [...] } satisfies Record<string, readonly ComGroup[]>`（不写宽 `Record` 注解，`ComMode = keyof typeof mode_map` 推导出字面量联合）。内置三个模式：`full`（全部 14 组，默认）、`site`（`basic` + `layout` + `html-content`）、`admin`（`basic`、`layout`、`form-core`、`form-date`、`form-select`、`upload`、`filter`、`data-table`）。
- **两波加载与原地升级**：`tiInitComponents` 先把非首屏组放进注册表的 `defineAsyncComponent` 壳替换为该次模式下的异步包装组件，再并行 `await` 首屏分组加载并把首屏组成员写为真实 SFC（`com` 与 `install` 同步指向 SFC，满足 `info.com` 返回原 SFC 契约，首屏无 loading 闪烁）。JSON 渲染到非首屏 `comType` 时异步壳触发所属分组整组下载；`tiLoadGroup` 无论首次还是命中 Promise 缓存都会把 Map 内该组成员 `.com`/`.install` 原地升级为真实 SFC，后续渲染走纯同步路径。
- **默认 `full` 与包根透明兼容**：不传 `mode` 调 `tiInitComponents()` 即 `full` 全量模式，76 个组件全部变为真实 SFC。包根 `@site0/tijs` 完全不调用 `tiInitComponents` 时也照旧满 76 键、所有 `*Info` 与直接导出保持不变（包根 1359 个类型导出与 584 个运行时导出只增不减）。`mode_map` 也可在构建期通过全局常量映射扩展，运行期可用 `tiRegisterMode(name, groups)` 注册临时自定义模式。

`tiInitComponents` 的完整 `main.ts` 接入示例、`./meta` 查询示例与「勿混引包根组件值」边界说明见 [快速上手](../00.start-here/01-getting-started.md) 的「按模式与分组两波加载（runtime 子路径）」一节。

### `ComRef` 与动态组件配置

公开类型 `ComRef`（`src/_type/core-types.ts`）只有 `comType?: string` 与 `comConf?: Vars | Convertor<Vars, Vars>` 两个字段：

```ts
import type { ComRef } from "@site0/tijs";

const refLabel: ComRef = {
  comType: "TiLabel",
  comConf: { value: "待处理" },
};

// 字段/容器配置里的组件引用沿用 comType + comConf，不使用 type 字段表达组件名
const invalidAsComRefName: Record<string, unknown> = {
  type: "TiLabel", // 这在 ComRef 语义里不是组件名字段
  value: "待处理",
};
void refLabel;
void invalidAsComRefName;
```

注意 `ComRef` 的字段在 TypeScript 中是可选的，「类型可赋值」不等于「宿主能据此选中组件」：要让宿主确定渲染 `TiLabel`，业务上必须给出 `comType`，并把 Props 放进 `comConf`。另外不要把 `ComRef` 当作包根统一动态渲染 API 的唯一形态——表单 `fields` 的完整字段对象、`TiTable` 列对象等各自还有 `FieldComProps` 等交叉字段。

### 组件默认值的进程内覆盖（不是全局 Vue Props 改写）

`tiSetDefaultComPropValue(comType, propName, value)` 与 `tiGetDefaultComPropValue(comType, propName, dft?)` 底层读写 `src/core/_top/ti-env.ts` 的模块级内存对象 `_ENV`（键为 `` `ComDefaultProps-${comType}-${propName}` ``），不写 `localStorage`，且 `comType` 不做 kebab 归一化；读值用 `_.get(_ENV, key) ?? dft`，所以存 `null` 会回退 `dft`，存 `0`/`false` 会保留。

它**不会**修改组件 `withDefaults` 的全局默认值：只有源码里显式调用 `tiGetDefaultComPropValue` 的位置才会读取（当前见 `src/core/time/datetime.ts` 的默认时区回退、`src/lib/input/datetime/use-input-datetime-api.ts` 的时区/`timeMode`/`valueFormat` 默认值、`src/lib/input/num/TiInputNum.vue` 的 `ValueType` 与 `src/lib/_features/use-value-box.ts` 的 `boxProps.value`）。给任意组件任意 Prop 调这个 setter，不会自动改变该组件行为。

## 关键细节

- **类型名归一化只作用于主查询键**：`tiGetComponent("tiButton")`、`"ti-button"`、`"ti.button"` 都经 `_.kebabCase` 落到同一 kebab 键；`dft` 参数与 `tiSetDefaultComPropValue` 的 `comType` 不经过这一步。
- **语言包延迟并入**：组件 `i18n` 不会因为有 `TiComInfo` 或调用 `installTiComponents` 就自动进消息表；由 `updateInstalledComponentsLangs(lang)` 按 `info.name` 的 kebab 前缀并入（与 Vue `app` 安装状态无关，见 [国际化 i18n](04-i18n.md)）。
- **`TiComImpl.events` 来自运行时 `com.emits`**：`TiComImpl` 遍历 `this.com.emits` 把值推入 `events`；`TiComInfo` 类型本身没有 `events` 字段，不要在注册信息里手工维护第二份事件清单。
- **弃用与内部组件仍在注册表**：`TiFilter`、`TiComboFilter`、`TiFilterBar` 仍在 76 键与批量安装中，新代码不要使用；文档只在索引中标注。

## 主要代码入口

- `src/core/registry-store.ts` —— `ALL_TI_COMS`、`_put_com_set`、安装、查询、语言包合并与默认属性环境读写 API 的纯内核实现（不 import 任何 `all-*.ts`）。
- `src/core/ti-coms.ts` —— 老入口转发的 10 个注册表公开函数；`src/core/preload-default-coms.ts` 承载默认 76 键预填函数。
- `src/core/load-mode.ts` 与 `src/core/com-metas.ts` —— `COM_GROUPS`、`mode_map`、`COM_GROUP_MEMBERS` 与纯元数据聚合表。
- `src/runtime/index.ts` —— `tiInitComponents`、`tiLoadGroup`、`tiPreloadComponent`、`tiRegisterMode` 与两波加载原地升级逻辑；`src/meta/index.ts` —— `tiGetComMeta` 等物料查询接口。
- `src/core/_top/ti-com.ts` —— `TiComImpl` 默认值补齐（含 `group ?? "basic"`）、`getProps`/`checkProps` 与 `events` 收集。
- `src/core/_top/ti-env.ts` —— 内存 `_ENV` 与 `getEnv`/`setEnv`。
- `src/_type/core-types.ts` —— `TiComInfo`、`TiComRace`、`TiComExampleModelTarget`、`ComRef` 定义。
- `src/lib/edit/all-edit.ts` 与 `src/lib/edit/rich/prose/ti-edit-rich-prose-index.ts` —— Map 键与 `info.name`/全局名分叉的真实案例。
- `src/lib/input/box3/ti-input-box3-index.ts` —— 本地 `const COM_TYPE = "TiInput"` 描述对象范本。

## 延伸阅读

- **源码入口**：`src/core/ti-coms.ts`、`src/core/registry-store.ts`、`src/core/preload-default-coms.ts`、`src/core/load-mode.ts`、`src/runtime/index.ts`、`src/meta/index.ts`、`src/core/_top/ti-com.ts`、`src/_type/core-types.ts`、`src/lib/input/box3/ti-input-box3-index.ts`
- **相关文档**：[快速上手](../00.start-here/01-getting-started.md)（首次安装顺序、标准字段前置与按模式接入示例）、[事件绑定](03-event-binding.md)（`exampleModel` 与 `events`）、[国际化 i18n](04-i18n.md)（局部语言包前缀规则）、[构建与发布](../101.dev/04-build-and-release.md)（`runtime`/`meta` 分包构建与注册表 Map 隔离策略）
