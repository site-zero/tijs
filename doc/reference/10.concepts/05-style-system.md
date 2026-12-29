---
title: 样式体系
keywords: [样式, SCSS, CSS变量, 主题, light, dark, comfy, tight, mixin, liveStyle, CssUtils]
status: draft
---

# 样式体系

## 要解决的问题

这套组件如果各自写死颜色、圆角、间距、字号，亮暗主题切换、密度调整都会变成灾难。TiJS 把颜色、尺度和布局抽成 CSS 变量与 SCSS mixin；但在接入 npm 包前，先要区分两类已发布的样式产物，否则只写了 Sass 入口会出现「CSS 编译成功，组件却裸奔」：

- **全局样式源**：`app.scss` 与 `_all.scss`（变量、mixin、基础标签样式与 `:root` 变量），构建时镜像发布到 `dist/sass/`。
- **组件 SFC 规则**：各组件 `<style lang="scss">` 编译后由库构建抽取成单个 `dist/style.css`（包子路径 `@site0/tijs/style.css`），**发布包运行时 JS 不会自动 import 它**。

## 解决思路

### 标准接入：全局 SCSS 两行 + 组件预编译 `style.css`

业务项目的 `src/style.scss` 保留两行公开 Sass 入口：

```scss
@use "@site0/tijs/sass/_all.scss" as *;
@use "@site0/tijs/sass/app.scss";
```

- `_all.scss` 只 `@forward` 内部的 `_mixins.scss`，提供编译期可用的 mixin、变量与函数，本身不产生组件 CSS 规则。
- `app.scss` 依次 `@use` 颜色主题、尺度档位与功能类，在 `:root` 上装配默认的**亮色 + 宽松（comfy）**变量，并定义全局基础排版、滚动条、链接、表单控件等规则。

两行 `@use` 只生成上述全局部分（在当前工作区实测默认 Vite 5 `vite build` 产物约 **26.5 KB**，含 `:root` 变量但**不含 `.ti-label`**）。组件规则来自包内 `dist/style.css`（当前约 **190.9 KB**，含 `.ti-label` 等组件规则但**不含 `:root` 全局变量定义**）。因此在消费工程的 `main.ts` 中应**先引入全局样式，再引入组件预编译样式**：

```text
// main.ts 中的样式引入顺序（保持 ./style.scss 在 @site0/tijs/style.css 之前）
import "./style.scss";
import "@site0/tijs/style.css";
```

这两行 import 放在已有 `main.ts` 中即可（完整可独立编译运行的 `main.ts` 见 [快速上手](../00.start-here/01-getting-started.md)，顺序与本片段一致）。实测两行 SCSS + `style.css` 一起经默认 Vite 构建输出约 **217.4 KB** CSS，`:root` 变量与 `.ti-label` 组件规则同时存在。消费工程若使用 SCSS 入口，需在自身 `devDependencies` 安装 `sass`（它不在 `@site0/tijs` 的运行时 `dependencies` 中）；库运行时 `dependencies` 里固定的是 `vue: "3.5.21"` 及其他三方包。

这两个公开 SCSS 子路径在 `package.json` 中映射到包内 `dist/sass/_all.scss` 与 `dist/sass/app.scss`。构建把 `src/assets/style/` 的 11 个 `.scss` 原样镜像到 `dist/sass/`，再生成组合文件 `dist/sass/style.scss`（共 12 个 SCSS），因此颜色、尺度、功能类等内部相对 `@use` 依赖在 npm 安装包内闭合。**注意 `dist/sass/style.scss`（及导出键 `@site0/tijs/style.scss`）也只是 `_all.scss` + `app.scss` 的全局组合，并不包含组件 SFC CSS；不要把它与 `@site0/tijs/style.css` 混为一个东西。**

### 分层结构与当前生效范围

```text
业务样式：
  ./style.scss（@use _all + @use app）  → :root 全局变量 + 基础规则 + 编译期 mixin/函数
  @site0/tijs/style.css（预编译产物）    → 组件 SFC 样式规则（无 :root 变量定义）

app.scss 内装配：
 ├── color/light.scss   use_color_theme_light   亮色变量集合（:root 默认）
 ├── color/dark.scss    use_color_theme_dark    暗色变量集合
 ├── measure/comfy.scss use_measure_comfy       宽松尺度（:root 默认）
 ├── measure/tight.scss use_measure_tight       空 mixin！html.tight 当前无变量覆盖
 └── feature/*.scss     通用功能类（前缀框、路障、过渡、彩色文字）

html.dark            → @include use_color_theme_dark（当前有效）
html.auto-color-mode → 按 prefers-color-scheme 选择暗色（当前有效）
html.tight           → mixin 体为空（预留档位，切类名不会变紧凑）
```

### 颜色变量

颜色按「区域 + 状态」命名，统一前缀 `--ti-color-`：

- **区域色**：`sky / foot / chute / body / card / menu / bar / tab / box`，每个区域配套 `-f`（前景文字色）。
- **状态色**：`primary / secondary / success / warn / info / danger / track / disable / star / nil / text / number / tip` 等，每个状态有分档：
  - 无后缀：主色；
  - `-b`：边框/亮一档；
  - `-r`：浅一档背景（反色文字用）。
- **遮罩**：`mask-heavy / bushy / thin / weak`，按不透明度分级。
- **边框**：`border-shallow / thin / weak / dark`；**链接**：`link / link-hover`。

组件规则引用 `var(--ti-color-...)` 等变量，变量值由全局 `app.scss`（或自定义 `:root` 规则）提供。只引入 `style.css` 而没有 `:root` 变量定义时，组件里的 `var(...)` 会缺少有效取值，所以上面两者缺一不可（除非你自己提供了一套完整的同名 CSS 变量定义）。

### 尺度变量

尺度分组成 `--ti-measure-*`、`--ti-gap-*`、`--ti-box-pad-*`、`--ti-iconsz-*`、`--ti-fontsz-*`，每组按 `t / s / m / b / h`（极小/小/中/大/超大）分级：

- **圆角**：`--ti-measure-r-h / b / m / s / t / none`。
- **控件盒**：`--ti-measure-box-pad`、`--ti-measure-box-height`、`--ti-measure-box-icon`。
- **间距**：`--ti-gap-t / s / m / b / h`；**内边距**：`--ti-box-pad-t / s / m / b / h`。
- **图标尺寸**：`--ti-iconsz-t / s / m / b / h`；**字号**：`--ti-fontsz-t / s / m / b / h` 以及页面、表单、标签、表头专用字号。

### 通用 mixin 与函数

`_mixins.scss` 提供组件或业务 SCSS 里 `@include` / `@function` 使用的能力：

- **尺度函数**：`SZ($sz)` 把数值换算为像素（在业务样式里 `@use .../_all.scss as *` 后可直接用 `SZ(2)`）。
- **弹性布局**：`flex`、`flex-center`、`flex-full`、`flex-align`、`flex-align-nowrap`、`flex-align-v` 等。
- **字体**：`font`、`font-nice`、`font-fixed`、`font-sizes`。
- **定位**：`pos`、`pos-abs`、`pos-fixed`、`pos-abs-full`、`pos-fixed-full`。
- **颜色盒**：`color-box($name)`、`color-box-r($name)`、`button($name)`、`colorized()`。
- **分级属性批量生成**：`aspect_fontsize / aspect_gap / aspect_pad / aspect_radius / aspect_color` 系列，按 `t/s/m/b/h` 输出类名。
- **层级常量**：`$z-above / $z-cover / $z-over / $z-mask / $z-menu / $z-top`。

下面示例演示业务 SCSS 如何使用 `_all.scss` 的函数与 mixin（可独立编译）：

```scss
@use "@site0/tijs/sass/_all.scss" as *;

.demo-panel {
  padding: SZ(2);
  @include flex-align-nowrap;
}
```

### 功能类（`feature/`）

- **`prefix-suffix-box.scss`** —— 前后缀输入框的 grid 布局，配合 `has-prefix`、`no-suffix` 等状态类切换列模板。
- **`roadblock.scss`** —— 占位/加载路障容器与图标、文字分区。
- **`transition.scss`** —— 过渡类规则。
- **`colorized.scss`** —— `color-as-*` 等文字色工具类。

### 组件内样式与 JS 侧样式合并

在 **TiJS 本仓库源码内**编写组件或测试 SFC 时，`<style lang="scss">` 也按源码路径 `@use` `_all.scss`（仓库自身组件常见相对路径 `@use "./ti-xxx.scss"` 并在 SCSS 内 `@use` `_all`，外部源码模式见下）。外部业务工程在自己的 SFC `<style lang="scss" scoped>` 中可使用包子路径：

```scss
@use "@site0/tijs/sass/_all.scss" as *;

.my-box {
  padding: SZ(4);
}
```

JS 侧的类名与内联样式合并使用 `CssUtils`（`src/core/web/web-css-utils.ts`）：

- **`CssUtils.mergeClassName(...)`** —— 合并静态字符串、类名对象与 `className` 参数（不是自动合并任意组件内部状态，调用方传入什么才合并什么）。
- **`CssUtils.toStyle(style)`** —— 把 `style` 配置规范化为样式对象。

`TiComInfo.liveStyle` 是注册表/Playground 演示区施加在演示容器上的默认样式，不影响组件自身的样式定义。

## 关键细节

- **`app.scss` 在业务全局样式中引入一次即可**：全局基础规则与 `:root` 变量只需装配一次；上面两行 `@use` 因模块只加载一次语义不会重复输出规则，但仍不要把组合 `style.scss` 在多处重复 `@use`。
- **`tight` 当前为空覆盖**：`src/assets/style/measure/tight.scss` 中 `use_measure_tight` 是空 mixin，`html.tight` 不会输出紧凑尺度变量；当前有效的主题类是 `dark` 与 `auto-color-mode`。切换暗色/亮色也只是改 `<html>` class，组件 CSS 变量随之取新值，不需要重新调 `installTiComponents`。
- **分级 Props 与 CSS 变量映射**：像 `boxFontSize / boxPadding / boxRadius` 等 Prop 在支持它们的组件里映射到 `--ti-fontsz-* / --ti-box-pad-* / --ti-measure-r-*` 变量；但 Prop 是否被某组件消费仍查该组件实现。
- **样式覆盖顺序**：本页推荐 `style.scss` 在前、`@site0/tijs/style.css` 在后，使组件规则在文档顺序上位于全局基础规则之后；业务自定义覆盖样式放在其后并按选择器优先级编写，不要靠到处 `!important` 压盖。

### 可用的兼容样式子路径（均已映射到包内 `dist/sass/` 或 `dist/style.css`）

- `@use "@site0/tijs/style.scss";` → `dist/sass/style.scss`（组合 `_all.scss` + `app.scss`，仍只是全局样式源，不含组件规则）。该键早期曾因笔误指向不存在的 `./srsc/style.scss`，现已修复到真实可编译文件。
- `@use "@site0/tijs/scss" as *;` → `dist/sass/_all.scss`（历史子路径，已恢复）。
- 单个主题或尺度子文件可用 `@site0/tijs/sass/...` 通配路径，如 `@site0/tijs/sass/color/dark.scss`（例如 `html.dark { @include dark.use_color_theme_dark; }`）。
- 旧源码样式子路径 `@site0/tijs/src/assets/style/...` 同样映射到 `dist/sass/` 下对应文件；**但 `@site0/tijs/src/...` 的 `.ts` 原始源码深路径从未进 npm tarball**，不要因为样式路径兼容就推断源码 `.ts` 也可从包深路径导入。

## 主要代码入口

- `src/assets/style/app.scss` —— 全局变量、主题与尺度装配入口（不含组件私有 SCSS）。
- `src/assets/style/_all.scss`、`_mixins.scss` —— mixin 与函数集合。
- `src/assets/style/color/light.scss`、`color/dark.scss` —— 两套颜色主题。
- `src/assets/style/measure/comfy.scss`、`measure/tight.scss` —— 宽松与紧凑尺度 mixin（后者为空）。
- `src/assets/style/feature/` —— 通用功能类。
- `src/style.scss` —— 仓库源码样式入口（对应全局 `_all` + `app`）。
- `scripts/finalize-dist.mjs` —— 生成 `dist/sass/style.scss` 并镜像 11 个源 SCSS 到 `dist/sass/` 的逻辑。
- `src/core/web/web-css-utils.ts` —— JS 侧 `CssUtils` 类名/样式合并工具。
- 发布产物：`src/assets/style/` 构建后发布在 `dist/sass/`；Vite 库构建把 SFC 样式抽取为 `dist/style.css`，经 `exports["./style.css"]` 暴露。生成目录 `dist/`、`types/` 不要手改，改源码样式后重跑 `npm run build`。

## 延伸阅读

- **源码入口**：`src/assets/style/app.scss`、`src/assets/style/_all.scss`、`scripts/finalize-dist.mjs`、`package.json`
- **相关文档**：[快速上手](../00.start-here/01-getting-started.md)（完整 `main.ts` 样式 import 顺序）、[构建与发布](../101.dev/04-build-and-release.md)（`dist/sass/` 与 `style.css` 打包断言）、[共享 Props](02-common-props.md)（`className` / `style` 的实际消费差异）
