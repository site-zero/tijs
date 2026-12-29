---
title: 新增一个组件
keywords: [新增组件, 开发流程, TiComInfo, Props, Emitter, 注册表, exampleProps]
status: draft
---

# 新增一个组件

在 TiJS 仓库里新增一个组件，现行主线是：**用 `init-vue` 生成起步骨架 → 在控件内声明本地 `COM_TYPE` 字符串 → 按复杂度补齐 `types` / `vue` / `index` → 只到对应类的 `all-*.ts` 登记映射与再导出 → 构建、非 watch 测试、补文档**。新组件**不再**往 `src/lib/lib-com-types.ts` 的 `COM_TYPES` 里登记类型字符串。

下面的完整骨架以虚构 INPUT 组件为例：组件目录 `src/lib/input/xxx/`，实现前缀 `Xxx`（`Xxx.vue`、`XxxProps`、`XxxInfo`），对外 `comType` 与 Vue 全局标签为 `TiXxx`。三个文件的完整代码均已在安装当前 tarball 的消费工程里通过 `vue-tsc --noEmit`，并实际完成安装器身份断言、`tiPutComponents` 查找、局部 i18n 合并与 DOM 输入事件验证。

## 先认清三条名字（避免前后缀对不上）

| 角色 | 本例取值 | 由什么决定 |
| --- | --- | --- |
| 组件实现文件与类型前缀 | `Xxx`、`XxxProps`、`XxxEmitter`、`XxxInfo` | `init-vue --name Xxx` 生成 `Xxx.vue`、`xxx-types.ts`、`xxx-index.ts` 及这些标识符（与 skill 的 `MyCom` 模式同构） |
| 对外组件类型名 / `info.name` / 全局标签 | `"TiXxx"`（局部常量 `COM_TYPE`） | 手写进 index 的 `const COM_TYPE = "TiXxx"`；`all-input.ts` 映射键写 `TiXxx` |
| kebab 查找键与局部 i18n 前缀 | `ti-xxx`（Map 键）、`ti-xxx-com-name`（i18n key） | Map 键由 `_.kebabCase(映射键)` 得 `ti-xxx`；语言合并前缀用 `_.kebabCase(info.name)` 也是 `ti-xxx-` |

`src/lib/lib-com-types.ts` 的 `COM_TYPES` 是历史常量表，未从包根导出。新组件只在 index 文件内写 `const COM_TYPE = "TiXxx"`（本地实例可对照 `src/lib/input/box3/ti-input-box3-index.ts:6` 的 `const COM_TYPE = "TiInput"`）。只有修改仍依赖 `COM_TYPES` 的旧控件时才保留/维护它。

## 第 1 步：确定 race 并用 `init-vue` 起步（生成前先读风险）

按「产出什么数据、扮演什么角色」选 `race`（见 [组件模型](../10.concepts/01-component-model.md) 与 [组件手册](../30.components/README.md)），本例选 `TiComRace.INPUT` 与目录 `src/lib/input/xxx/`。`TiComRace` 枚举本身在 `src/_type/core-types.ts`，不要修改。

现行规范要求优先用 `init-vue`（见 [组件开发规范](../../skill/write-tijs-com.skill.md) 的「快速创建控件骨架」一节）。当前工作区该生成器位于 `foxdash/tools/init-vue/init-vue.py`，包装脚本为 `foxdash/tools/_bin/init-vue.cmd`。**PATH 可用性因环境而异**：本次准备环境的 Git Bash 里 `which init-vue` 未找到命令（非零退出），但用 Python 直接调脚本生成实测退出码 0。脚本依赖 Python 包 `mako` 与 `inflection`（本机均已安装），且**同名目标文件已存在时直接覆盖**——不要拿它覆盖已有组件目录！只想给已有组件补单个模块时，先确认目标文件名不存在或先生成到临时目录再挑选。

**生成器原样产物不能直接当作可用骨架，改完下面列出的字段再继续：** 用当前模板 `--name Xxx types,vue,index` 实测生成的三文件原样包含以下默认值：

- `xxx-index.ts`：
  - `const COM_TYPE = "Xxx";`（没有 `Ti` 前缀，若你直接用它，后续全局名/Map 键都会变 `"Xxx"`/`"x"` 而不是 `TiXxx`）；
  - **`install` 写成 `app.component(COM_TYPE, XxxInfo);`**——第二参数传的是 Info 元数据对象而非 SFC，这正是已修复过的历史安装缺陷形态，**必须改为 `app.component(COM_TYPE, Xxx)`**；
  - `race: TiComRace.VIEW`、`text: "i18n:xxx-com-name"`（前缀是 `xxx-`，若 `info.name` 改成 `"TiXxx"`，语言合并前缀会变成 `ti-xxx-`，`text` 必须同步改成 `"i18n:ti-xxx-com-name"`）；
  - `defaultProps: ""`、`exampleProps: []`（`getProps()` 会找不到示例返回 `undefined`，`checkProps` 会抛错）；
  - 未 `import XxxProps`，若 `comConf` 写 `{} as XxxProps` 会报 `Cannot find name 'XxxProps'`（`export * from` 只向外转发导出，不在本模块建立局部绑定）。
- `Xxx.vue`：模板默认只是 `<div class="xxx">This is Xxx</div>`；模板顶部**无条件** `import { TiLayoutGrid } from "@site0/tijs"`，即使没生成 `layout` 模块也会有这个未使用 import，要删掉并按需清理。

在 `tijs` 仓库根目录执行脚手架命令（`--dir` 相对当前目录）：

```bash
init-vue --dir src/lib/input/xxx --name Xxx types,vue,index
```

若当前 shell 找不到 `init-vue`，在 `tijs` 仓库与 `foxdash` 同级（`site-zero/` 工作区布局）时改用 Python 直接调用：

```bash
python ../foxdash/tools/init-vue/init-vue.py --dir src/lib/input/xxx --name Xxx types,vue,index
```

`types,vue,index` 模块名用半角逗号分隔，位置参数放在选项前后均可（脚本 `argparse` 按位置参数解析）；`api` / `scss` 等模块在逻辑复杂度确有需要时再追加（模块全集见 skill 表格）。生成后的最低文件集合是：

```text
src/lib/input/xxx/
├── xxx-index.ts     # TiComInfo（本地 COM_TYPE、安装 SFC、示例与导出）
├── xxx-types.ts     # XxxProps / XxxEmitter（按需 XxxApi）
└── Xxx.vue          # 视图模板与事件接线
```

## 第 2 步：写 `xxx-types.ts`（完整可复制骨架）

下面是自包含完整文件。它只交叉引入 `CommonProps` 与 `ReadonlyProps`；如果后续接入选项过滤、字典或值管道等**能力型** Props，再按 `XxxProps` 真实交叉的 feature 类型加入（后续组件文档也必须写出这些实际 prop 名，见 [文档与弃用规则](05-doc-and-deprecation.md)）。

```ts
import type { CommonProps, ReadonlyProps } from "@site0/tijs";

export type XxxProps = CommonProps &
  ReadonlyProps & {
    value?: string;
    placeholder?: string;
  };

export type XxxEmitter = {
  (eventName: "change", payload: { value: string }): void;
};
```

字段说明：`value` 是输入值、`placeholder` 是占位提示（可选，未传时 hook 给 `""`）；`XxxEmitter` 声明唯一事件 `"change"`，载荷为 `{ value: string }`。`CommonProps` 与 `ReadonlyProps` 被 `Xxx.vue` 的 `useReadonly`/`usePlaceholder` 消费，视图根节点是否落 `className/style` 本骨架保持最小未扩展（如要支持需在模板显式绑定 `:class`/`:style`，不能假设继承类型后自动生效）。

## 第 3 步：写视图 `Xxx.vue`（完整可复制骨架）

```xml
<script setup lang="ts">
import { computed } from "vue";
import { usePlaceholder, useReadonly } from "@site0/tijs";
import type { XxxEmitter, XxxProps } from "./xxx-types";

const emit = defineEmits<XxxEmitter>();
const props = withDefaults(defineProps<XxxProps>(), {
  value: "",
  placeholder: "",
  readonly: false,
});

const isReadonly = computed(() => useReadonly(props).isReadonly({}));
const placeholderText = computed(() => usePlaceholder(props));

function onInput(event: Event) {
  const input = event.target as HTMLInputElement;
  emit("change", { value: input.value });
}
</script>

<template>
  <input
    class="xxx"
    :value="props.value"
    :placeholder="placeholderText"
    :readonly="isReadonly"
    @input="onInput" />
</template>
```

要点对照：

- `emit` / `props` 的类型来自 `./xxx-types`，所有 import 都在 `<script setup>` 顶部；这里用 `import type { XxxProps }` 给 SFC 建立局部类型绑定。
- 默认值 `value: ""`、`placeholder: ""`、`readonly: false` 与 `XxxProps` 类型一致；`isReadonly` 与 `placeholderText` 用 `computed` 保持响应式（`usePlaceholder` 的 `autoI18n` 缺省 `true`，输入 `"i18n:..."` 且核心包已装时会翻译）。
- `watch` 等监听若后续需要，放在 `.vue` 里显式注册；API/support 只放状态处理与动作，不把监听藏进 hook（见 `write-tijs-com.skill.md`）。
- 本例根类名 `xxx` 对应实现前缀 `Xxx`（与 skill 中 `MyCom.vue` 用根类 `my-com` 的示例一致），而注册类型名是 `TiXxx`，两者不冲突。`<style lang="scss">` 本骨架不需要就不建空样式文件。

## 第 4 步：写 `xxx-index.ts`（修 H08：显式 import `XxxProps`）

下面这份完整 index **已经修正了脚手架原模板的全部问题**：本地 `COM_TYPE = "TiXxx"`、`race: INPUT`、`text` 前缀与 `info.name` 对齐、`install` 传 SFC `Xxx` 而非 `XxxInfo`、可核对的 `simple` 示例，以及显式导入 `XxxProps`：

```ts
import { App } from "vue";
import { TiComInfo, TiComRace } from "@site0/tijs";
import Xxx from "./Xxx.vue";
import { XxxProps } from "./xxx-types";

const COM_TYPE = "TiXxx";

const en_us = { "com-name": "Xxx input" };
const zh_cn = { "com-name": "Xxx 输入框" };

const XxxInfo: TiComInfo = {
  icon: "fas-edit",
  race: TiComRace.INPUT,
  name: COM_TYPE,
  text: "i18n:ti-xxx-com-name",
  i18n: { en_us, en_uk: en_us, zh_cn, zh_hk: zh_cn },
  com: Xxx,
  install: (app: App) => {
    app.component(COM_TYPE, Xxx);
  },
  defaultProps: "simple",
  exampleProps: [
    {
      name: "simple",
      text: "最小示例",
      comConf: { value: "初始值" } as XxxProps,
    },
  ],
};

export * from "./xxx-types";
export { Xxx, XxxInfo };
```

逐项自检这份骨架为什么能直接编译与运行：

- 顶部的 `import { XxxProps } from "./xxx-types";` 在当前模块建立局部类型绑定，所以下面示例里的 `comConf: { value: "初始值" } as XxxProps` 不会报 TS2304；末尾 `export * from "./xxx-types"` 再把它对外转发，两件事各司其职。
- `info.name` 是 `"TiXxx"`，`updateInstalledComponentsLangs` 生成的前缀就是 `ti-xxx-`，局部包 `com-name` 因此并入为全局键 `ti-xxx-com-name`，与 `text` 的 `"i18n:ti-xxx-com-name"` 完全对上（在 `installTiCoreI18n` 或语言合并未执行前，`text` 未翻译回退也按 i18n 规则走，不影响骨架编译）。
- `install` 中 `app.component(COM_TYPE, Xxx)` 的第二参数与 `com: Xxx` 是同一个 SFC。实测断言 `app.component("TiXxx") === XxxInfo.com`、`tiPutComponents({ TiXxx: XxxInfo })` 后 `tiGetComponent("TiXxx")` 命中，并在合并语言后 `I18n.text(XxxInfo.text)` 得到 `"Xxx 输入框"`。
- `defaultProps: "simple"` 与 `exampleProps[0].name` 一致；`text: "最小示例"` 用普通字符串，不额外依赖某个示例语言 key（核心包虽有 `simple` 键，这里不混用）。

## 第 5 步：在类注册表 `all-input.ts` 登记（不碰 `COM_TYPES`）

打开 `src/lib/input/all-input.ts`，按文件里已有的分组与缩进风格加两处（下面是**差异片段**，请在真实文件中与已有条目合并，不要整文件覆盖）：

```diff
 import { TiComSet } from "../../_type";
+import { XxxInfo } from "./xxx/xxx-index";
 // …保留其余既有 import…

 export default {
+  TiXxx: XxxInfo,
   // …保留其余既有键…
 } as TiComSet;

+export * from "./xxx/xxx-index";
```

注意 `diff` 片段为了说明位置省略了既有行，真实文件不要留下 `// …` 占位注释；最终 `all-input.ts` 中原有的每个 `import`、默认对象键和 `export *` 一行都不能少（可用 `git diff` 核对只新增了本组件的三行及必要排序调整）。默认映射键 `TiXxx` 经 `_.kebabCase` 得到注册表键 `ti-xxx`，与 `info.name` `"TiXxx"`、`install` 的全局组件名 `"TiXxx"` 一致。

- `src/lib/index.ts` 已经 `export * from "./input/all-input"`，**不需要再改 `src/lib/index.ts`**；包根会自动导出 `Xxx`、`XxxInfo` 与 `xxx-types` 导出的类型。
- **不要修改 `src/lib/lib-com-types.ts`**（新组件不进 `COM_TYPES`），**不要把入口改回根 `index.d.ts` 或 `entry: "index.d.ts"`**：包构建入口仍是 `src/index.ts`，类型由构建生成到 `types/`。
- 以上改的是「入库共享组件」。如果是在业务工程里写私有组件，**不要改 TiJS 仓库文件**：在业务 `main.ts` 中直接 `app.component("MyXxx", MyXxx)` / SFC 本地 import，或用包根 `tiPutComponents({ MyXxx: MyInfo })` 加入运行时注册表（私有组件规则见 [组件模型](../10.concepts/01-component-model.md)）。

## 第 6 步：自检、测试与版本/文档同步

按顺序执行并在报告中记录实际命令与退出码：

1. **类型与构建**：在仓库根跑 `npm run build`（内部含 `vue-tsc --noEmit`、Vite 打包、`types/` 声明树与 `dist/sass/` 收尾）。确认 `dist/tijs.es.js` 已刷新后再跑测试，因为 Vitest 的 `test.alias` 把 `@site0/tijs` 指向 `dist/tijs.es.js`。
2. **非 watch 测试**：跑 `./node_modules/.bin/vitest run`（不要裸跑 `npm test`，那是 watch）。新组件建议按领域补测试到 `src/test/input/`（或对应领域目录），DOM 交互测试在首行加 `// @vitest-environment happy-dom` 并参照 `src/test/input/box3.input-race.test.ts` 用 `createApp` + `h` 挂载、在 `afterEach` 里 `app.unmount()` 清理。测试里核对 `tiGetComponent("TiXxx")?.com === Xxx` 与挂载不抛错/无空壳。
3. **版本号**：常规仓库开发中，新增组件属于非琐碎源码/导出变更，按仓库版本规则在同一变更批次把 `package.json` `version` 末位小版本号 +1（满 99 向前一位进位且**不加前导零**，如 `1.10.99 → 1.11.0`），bump 后重新 `npm run build` 刷新内嵌版本。若处于规划者统一 bump 的并行子任务流程，则严格按该任务规则由指定角色递增，执行者不重复 bump（详见 [构建与发布](04-build-and-release.md)）。
4. **文档同步**：按 [文档与弃用规则](05-doc-and-deprecation.md) 与 `write-tijs-doc.skill.md` 第 8 节处理：新增组件参考页到 `doc/reference/30.components/input/`，同步所属类 `README.md` 清单、`INDEX.md`（关键词照抄 front-matter）与 `SOURCEMAP.md`；检查 `TASK-INDEX.md` 是否有读者任务入口，纯内部组件不补公开任务条目时在提交说明写明理由。组件篇须给可运行的 `json` + `xml` 最小例与「控件参数 · 六组」结构，列出本组件实际交叉的**能力型 Props** 入口。

## 延伸阅读

- **源码入口**：`src/lib/input/all-input.ts`（新组件类映射与再导出入口）、`src/lib/input/box3/ti-input-box3-index.ts`（本地 `COM_TYPE` 实例）、`src/lib/action/button/ti-button-index.ts`（最简范本）、`src/lib/input/text/ti-input-text-index.ts`（完整范本）、`src/lib/lib-com-types.ts`（仅旧 `COM_TYPES` 对照，不在新流程修改）
- **相关文档**：[仓库源码布局](01-source-layout.md)（目录组成与 `index.d.ts` 边界）、[文档与弃用规则](05-doc-and-deprecation.md)（作者治理与同步清单）、[组件开发规范](../../skill/write-tijs-com.skill.md)（唯一权威组件代码结构规范）、[构建与发布](04-build-and-release.md)（构建命令与版本进位）、[组件模型](../10.concepts/01-component-model.md)（`TiComInfo` 字段与 `tiPutComponents`）
