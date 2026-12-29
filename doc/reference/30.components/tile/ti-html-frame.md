---
title: TiHtmlFrame HTML框架
keywords: [html, iframe, frame, TiHtmlFrame, HTML渲染, 富文本, 内嵌网页, TILE]
status: done
---

# TiHtmlFrame HTML框架

## 介绍

`TiHtmlFrame` 是小片类（`TILE`）的内嵌 HTML 展示控件：它在一个独立的 `<iframe>` 文档里通过 `contentDocument.body.innerHTML` 展示一段 HTML 字符串，适合给**可信 HTML** 提供独立的文档与 CSS 样式环境——内容自带的 `<style>` 和外层页面样式互不干扰。源码目录：`src/lib/tile/html-frame/`。本文按源码核定的能力范围就是**可信 HTML 的独立文档与样式展示**（安全边界与参数行为见下文，已经源码核对与本地挂载验证）。

**本组件不是安全沙箱（不是安全隔离环境）：内部 `<iframe>` 未设置 `sandbox` 属性，与外层页面同源，只隔离文档与样式，不隔离脚本权限，不可当沙箱用来隔离不可信代码。**

- **只接收可信 HTML，不做消毒**：组件不解析、不转义、不消毒 `value`，直接写入 `iframe.contentDocument.body.innerHTML`。浏览器规范下经 `innerHTML` 插入的 `<script>` 标签本身不执行，但内联事件属性（如 `onerror`、`onload`）、`javascript:` 链接或表单提交导致的跳转与代码执行、加载同源外部脚本或资源等路径仍然存在。
- **同源父页面访问与凭据风险**：由于没有 `sandbox` 属性且与父页面同源，iframe 内一旦执行脚本，就可以通过 `window.parent` 访问和操作父页面 DOM、读取同源页面数据，并发起携带同源 Cookie/凭据的请求；外层页面的已登录会话和应用数据都在暴露面内。
- **不可信 HTML 必须先消毒**：不可信 HTML 不能直接交给本组件，必须先由调用方在组件外用可信的 HTML 消毒器按白名单剥离事件属性、危险 URL 与危险标签后再考虑渲染。组件自身不提供消毒能力，且消毒效果依赖规则完备性，不等于绝对安全承诺。

禁止事项：

- 禁止把用户输入、外部投稿、未经审核的第三方 HTML/富文本/报表字符串直接传给 `value`（这类内容属于不可信输入，不可信来源一律先拒绝直传）；也禁止把“放进 iframe”当成 XSS 防护或权限隔离手段。
- 不要对不可信内容抱有“先渲染再说”的侥幸心理：未经白名单消毒处理的内容一律不得传入。
- 对真正不可信或对抗性内容需要浏览器级权限隔离时，应改用**独立源（不同 origin）**承载页面，并自行配置浏览器的 `sandbox` 属性与权限策略，而不是依赖 `TiHtmlFrame`。

适合本组件的真实场景是可信内容展示：本系统可信模板生成或已完成可信审核/消毒的邮件正文预览、带独立 `<style>` 的内部报表片段、自带样式且不希望污染外层页面的受信 HTML 区块。

使用时还需要注意：

- 组件根节点为 `inheritAttrs: false`：未声明的普通属性（如 `title`）不会落到外层 `<div>`，也不会落到内部 `<iframe>` 上。
- 写入时机：iframe 初次 `load` 事件触发后才首次写入；之后 `value` 变化（`newv != oldv`）会整段重写 `body.innerHTML`；`undefined`、`""` 等空值写入 `&nbsp;` 占位。
- 样式关系：外层 CSS 规则不会作用到 iframe 内元素（浏览器默认 UA 样式除外），iframe 内的样式也不会泄漏到外层；需要给内容加样式时，把样式写进 `value` 自带的 `<style>` 里。再次强调，这只是文档与样式隔离，不是脚本或权限隔离。

引入方式与运行前提分三种环境：

- **源码仓库开发态（当前已验证可用，本页测试即走此路径）**：在 TiJS 源码仓库内开发或测试时，按消费文件所在位置直接导入本地 SFC `TiHtmlFrame.vue`。本页挂载测试文件 `src/test/tile/ti-html-frame.test.ts` 使用的就是 `import TiHtmlFrame from "../../lib/tile/html-frame/TiHtmlFrame.vue"`。在 Vue 单文件组件 `<script setup>` 中导入后直接使用，或在选项式 `components: { TiHtmlFrame }` 中局部注册同一 SFC，也都可以工作。下面是消费文件位于 `src/test/tile/` 目录时的完整导入与渲染示例：

```ts
import { h } from "vue";
// 相对路径以消费文件位置为准，以下路径对应 src/test/tile/ 目录下的消费文件
import TiHtmlFrame from "../../lib/tile/html-frame/TiHtmlFrame.vue";

// 在渲染函数中传入可信 HTML 字符串
export const vnode = h(TiHtmlFrame, { value: "<p>可信内容</p>" });
```

- **Vue 全局标签 `<TiHtmlFrame>` 前提**：模板里的 `<TiHtmlFrame>` 以应用已完成该 SFC 的全局注册为前提。宿主手动执行 `app.component("TiHtmlFrame", TiHtmlFrame)`（注册本地导入的 SFC）可用（已由本页挂载测试覆盖）；批量安装入口 `installTiComponents(app)`（`src/core/ti-coms.ts:61-66` 内部执行 `app.use(com.install)`）或单独调用 `TiHtmlFrameInfo.install(app)` 同样可用——`src/lib/tile/html-frame/ti-html-frame-index.ts:4,27-28` 已把真实 SFC `TiHtmlFrame` 传给 `app.component(COM_TYPE, TiHtmlFrame)`（`COM_TYPE` 即 `"TiHtmlFrame"`），已修复早期把 Info 元数据当组件注册的缺陷。JSON `comConf` 动态渲染/schema 场景（组件 `comType` 为 `"TiHtmlFrame"`）经注册表 `info.com` 解析渲染，不走 `app.component` 全局安装路径。
- **npm 消费态（包根 ESM 入口已可用）**：当前 `package.json` 的 `exports["."].import` 已指向 `./dist/tijs.es.js`、`exports["."].types` 与 `types` 字段指向 `./types/index.d.ts`（不再是旧的 `./index.d.ts` 声明文件占位），因此安装**本仓库本地构建并打包的 npm tarball** 后，包根命名导入 `import { TiHtmlFrame } from "@site0/tijs"` 可正常解析到运行时 ESM 产物（已通过仓库 `npm run test:package` 入口与导出闭包断言验证）；包内组件标签可用包根导入的 SFC 局部注册，或通过上述批量/单独 `install` 全局安装。注意公共 npm registry 上尚未发布含该入口修复的新版本（本地 tarball 打包安装步骤见 [快速上手](../../00.start-here/01-getting-started.md)），不要直接把公共 registry 旧包当作本仓库版本。

## 例子

最小示例与注册表 `exampleProps` 的 `simple` 一致，只传一个 `value` 字段（字段含义见下方「控件参数 · 数据」）。挂载后 iframe 文档内会出现 `Heading` 一级标题和 `item 1`、`item 2` 两项列表。该路径已由本地 SFC import 挂载测试覆盖。

### JSON 配置

```json
{
  "value": "<h1>Heading</h1><ul><li>item 1</li><li>item 2</li></ul>"
}
```

### Vue 标签调用

```xml
<TiHtmlFrame value="<h1>Heading</h1><ul><li>item 1</li><li>item 2</li></ul>" />
```

两种形态传入的 `value` 字符串完全相同，预期渲染结果也相同；Vue 标签形态以宿主已全局注册该 SFC（手动 `app.component` 或 `installTiComponents` 批量安装）或局部注册为前提。

## 控件参数

### 数据

- **`value`（`string`，无默认值）**：写入 iframe `contentDocument.body.innerHTML` 的 HTML 字符串，不解析、不转义、不消毒；空值（含 `undefined`、`""`）写入 `&nbsp;` 占位。**仅传可信 HTML**，风险与不可信内容处理要求见上方介绍中的信任边界。

### 行为

本组件无此组参数。

### 外观

- **`frameClass`（`any`，无默认值）**：追加到内部 `<iframe>` 元素上的样式类（经 `CssUtils.mergeClassName` 合并）。
- **`frameStyle`（`Vars`，无默认值）**：内部 `<iframe>` 元素的内联样式，传**样式对象**（如 `{ border: "none" }`），不要传 CSS 字符串（运行时 prop 类型为对象）。

### 回调

本组件无此组参数。

### 嵌套

本组件未提供插槽，内容完全由 `value` 决定，不支持通过 slot 替换 iframe 内部结构；`inheritAttrs: false` 也不会把未声明属性透传进 iframe。

### 事件

- **`change`**：`TiHtmlFrameEmitter` 声明的签名为 `(event: "change", payload: any): void`，载荷类型为 `any`。但当前视图只有 `defineEmits` 声明、没有任何 `emit` 调用：iframe 加载完成和 `value` 更新都**不会**触发 `change`，调用方不要依赖它通知内容渲染完成。

`className` 与 `style`（`Vars` 样式对象）这两个 `CommonProps` 均落在外层 `.ti-html-frame` 容器 `<div>` 上，`frameClass`/`frameStyle` 才落在内部 `<iframe>` 上；共享字段含义见 [共享 Props](../../10.concepts/02-common-props.md)。

## 更多例子

首个示例与注册表 `exampleProps` 的 `simple` 一致；另附一个展示自带 `<style>` 的可信内容补充示例。

### 简单 HTML 片段（`simple`）

**JSON 配置**

```json
{
  "value": "<h1>Heading</h1><ul><li>item 1</li><li>item 2</li></ul>"
}
```

**Vue 标签**

```xml
<TiHtmlFrame value="<h1>Heading</h1><ul><li>item 1</li><li>item 2</li></ul>" />
```

### 带独立样式的可信片段（补充示例）

**JSON 配置**

```json
{
  "value": "<style>.report-title{color:#333;font-weight:bold;}</style><div class='report-title'>内部可信报表</div>"
}
```

**Vue 标签**

```xml
<TiHtmlFrame value="<style>.report-title{color:#333;font-weight:bold;}</style><div class='report-title'>内部可信报表</div>" />
```

`.report-title` 样式只作用于 iframe 内文档，外层页面的同名类样式不会渗入；这段字符串是静态可信 HTML，同样已被本地 SFC 挂载 smoke 测试覆盖。

## 总结

`TiHtmlFrame` 的适用边界是**可信 HTML + 需要独立文档/样式环境**的整块展示（这也是本篇 `done` 状态对应的窄化核验范围）；它不是安全隔离环境，不提供 `sandbox` 权限控制、HTML 消毒或 `change` 完成通知。只需在当前文档里渲染一小段 HTML 并与外层样式融合、或要对片段内元素做事件委托时，选 [TiHtmlSnippet](./ti-html-snippet.md)（`v-html` 同样不做 XSS 防护，不可信内容同样要先消毒）；纯文本超长折叠选 `TiTextSnippet`。组件本身未封装 iframe 内外通信或事件桥接 API，但由于它与父页面同源且无 `sandbox`，浏览器中 iframe 内部脚本本身就能访问 `window.parent` 等父窗口上下文——这正是必须只传可信 HTML 的原因；如需与受信 iframe 做受控传值，可由宿主在外部代码中自行处理。

## 延伸阅读

- **源码入口**
  - `src/lib/tile/html-frame/ti-html-frame-index.ts` —— 注册表信息与示例配置。
  - `src/lib/tile/html-frame/ti-html-frame-types.ts` —— `TiHtmlFrameProps`、`TiHtmlFrameEmitter`。
  - `src/lib/tile/html-frame/TiHtmlFrame.vue` —— iframe 加载与内容写入逻辑。
- **相关文档**
  - 当前文档内直接插入 HTML 片段：[TiHtmlSnippet HTML片段](./ti-html-snippet.md)（`v-html` 同样不提供安全隔离）。
  - 纯文本折叠展示：[TiTextSnippet 文字片段](./ti-text-snippet.md)。
  - 注册表与组件解析机制：[组件模型](../../10.concepts/01-component-model.md)。
