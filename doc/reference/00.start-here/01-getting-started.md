---
title: 快速上手
keywords: [快速上手, getting started, 安装, install, main.ts, 引导, TiLabel, 第一个组件, ti-demo]
status: draft
---

# 快速上手

从零把 TiJS 接进一个 Vue 3 + Vite 工程，最稳的顺序是：**先确认拿到的是含入口与 Sass 修复的包，跑通最小 `TiLabel`，再按是否使用标准字段/列补初始化**。最小 `TiLabel` 不需要标准字段与标准列初始化，也不必先弄懂整个字典机制。

## 先选范围与包来源（操作前必读）

| 你的目标 | 需要的组件链 | 需要的标准字段/列初始化 |
| --- | --- | --- |
| 只跑通第一个展示标签（全局 `<TiLabel>`） | 核心语言包 + `installTiComponents` + 组件语言合并 + 样式 | 不需要 |
| 只引入一个组件、不注册全局标签 | 在 SFC 本地 `import { TiLabel }` + 样式（i18n 按所用文案需要引入） | 不需要 |
| `TiForm` / `TiGridFields` 使用标准字段键/元组引用（如 `#INPUT`） | 上面的基础链 + `init_ti_std_fields()`（启动时一次） | 只需 `fields` 引用时不必调 `init_ti_std_columns()` |
| `TiTable` 的 `columns` 使用标准列键/元组引用（如 `#LABEL`） | 上面的基础链 + `init_ti_std_columns()`（启动时一次） | 只需 `columns` 引用时不必调 `init_ti_std_fields()` |

**不要把公共 npm registry 的 `@site0/tijs` 当作本仓库当前版本。** 2026-12-29 只读执行 `npm view @site0/tijs version` 返回 `1.1.0`（退出码 0），当前仓库版本以 `package.json` 的 `version` 字段为准；本仓库的包入口修复已在本地构建打包产物中验证，尚未 `npm publish`。下面示例明确使用**从当前仓库构建并打包的本地 npm tarball** 验证，且均通过 `vue-tsc --noEmit`、只含 `plugins: [vue()]` 的默认 Vite 5 `vite build` 与 DOM 挂载检查。

`ti-demo`、`bunya`、`wn-hub` 等本工作区内部工程当前通过 Yarn link 让 `node_modules/@site0/tijs` 指向本地 `tijs` 检出，并 import `@site0/tijs` 包根与 `@site0/tijs/sass/_all.scss`。采用这种 link 方式时，链接目标是哪个检出、该检出是否先跑过 `npm run build` 决定了 `dist/` 与 `types/` 是否存在；修改 `tijs` 源码后必须重新 `npm run build` 再让消费方构建。仓库内部源码自引用则直接走源码模式（`tsconfig.json` 的 `paths` 与 `vite.config.ts` 的精确 alias 指向 `src/index.ts`），不要与消费工程模式混淆。

## 安装（本地已修复 tarball）

前提：消费工程已是可运行的 Vue `3.5` + Vite 5 工程（具备 `vite`、`@vitejs/plugin-vue`、TypeScript 与 `vue-tsc`）。

**第 1 步：在 `tijs` 仓库根目录构建并打包。** 把 tarball 输出到仓库外的同级目录 `../tijs-pack`（不要在仓库根留 `.tgz`）：

```bash
mkdir -p ../tijs-pack
npm run build
npm pack --ignore-scripts --pack-destination ../tijs-pack
```

产物文件名是 `site0-tijs-<version>.tgz`（`<version>` 取仓库根 `package.json` 的 `version` 字段，由 `npm pack` 自动按当前版本生成）；版本变动后无需改文档，下面用 shell 自动取目录中的 tarball 路径安装（若该目录留有多个历史 tarball，先清理只留本次产物）。

**第 2 步：在消费工程目录安装该 tarball 和 Sass 编译器。** 假设消费工程与 `tijs-pack` 同在上一级目录下（即相对路径 `../tijs-pack/...` 可达）：

```bash
TIJS_TGZ=$(ls -1 ../tijs-pack/site0-tijs-*.tgz | head -n 1)
npm install "$TIJS_TGZ"
npm install -D sass
```

`vue` 在包 `dependencies` 中固定为 `3.5.21`（不是 `peerDependencies`），库构建 `external` 为 `["vue"]`（不打进产物）。请确认业务工程自己也使用 Vue `3.5` 且最终只有一份 Vue 实例生效，避免双实例响应式异常。

## 引入样式：两行 SCSS + 预编译组件 CSS

当前发布的 Sass 树只包含全局样式源（`_all.scss`、`app.scss` 等 12 个生成/镜像 SCSS），**不包含各组件 SFC 的私有 SCSS**；组件 SFC 的编译后 CSS 被库构建抽取到包内 `dist/style.css`，而库运行时 JS 不会自动 import 这个 CSS 文件。实测只写两行 `@use` 构建出的 CSS 约 26.5 KB，含 `:root` 变量但不含 `.ti-label`；同时引入预编译 `style.css` 后约 217 KB，全局变量与组件规则都齐全。

在业务工程创建 `src/style.scss`，保留下面两行公开入口（先声明全局变量与基础样式）：

```scss
@use "@site0/tijs/sass/_all.scss" as *;
@use "@site0/tijs/sass/app.scss";
```

随后在 `main.ts` 中**先 import `./style.scss`，再 import `@site0/tijs/style.css`**（见下面完整 `main.ts` 顺序）。`_all.scss` 提供编译期变量、mixin 与 `SZ()` 等函数，`app.scss` 提供默认亮色 + 宽松尺度 `:root` 变量和全局基础规则，`@site0/tijs/style.css` 提供组件规则。主题与密度类名细节见 [样式体系](../10.concepts/05-style-system.md)；`tight` 当前是空 mixin，紧凑密度不要当作已生效能力。

## 最小闭环：`TiLabel`（无需标准字段/列）

把下面内容原样写入 `src/main.ts`：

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

把下面内容原样写入 `src/App.vue`：

```xml
<template>
  <TiLabel value="待处理" />
</template>
```

`index.html` 使用 Vite 标准的 `<div id="app"></div>` 和 `<script type="module" src="/src/main.ts"></script>` 后，在消费工程根目录运行 `npx vue-tsc --noEmit`（或本地 `vue-tsc --noEmit`）和 `npx vite build`（或 `npm run build`）均可通过，页面显示 `待处理`。本套代码已在安装上述 tarball 的干净消费工程实测：两条检查命令退出码均为 0，DOM 文本为 `待处理`，0 运行错误、0 Vue 警告。

代码里几个值的来历：

- `lang: I18nLang = "zh_cn"`：`I18nLang` 是 `"en_us" | "en_uk" | "zh_cn" | "zh_hk"`；`installTiCoreI18n` / `updateInstalledComponentsLangs` 的形参类型是 `string`，内部经 `I18n.toLangKey` 归一化，所以也可以直接传 `"zh-cn"`。
- `installTiCoreI18n(lang)`：把当前语言的核心消息并入全局消息表（含 `nil`、`simple` 等公共 key）。`TiLabel` 显示普通字面量 `"待处理"` 不依赖翻译命中，但其他组件和占位文案常用到核心包，所以最小引导先装上。
- `installTiComponents(app)`：遍历 `ALL_TI_COMS` 当前 76 个条目并执行 `app.use(com.install)`，把对应 SFC 注册为 Vue 全局组件（如 `TiLabel`）。它包含 72 个有参考文档的常规组件，也包含 3 个待删除组件和 `BatchFormName`。
- `updateInstalledComponentsLangs(lang)`：遍历全局注册表，把各组件 `i18n[langKey]` 按 `<kebab-case info.name>-` 前缀并入消息表。**它读的是注册表，不读 Vue app 安装状态**；放在 `installTiComponents` 后只是便于阅读，并非源码硬约束。若用 `tiPutComponents` 追加自定义组件且希望本次合并包含它的文案，要在本次 `updateInstalledComponentsLangs` 前调用；若希望该组件也被本次 `installTiComponents` 批量安装，要在它之前调用。

### 变体：本地引入 `TiLabel`，不批量注册全局组件

只想用少量组件时，可以不执行 `installTiComponents`。此时 `main.ts` 只剩创建应用与挂载（`src/style.scss` 内容不变）：

```ts
import { createApp } from "vue";
import App from "./App.vue";
import "./style.scss";
import "@site0/tijs/style.css";

createApp(App).mount("#app");
```

`App.vue` 显式导入 SFC（本地导入组件标签由 Vue 编译解析，不依赖全局标签注册）：

```xml
<script setup lang="ts">
import { TiLabel } from "@site0/tijs";
</script>

<template>
  <TiLabel value="本地导入" />
</template>
```

该变体同样通过 `vue-tsc --noEmit`、默认 Vite 构建与 DOM 挂载验证（文本为 `本地导入`、0 错误/警告）。注意本地导入 `TiLabel` 时若传 `i18n:` 文案且需要翻译，仍需在应用侧安装核心/组件语言包。

## 按需扩展：标准字段表单闭环（Form / Table 前置）

当 `TiForm` / `TiGridFields` 的 `fields` 里出现**字符串键或 `[键, 覆盖]` 元组**（如 `#INPUT`、`obj.nm`），它们会从默认字段集 `useObjFields()` 查找定义；未初始化时 `getField` 找不到键会 `console.error` 并抛字符串 `Fail to found field ['...']`。`TiTable` 的 `columns` 中字符串/元组引用同理查默认列集，未初始化或键名错误时 `getColumn` 抛字符串 `Fail to found column ['...']`。完整对象形式的字段/列自带定义，不查这两张默认表，不需要标准初始化。

最小标准字段表单只需要在最小 `main.ts` 中增加 `init_ti_std_fields` 并在渲染前调用一次（`init_ti_std_columns` 留给使用标准列引用的表格）：

```ts
import { createApp } from "vue";
import {
  init_ti_std_fields,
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
init_ti_std_fields();
const app = createApp(App);
installTiComponents(app);
updateInstalledComponentsLangs(lang);
app.mount("#app");
```

对应的 `src/App.vue`（字段与数据按一个值映射）：

```xml
<script setup lang="ts">
import { reactive } from "vue";
import type { FieldRefer } from "@site0/tijs";

const data = reactive({ title: "初始文本" });
const fields: FieldRefer[] = [["#INPUT", { name: "title", title: "标题" }]];
</script>

<template>
  <TiForm :data="data" :fields="fields" />
</template>
```

这段示例在消费工程中实测渲染出 1 个文本输入框，标题文本为 `标题`、输入初值为 `初始文本`，0 错误、0 警告，`vue-tsc --noEmit` 与默认 Vite `vite build` 均退出码 0。

逐字段看懂它：

- `fields` 类型是 `FieldRefer[]`；每个 `FieldRefer` 可以是完整字段对象、`FieldInfo` 元组 `[key, override]` 或字符串 `key`。
- 元组首项 `"#INPUT"` 是 `init_ti_std_fields()` 登记的标准输入字段键，其预置 `comType` 为 `"TiInput"`。
- 元组第二项 `{ name: "title", title: "标题" }` 覆盖字段名与标题：`name: "title"` 让控件从 `data.title` 读写值，`title: "标题"` 是标签文本。`getFieldBy` 用元组覆盖合并字段定义，但 **`name` 会决定从 `data` 哪个键取值**，所以 `data` 里要有对应属性。
- `TiForm` 的 `data` 是初始输入数据；本例只验证标准字段注册与首屏渲染，不暗示 `:data` 会自动完成所有业务保存/回写语义。提交、增量事件与 `changeMode` 等见 [TiForm](../30.components/shelf/ti-form.md) 与 [use-field-change](../40.features/field/use-field-change.md)。
- 若同时用标准表格列，再单独调用一次 `init_ti_std_columns()` 即可；它只写 `useObjColumns()` 默认列集，与 `init_ti_std_fields()` 写的默认字段集互不依赖，两者无先后顺序要求。标准列中 `obj.nm-title-icon` 预置了 `comType: "WnObjThumb"`（来自 ti-walnut，不是 TiJS 内置组件），纯 TiJS 应用不要把这类跨库列键当作首屏最小验证项。

**初始化次数与幂等边界（重要）**：库不会自动调用这两个函数，但调用它们也不是无告警幂等。`init_ti_std_fields` 内部走 `setField`（即 `addField`），`init_ti_std_columns` 走 `addColumn`：同名键已存在时都会 `console.warn`（第二次全量调用实测分别产生 **37 条字段警告与 37 条列警告**），随后用新定义 **覆盖** `Map` 中同键旧值。在首次初始化之后手工覆盖过某个标准键再调 init，也会被 init 的预置定义盖回（实测自定义 `#INPUT` 被恢复为 `TiInput`）。因此应在应用启动时调用一次，自定义字段/列用独立键或每次通过 `fields`/`columns` 覆盖，不要靠重复调 init「刷新」。

标准字段/列构造器与查找 API 的完整说明见 [field 字段集与标准字段](../40.features/field/field-overview.md)。

## `ComRef`：schema / 动态引用不是裸 `comConf`

模板标签 `<TiLabel value="待处理" />` 与一份配置对象不能直接划等号：`{ "value": "待处理" }` 只是控件的 `comConf`（Props 配置），本身没有「用哪个组件」的身份。公开类型 `ComRef` 使用 `comType` 与 `comConf` 两个字段（类型上均为可选，`comConf` 还接受转换函数）：

```json
{
  "comType": "TiLabel",
  "comConf": {
    "value": "待处理"
  }
}
```

- `comType: "TiLabel"` 指定控件类型名；不要写成 `type`（`type` 是 `LabelProps` 等控件内部的颜色/逻辑类型 Prop，若写它也应放在 `comConf` 里，例如 `"comConf": { "value": "待处理", "type": "info" }`）。
- `comConf` 才是传给该组件的 Props 对象。
- `ComRef` 是字段、弹窗等配置链使用的组件引用形状；拿到一份 `ComRef` 后仍由对应宿主渲染器或 `useFieldCom` / 组件查找链去渲染，不是浏览器或 Vue 原生认识的格式。机制见 [组件模型](../10.concepts/01-component-model.md)。

## 按模式与分组两波加载（runtime 子路径）

如果不希望默认一次性把全部 76 个组件的代码都拉进首屏，但仍想只在 JSON 里写 `comType` 字符串就能装配界面，可以改用包内的按需运行时入口 `@site0/tijs/runtime`。**原有老项目不改 `main.ts` 时完全不用看这一节**：包根 `@site0/tijs` 默认就是全量模式，行为保持不变。

`@site0/tijs/runtime` 的工作分两步：

1. `main.ts` 在 `app.mount` 前 `await tiInitComponents(app, { mode, lang })`。它按模式把命中的首屏分组并行 `import()` 拉进来，注入**真实 SFC**（挂载时同步渲染，没有 loading 闪烁，`.com` 就是原组件 SFC）；未命中的分组先在注册表放异步包装壳，并一次性注入核心 i18n 与全部 76 个组件的 i18n；传入了 `app` 时还会顺手完成全部全局组件注册，不需要再调 `installTiComponents`。
2. 之后界面（模板 `<component :is>`、全局标签、或 schema 渲染器用 `tiGetComponent(comType).com`）一旦实际渲染到非首屏组件，Vue 异步组件机制会自动下载该组件所属的**整个分组** chunk；同组其他组件随后立即可用。下载完成后注册表中的 `.com` 会被原地升级为真实 SFC，后续再次渲染直接走同步路径。

组件分组由 `COM_GROUPS` 定义（14 个字面量分组），`mode` 与分组的对应关系来自全局映射表 `mode_map`（`ComMode = keyof typeof mode_map`）：

| 内置 `mode` | 关联的 `group` 列表 | 首屏组件数（全库 76 键） |
| --- | --- | --- |
| `'full'`（默认） | 全部 14 个分组（下表全部） | 76 |
| `'site'`（展示网站模式） | `basic`、`layout`、`html-content` | 25 |
| `'admin'`（管理后台模式） | `basic`、`layout`、`form-core`、`form-date`、`form-select`、`upload`、`filter`、`data-table` | 60 |

14 个分组各包含哪些组件由 `COM_GROUP_MEMBERS` 精确给出（可用 `import { COM_GROUP_MEMBERS } from "@site0/tijs/runtime"` 现查），一句话概括：`basic`（12 个：按钮、图标、标签、标签组、面包屑、提示牌等基础小片）、`layout`（7 个：网格布局、标签页、侧栏、墙贴等容器）、`html-content`（6 个：HTML 片段/页面、iframe、图片、缩略图、瀑布流）、`form-core`（18 个：表单与常用文本/数值/勾选类输入）、`form-date`（4 个日期时间输入）、`form-select`（8 个下拉/选择类输入）、`upload`（2 个上传组件）、`filter`（5 个筛选/排序/分页）、`data-table`（4 个表格/树/列表视图），其余 `schedule`（3）、`form-advanced`（4）、`rich-edit`（1，即 `TiEditRich` 富文本）、`code-edit`（1，`TiCodeEditor`）、`map`（1，`TiLbsMap` 地图）不在 `site` 或 `admin` 的首屏组里，按需触发整组加载。

`src/main.ts`（按需网站模式；`src/style.scss` 与样式顺序同前节）：

```ts
import { createApp } from "vue";
import { tiInitComponents } from "@site0/tijs/runtime";
import App from "./App.vue";
import "./style.scss";
import "@site0/tijs/style.css";

async function bootstrap() {
  const app = createApp(App);
  // mode 可省略，默认是 'full'；这里显式指定 'site'，lang 默认 'zh-cn'
  await tiInitComponents(app, { mode: "site", lang: "zh-cn" });
  app.mount("#app");
}

void bootstrap();
```

`src/App.vue` 里照常混用首屏组件与非首屏组件——非首屏的 `<TiInputDate />` 无需你手动注册或 `import`，渲染时自动加载 `form-date` 分组：

```xml
<template>
  <TiLabel value="首屏标签（site 首屏同步渲染）" />
  <TiInputDate />
</template>
```

进阶 API 与纯物料入口：

- **扩展自定义模式**：`tiRegisterMode(name: string, groups: readonly ComGroup[])` 注册自定义分组组合，之后直接 `await tiInitComponents({ mode: "my-mode" })` 使用（`TiInitOptions.mode` 类型为 `ComMode | (string & {})`，自定义字符串可正常通过类型检查）：`tiRegisterMode("my-mode", ["basic", "layout"])` 注册后，`mode: "my-mode"` 的首屏预加载分组就是 `basic` 与 `layout`。
- **预热某个组件所属分组**：`await tiPreloadComponent("TiInputDate")`（兼容 `"ti-input-date"` kebab 写法）会立即拉取该组件所在分组并返回真实 SFC，同时把注册表内该项升级为真身，适合在 hover/路由预取时提前预热。
- **纯元数据物料面板（`@site0/tijs/meta`）**：给未来的「交互式 JSON 装配编辑器」用——`COM_TYPE_METAS` 以 76 个注册键索引全部组件的 `icon`/`text`/`i18n`/`exampleProps`/`group` 等纯数据，`tiGetComMeta(comType)` 按名字查询（兼容 kebab-case），`mode_map`/`COM_GROUPS`/`COM_GROUP_MEMBERS` 也可直接读取。该入口产物**不含任何 `.vue` 实现代码**，物料面板只看不挂载组件时不用下载组件运行时。

**按模式加载的使用边界（重要，避免把按需组件重新静态拉回首屏）：**

- **组件与注册表 API 从同一入口取**：走 `@site0/tijs/runtime` 时，组件装配和 `tiGetComponent`/`tiPutComponents` 等从该子路径引入，**不要再从包根 `@site0/tijs` 静态 `import` 组件或 `*Info`**——包根自带全量 76 键预填引用链，静态引入根入口会把全部组件 chunk 重新链接进首屏。
- **老项目与 Walnut 系应用**：依赖 `ti-walnut` 或存量业务代码大量从包根静态导入组件/工具时，直接保留包根默认全量模式即可（零修改、行为不变）；若强行混用 `tiInitComponents({ mode: "site" })` 与包根静态组件引用，代码仍会被包根静态链拉进构建产物，且非首屏组 `.com` 会变成异步壳。未来若要这类大型混合工程进一步压缩首屏，需逐步收敛对包根的静态组件引用。
- **JSON schema 配置写法不变**：`comType` 仍写 `"TiLabel"`、`"TiEditRich"` 等原字符串，`comConf` 字段与默认值完全不变；样式本期仍是全量 `@site0/tijs/style.css`（约 20 KB gzip），未按组分拆 CSS。

## 跑通后读什么

- **先读概念篇按需补课**：[组件模型](../10.concepts/01-component-model.md)（注册表键、`dft` 回退现状）、[共享 Props](../10.concepts/02-common-props.md)、[事件绑定](../10.concepts/03-event-binding.md)、[国际化 i18n](../10.concepts/04-i18n.md)、[样式体系](../10.concepts/05-style-system.md)、[字典模型](../10.concepts/06-dict-model.md)。
- **查工具 API**：[`20.core-utils/`](../20.core-utils/README.md)——`Str`、`I18n`、`DateTime`、`Dicts`、`Net`、`Num` 等。
- **查组件用法**：[`30.components/`](../30.components/README.md)——72 篇常规组件文档按六类归档（另有 3 个待删除组件不建使用教程）。
- **复用钩子**：[`40.features/`](../40.features/README.md)。
- **参与仓库开发**：[开发规范](../101.dev/README.md)。

## 本地浏览内置示例（`ti-demo`）

想一次浏览所有组件的内置示例，可运行同体系演示工程 `ti-demo`（[仓库地址](https://github.com/site-zero/ti-demo)，它自身采用本地源码/Yarn link 方式消费 TiJS）：

```bash
# 在 ti-demo 工程目录（确认依赖已就绪后）
yarn dev
```

启动后按终端提示访问地址（Vite 默认从 `http://localhost:5173` 起，端口占用时会递增），hash 路由形参为 `/:comType?/:example?`：例如 `/#/TiLabel` 打开 `TiLabel` 的第一个示例，`/#/TiLabel/simple` 指定 `simple` 示例名。`ti-demo` 的 `src/main.ts` 采用「业务自定义组件与 i18n → core i18n → std fields/columns → createApp → installTiComponents → updateInstalledComponentsLangs」的完整引导顺序，与本页按最小任务拆开的入口不冲突。

## 延伸阅读

- **源码入口**：包导出聚合 `src/core/ti-exports.ts`；组件注册表 `src/core/ti-coms.ts` 与 `src/core/registry-store.ts`（`installTiComponents` / `tiPutComponents` / `tiGetComponent`）；按需运行时 `src/runtime/index.ts` 与纯元数据入口 `src/meta/index.ts`；加载模式与分组 `src/core/load-mode.ts`；标准字段与列初始化 `src/lib/_features/field/init-ti-std-fields.ts`、`src/lib/_features/field/init-ti-std-columns.ts`；组件引用类型 `src/_type/core-types.ts`
- **相关文档**：[分区导览](README.md)；[TiLabel 标签](../30.components/tile/ti-label.md)；[组件模型](../10.concepts/01-component-model.md)、[国际化 i18n](../10.concepts/04-i18n.md)、[样式体系](../10.concepts/05-style-system.md)、[构建与发布](../101.dev/04-build-and-release.md)
