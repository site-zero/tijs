---
title: Icons 图标系统
keywords: [Icons, 图标, 逻辑图标, icon, toIconObj, iconHtml, registerIcons, svg, font, emoji]
status: done
---

# Icons 图标系统概述

## 职责

`Icons`（源码 `src/core/_top/ti-icons.ts`）是 TiJS 的图标解析与注册中心，解决三个问题：

1. 把多种输入形式统一归一化为四种具体图标对象（`font` / `image` / `emoji` / `svg`）；
2. 提供「逻辑图标」中间抽象：业务与组件内部只写 `"@user"`、`"@close"` 这类语义键，具体用字体、图片还是 SVG 由注册表决定，应用启动时一次覆盖即可全局替换；
3. 管理「文件扩展名（tp）→ 图标」与「MIME → 图标」两套映射，并让它们的默认值指向逻辑图标，使覆盖逻辑键能联动替换文件图标。

`Icons` 从 `@site0/tijs` 以命名空间导出（`import { Icons } from "@site0/tijs"`）。组件侧渲染优先用 [TiIcon](../30.components/tile/ti-icon.md)；非 `TiIcon` 场景（`v-html`、富文本 HTML、地图 `divIcon` 等）用 `Icons.iconHtml`。

## 导出清单

### 解析与 HTML 渲染

- **`toIconObj(input?, dft?)`**：唯一归一化解析器，永远返回具体 `IconObj`（非空 `value`）；`input` 无法解析时依次回退 `dft`、逻辑键 `@default`、内置兜底字体 `zmdi-cake`。
- **`iconHtml(input?, options?)`**：输出图标 HTML 字符串（`font` 输出 `<i>`、`emoji`/内联 `svg` 输出 `<span>`、`image` 或链接 `svg` 输出 `<img>`）；`options` 支持 `dft`、`style`（覆盖同名内联样式）与 `className`。TiJS 内部 `v-html` 图标槽（`TiInput`/`TiInputBox3`、`TiInputCombo`、`TiLabel` 的 `.icon-part`）已按直接子元素（而非固定 `<i>` 标签）做绝对定位叠放与悬停切换，因此把这些控件图标对应的逻辑键覆盖成 SVG/emoji/图片均可正常显示与切换；业务自定义 `v-html` 容器写 CSS 时也不应假定子节点一定是 `i` 标签。
- **`toFontClass(value)`**：字体表达式转 `<i>` 的 class 字符串。
- **`toIconSrc(icon)`**：取 `image` / `svg` 图标的 `<img src>` 地址（处理裸 base64 补 `data:image/png;base64,` 头）。
- **`isEmojiText(value)`**：判断字符串是否为纯 emoji（基于 Unicode `Extended_Pictographic`、旗帜区段与 ZWJ/变体序列）。

### 逻辑图标注册表（键名不带 `@`，如 `"user"`；查询/注册时写 `"@user"` 也会自动归一化）

- **`registerIcon(name, icon)`**：注册或覆盖一个逻辑图标；`icon` 可以是 `IconInput`，也可以是以 `@` 开头的逻辑别名（如 `"@person"`）。
- **`registerIcons(map)`**：批量注册/覆盖，后注册覆盖先注册；应用 `main.ts` 常用入口。
- **`getLogicalIcon(name)`**：查询解析后的具体 `IconObj` 拷贝；未注册返回 `undefined`（静默，不告警）；别名成环抛 `Error`。
- **`hasLogicalIcon(name)` / `unregisterIcon(name)`**：判断键是否已注册；删除注册项（返回是否删除成功）。

### 文件类型与 MIME 注册表

- **`registerFileTypeIcon(tp, icon)` / `registerFileTypeIcons(map)`**：注册扩展名/tp 映射；键自动去前导 `.`、转小写，带点文件名取最后一段扩展名。
- **`getFileTypeIcon(tp?)` / `unregisterFileTypeIcon(tp)`**：查询指定 tp 的解析结果；注销当前键。
- **`registerMimeIcon(mime, icon)` / `registerMimeIcons(map)`**：注册 MIME 映射；键自动去 `;` 参数、转小写（主类键如 `"text"` 也注册进同一表）。
- **`getMimeIcon(mime?)` / `unregisterMimeIcon(mime)`**：查询 MIME（先精确 MIME 后主类）；注销当前键。

### 重置、键规范化与常量

- **`resetIcons()`**：把三张注册表恢复为内置默认集，并清空缺键告警去重缓存（用于应用重置与测试隔离）。
- **`normalizeLogicalKey(name)` / `normalizeFileTypeKey(tp)` / `normalizeMimeKey(mime)`**：与内部一致的三类键规范化纯函数。
- **`DEFAULT_LOGICAL_ICON_KEY`**：值为 `"default"`；**`DEFAULT_FILE_LOGICAL_KEY`**：值为 `"file"`。
- 另有类型导出 **`IconHtmlOptions`**（文件共导出 24 个函数/常量与 1 个 `IconHtmlOptions` 类型）。

## 输入归一化规则（`toIconObj`）

`toIconObj` 接受 `IconInput | Iconable | null`，字符串按以下优先级判定：

1. 空值（`undefined` / `null` / `""`）→ 走 `dft` → `@default` 回退链。
2. `@` 开头 → 逻辑图标：去 `@` 查逻辑注册表；未注册时开发环境 `console.warn`（同键只告警一次）并回退 `dft` → `@default`，**绝不当作图片 URL**。
3. `"file:..."`（不含 `file://`）→ 文件图标（按扩展名查文件类型表）；`"mime:..."` → 按 MIME 查文件图标。
4. 纯 emoji 字符串 → `emoji`；以 `<svg` 开头的字符串（忽略前导空白）→ `svg`（`link:false` 内联）。
5. `data:image/` 图片 data URI、带图片扩展名（`png|gif|jpg|jpeg|webp|svg|ico|bmp|avif`，支持 query/hash）或含 `/` 的路径/URL → `image`（`link:true`）。**以 `.svg` 结尾的字符串 URL 仍是 `image`**。
6. 其余非空字符串（包括无连字符裸词如 `"home"`）→ `font`。

对象输入分四类处理：

- **`{ type: "file", value? }`**：`value` 为字符串时含 `/` 按 MIME、否则按扩展名（tp）解析；`value` 为对象时读 `{ tp, mime, race }`；`value` 省略走默认文件图标 `@file`。外层的 `tip` / `logicType` / `style` / `topClass` 会叠加到解析结果上。
- **四种 `IconObj`**（`type` 为 `font` / `emoji` / `image` / `svg`）：必须有非空 `value`；`image.link` 默认 `true`，`svg.link` 默认 `false`，输出中显式补齐 `link` 布尔值。
- **历史 `Iconable`**（对象无上述五种 `type` 时）：先看 `icon` 字段，再按 `type`（非渲染类型时当扩展名）或 `tp` → MIME 精确/主类 → `race`（`FILE` → `@file`、`DIR` → `@folder`）→ `name`（同名逻辑键）解析；全部未命中回退 `dft`（而不是强制 `@file`）。

文件图标（`file:` / `mime:` / `{type:"file"}`）在扩展名、MIME、race 都未命中时的回退顺序为：调用方 `dft` → 内置默认文件逻辑键 `@file` → `@default`。文件类型/MIME 表的默认映射值本身是逻辑键（如 `pdf` → `"@file-pdf"`），因此覆盖逻辑键会联动改文件图标，覆盖文件类型键只改单后缀。

## 典型用法

应用 `main.ts` 启动时覆盖默认图标与自定义文件映射（在组件挂载前执行）：

```ts
import { Icons } from "@site0/tijs";

Icons.registerIcons({
  // 覆盖内置逻辑图标：字体或 SVG 都可以
  close: {
    type: "svg",
    value: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.5" fill="none"/></svg>',
  },
  user: "zmdi-account",
  // 自定义业务逻辑键，之后直接用 "@brand-logo"
  "brand-logo": { type: "image", value: "/brand/logo.png", link: true },
});

Icons.registerFileTypeIcon("custom-ext", "@file-code");
Icons.registerMimeIcon("application/x-custom", "@file-pdf");

// 五种 value 用法（均可直接传给 TiIcon 的 value）：
Icons.toIconObj("@user");                    // 1. 逻辑图标
Icons.toIconObj("file:pdf");                 // 2. 文件图标
Icons.toIconObj("fa-user");                  // 3. 字体图标 -> class "fa fa-user"
Icons.toIconObj("✅");                       // 4. emoji
Icons.toIconObj("<svg viewBox='0 0 10 10'></svg>"); // 5. 内联 svg
```

非 `TiIcon` 的 HTML 场景（与 `iconHtml` 在 `src/test/core/ti-icons.test.ts` 中的断言一致）：

```ts
import { Icons } from "@site0/tijs";

Icons.iconHtml("zmdi-close");
// '<i class="zmdi zmdi-close"></i>'

Icons.iconHtml("@file-pdf");
// '<i class="far fa-file-pdf"></i>'

Icons.iconHtml({ type: "image", value: "QUJD", link: false });
// 输出 src="data:image/png;base64,QUJD" 的 <img>
```

以上行为已由 `src/test/core/ti-icons.test.ts`（覆盖三注册表、五种输入、`link` 规则、别名环检测、拷贝隔离、`iconHtml` 与旧 API 删除）单测验证。

## 注意事项

- **注册表是非响应式的模块级单例**：设计上供应用在 `main.ts` 启动挂载前注册/覆盖，运行期已挂载的组件不会因为注册表变化自动重算（props 变化时才重新解析）。测试之间请用 `resetIcons()` 复位，避免状态泄漏。
- **HTML 标签形态**：`iconHtml` 中 `font` 输出 `<i>`、`emoji` 输出 `<span class="ti-icon-emoji">`、链接类 `image` / `svg` 输出 `<img>`（默认内联 `width:1em;height:1em;object-fit:contain`，可用 `style` 覆盖）；内联 `svg`（`link:false`）输出 `<span class="ti-icon-svg">...</span>` 包裹原始 SVG 源码，配全局 CSS `.ti-icon-svg > svg`（`width/height:100%; fill:currentColor`），因此 `color` / `logicType` 能传入单色 SVG。
- **安全边界**：内联 `svg`（`link:false`）在 `iconHtml` 与 `TiIcon` 中都按原样 HTML 渲染，**只能传入可信代码或启动配置里的 SVG**，不要拼接不可信用户输入（外部不可信 SVG 请用 `type:"image"` 或 `link:true` 走 `<img>`）。
- **`link:true` 的 SVG 不能随颜色变化**：它用 `<img>` 加载外部 SVG，不受 `color` / `logicType` 影响；需要换色请用 `link:false` 内联源码并确保路径使用 `currentColor`（或未写死 `fill`）。
- **逻辑别名与环路**：逻辑键的注册值若以 `@` 开头视为别名，支持多级引用；直接/间接成环时 `getLogicalIcon` 与 `toIconObj` 会抛出带引用链的 `Error`，便于启动阶段发现配置错误。
- **字体 class 推导**：已含空格的 class 串原样保留（首词为 `zmdi-*` 且未含独立 `zmdi` 类时自动补 `zmdi` 基类，保证旋转图标字体族正确）；`fas/far/fab-*` 展开为双类，`fa-*` 展开为 `fa <原串>`，`zmdi-*` 展开为 `zmdi <原串>`。
- **组件元数据默认逻辑键**：`src/lib/**` 下 `*-meta.ts` 的 `TiComInfo.icon` 使用 `"@com-<kebab>"`（如 `"@com-table"`），默认映射集中在 `ti-icon-builtin-coms.ts`，应用可覆盖对应键统一换组件面板图标。

## 延伸阅读

- **源码入口**
  - `src/core/_top/ti-icons.ts` —— 三套注册表、`toIconObj` / `iconHtml` 与字体/base64 工具函数实现。
  - `src/core/_top/ti-icon-builtin-coms.ts` —— 组件元数据逻辑键的内置默认图标映射表。
  - 测试：`src/test/core/ti-icons.test.ts`、`src/test/tile/ti-icon.test.ts`。
- **相关文档**
  - [TiIcon 图标](../30.components/tile/ti-icon.md) —— 图标渲染组件与五种 `value` 调用形态。
  - [_top 顶级工具](160-top.md) —— `Icons` 所在的 `_top` 模块其它平铺工具。
  - [TiImage 图像](../30.components/tile/ti-image.md) —— 图片预览与缺省图标占位。
  - [样式体系](../10.concepts/05-style-system.md) —— `--ti-color-*` 逻辑色变量。
