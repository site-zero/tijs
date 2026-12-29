---
title: 共享 Props
keywords: [共享属性, CommonProps, readonly, placeholder, prefix, suffix, icon, tipable, docking, visibility, props mixin]
status: draft
---

# 共享 Props

## 要解决的问题

组件库经常把只读、占位、显隐、前后缀、图标文字、提示、弹层停靠等横切能力抽成公共类型与 hook，好让组件按需复用。但对使用者来说，先要知道一个关键事实：

**TiJS 中「类型声明了 Prop」不等于「组件视图/交互已经消费了该 Prop」，也不等于「传了就一定落到根 DOM」。** 使用某个具体组件时，以该组件篇、`XxxProps` 交叉声明和 `TiXxx.vue` 的实际接线三者共同核对。

## 解决思路

共享能力由两部分组成，组合方式由各个组件自己决定：

1. **Props 类型**：组件 `XxxProps` 用交叉类型引入 `CommonProps`、`ReadonlyProps` 等；类型组合只保证 TypeScript 允许传参。
2. **机制 hook / 工具函数**：组件在 `setup` 或计算属性里显式调用 `useReadonly`、`usePlaceholder` 等，再把返回值绑定到模板或事件上。库并没有一个统一自动拦截所有共享 Prop 的父级运行时。

例如 `className` 与 `style` 看似最通用，源码里也不是统一由 `useClassStyle` 处理：

- `CommonProps` 在 `src/_type/core-types.ts` 声明 `className?: any` 与 `style?: Vars`；`useClassStyle` 只被 `use-icon-text.ts` 直接调用。
- `useClassStyle(props, evalClass?, payload?)` 返回 `{ className: CssUtils.mergeClassName(props.className, evalClass?.(payload)), style: CssUtils.toStyle(props.style) }`，**不会自动带上组件内部状态类**，除非调用方通过 `evalClass` 传进去。
- `TiLabel` 自己在 `use-label-aspect.ts` 里用 `CssUtils.mergeClassName(props.className, ...)` 和 `CssUtils.toStyle(props.style)` 生成根样式；`TiTable` 根节点 `:class="TopClass"` 里合并了 `props.className`，但根模板 `:style` 未绑定 `props.style`（其内部 `:style` 绑定在别的区域）。所以 `TiTable` 顶层 `style` 不能按「所有组件都落到根节点」理解。

### 分组速查（对应 hook 需组件实际调用）

| 分组 | Props 类型 | 对应机制 / hook | 使用要点 |
| --- | --- | --- | --- |
| 类名 / 内联样式 | `CommonProps` | `CssUtils` / `useClassStyle` | 根节点是否绑定由组件实现决定 |
| 文本国际化开关 | `TextShowProps` | `I18n.text` | 类型只声明 `autoI18n?: boolean`；默认值因组件/hook 而异 |
| 只读 | `ReadonlyProps` | `useReadonly` | 编译为 `Match` 匹配器求值 |
| 占位文本 | `PlaceholderProps` | `usePlaceholder` | 未传 `placeholder` 时返回 `""` |
| 显隐 / 禁用 | `VisibilityProps` | `useVisibility` | 按「是条件 / 否条件」配对求值 |
| 前后缀单元 | `PrefixSuffixProps` | `usePrefixSuffix` / `useIconText` | 返回分区视图模型与类名，组件负责渲染和接线 |
| 图标+文字单元 | `IconTextProps` | `useIconText` | `iconClickable` 同时控制点击与悬浮激活能力 |
| 悬浮提示 | `TipableProps` | `useTipable` | 注册/替换/注销全局 TipBox 条目 |
| 弹出停靠 | `DockingProps` / `DockingOptions` | `useDocking` | **`space` 当前未被消费**，见下节 |
| 行缩进 | `RowIndentProps` | `useRowIndent` | 公开字段名含源码拼写 `rowStauts` |
| 事件适配 | `EmitAdaptorProps` | `useEmitAdaptor` | 机制与边界见 [事件绑定](03-event-binding.md) |

下面示例直接调用公开 hook，已在构建产物上运行验证各返回值：

```ts
import { I18n, installTiCoreI18n, usePlaceholder, useReadonly, useVisibility } from "@site0/tijs";

installTiCoreI18n("zh_cn");

const ph1 = usePlaceholder({});
const ph2 = usePlaceholder({ placeholder: "i18n:nil", autoI18n: false });
const ph3 = usePlaceholder({ placeholder: "i18n:nil" });
if (ph1 !== "" || ph2 !== "i18n:nil" || ph3 !== I18n.text("i18n:nil")) {
  throw new Error("usePlaceholder 返回值与源码分支不符");
}

const rDefault = useReadonly({}).isReadonly({});
const rYes = useReadonly({ readonly: { ok: true } }).isReadonly({ ok: true });
if (rDefault !== false || rYes !== true) {
  throw new Error("useReadonly 默认 false / 匹配条件求值异常");
}

const hiddenOnly = useVisibility({ hidden: { mode: "yes" } }, "doc");
const visibleOnly = useVisibility({ visible: { mode: "yes" } }, "doc");
if (
  hiddenOnly.isHidden({ mode: "yes" }) !== true ||
  hiddenOnly.isHidden({ mode: "no" }) !== false ||
  visibleOnly.isHidden({ mode: "yes" }) !== false ||
  visibleOnly.isHidden({ mode: "no" }) !== true
) {
  throw new Error("useVisibility 的 hidden / visible 条件方向不符");
}
```

## 各组字段与真实边界

### 基础类名/样式与 `TextShowProps`

- **`className?: any`、`style?: Vars`** —— 类型定义宽松；`className` 常经 `CssUtils.mergeClassName` 合并，`style` 常经 `CssUtils.toStyle` 规范化，但最终落在哪个 DOM 节点由组件模板决定。`CommonProps` 类型允许传参不代表目标组件已消费（已知 `TiTable` 根模板未消费顶层 `style`，其它组件查各自组件篇）。
- **`autoI18n?: boolean`**（`TextShowProps`）—— 类型层只是可选开关，没有统一类型默认值：`usePlaceholder` 中默认 `true`，`TiLabel` 的 `withDefaults` 默认 `true`，而 `useIconText` 里只有 `props.autoI18n` 为真才调 `I18n.text`（即不传时为假）。具体以对应组件 `withDefaults` 和组件篇为准。

### 只读：`ReadonlyProps`

- **`readonly?: any`** —— 传给 `Match.parse(props.readonly, false)` 编译为匹配器；未传时默认匹配结果为 `false`（`useReadonly({}).isReadonly(...)` 为 `false`）。
- hook 返回 `isReadonly(ctx)`，按传入上下文求值。组件是否把 `isReadonly` 结果用于禁用输入、拦截按钮或阻断键盘/拖放，仍取决于组件内部接线；字段容器 `GFItField` 还会把 `disabled` 折算进只读判断，那不是 `useReadonly` 自身的逻辑。

### 占位文本：`PlaceholderProps`

- **`placeholder?: string`**、`autoI18n?: boolean` —— `usePlaceholder(props)` 先取 `props.placeholder ?? ""`，`autoI18n` 取 `props.autoI18n ?? true`；仅当 `autoI18n && placeholder` 非空时调用 `I18n.text(placeholder)`，返回字符串。
- 因此未声明返回空字符串 `""`（不是 `undefined`）；已声明但 `autoI18n: false` 时原样返回（含 `"i18n:..."` 原文）。注意 `usePlaceholder` 的入参类型只有这两个字段，其它组件若把扩展上下文传给 placeholder 解析逻辑，要以组件自身代码为准。

### 显隐与禁用：`VisibilityProps`

四个条件均为 `Match` 描述：`visible`、`hidden`、`disabled`、`enabled`。`useVisibility(props, traceName)` 返回 `isDisabled(vars)` 和 `isHidden(vars)`，两者内部都把配对参数按下面的统一函数求值（`traceName` 当前只拼接未使用的调试标签，不影响结果）：

- **`isDisabled`** 的「是条件」是 `disabled`（命中返回 `true`），「否条件」是 `enabled`（命中返回 `false`），默认 `dft` 为 `false`。
- **`isHidden`** 的「是条件」是 `hidden`，「否条件」是 `visible`，默认 `dft` 也是 `false`（所以 `isHidden` 返回的是是否隐藏，不是是否可见）。

| 声明情况 | 命中「是条件」 | 命中「否条件」（且未命中是） | 两者都不命中 / 都没声明 |
| --- | --- | --- | --- |
| 是条件 + 否条件都声明 | `true` | `false` | `dft`（这里为 `false`） |
| 只声明「是条件」（如 `disabled` / `hidden`） | `true` | `false` | `false` |
| 只声明「否条件」（如 `enabled` / `visible`） | —（无是条件） | `false` | `true` |

换句话说，只写 `enabled: 条件` 时，条件不命中 `isDisabled` 反而为 `true`；只写 `visible: 条件` 时，条件不命中 `isHidden` 为 `true`。两个条件同时命中时先判「是条件」（返回 `true`）。

### 前后缀：`PrefixSuffixProps` 与 `IconTextProps`

`PrefixSuffixProps` 左右结构对称，每侧包含：

- 内容与悬浮替换：`prefixIcon/prefixText`、`prefixHoverIcon/prefixHoverText`（后缀同理换成 `suffix...`）。
- 可点击开关：`prefixIconClickable?`、`prefixTextClickable?`（后缀同理）。
- 分区样式：`prefixClass/prefixStyle`、`prefixIconClass/prefixIconStyle`、`prefixTextClass/prefixTextStyle`（后缀同理）。

`usePrefixSuffix(state, props, emit)` 把两侧字段映射给两次 `useIconText`，返回 `Prefix`、`Suffix` 两个视图模型、`setPrefixIconHover` 等状态设置函数，以及 `getClass()` 输出的 `no-prefix/has-prefix/has-prefix-icon/has-prefix-text` 与后缀对应类名。

`IconTextProps` 是底层单元，包含 `icon/text`、`hoverIcon/hoverText`、`iconClickable/textClickable`、`iconClass/iconStyle`、`textClass/textStyle`、`className`、`style`、`autoI18n`。`useIconText(state, props, options)` 的真实规则：

- `showIcon = !_.isEmpty(props.icon)`、`showText = !_.isEmpty(props.text)`，`show = showIcon || showText`；返回值还带 `icon`、`text`、分区样式、`getClassName` 与 `setIconHover`/`setTextHover`。
- `canHoverIcon = showIcon && (props.iconClickable ?? false)`，`canHoverText` 同理：**`iconClickable` 不仅控制点击，还控制 `canHoverIcon`**。
- 只有 `state.iconHovered` 且 `canHoverIcon` 能正常被 `setIconHover(true)` 置真、且 `props.hoverIcon` 非空时才切换图标；`text` 同理（且 `props.autoI18n` 为真时调 `I18n.text`）。注意 `setIconHover`/`setTextHover` 源码里还会执行一行 `console.log` 调试输出，这是当前未清理的运行副作用。
- `OnClickIcon` 只有在 `showIcon && canHoverIcon && options.emit && options.emitIcon` 同时成立时才调用 `options.emit(emitIcon)`；`OnClickText` 同理。`usePrefixSuffix` 已传入 `emit` 与事件名 `click-prefix-icon` / `click-prefix-text` / `click-suffix-icon` / `click-suffix-text`，但组件必须把返回的处理函数绑到 DOM 事件上才会真正触发。

### 悬浮提示：`TipableProps`

`TipableProps = Omit<TipBoxProps, "content">`（完整提示位置、延迟、修饰键等字段见 `src/lib/_tipbox/lib-tip-types.ts`）。`useTipable()` 内部取全局 `getAppTipsApi()` 并保存一个本地 `_tip_id`：

- `registerTip(content, config?)`：`content` 为空（空串、`null`、`undefined`）时直接注销；已有 `_tip_id` 时调 `replaceTip` 替换内容/配置，否则 `addTip` 注册并记录返回 id。
- `deposeTip()`：有 `_tip_id` 时移除并清空 id；未注册时直接返回。
- `TipDataConfig`：计算属性，有数字 id 时返回 `{ "data-tip": "::" + id }`，否则 `undefined`；需组件把这个计算属性绑定到目标元素。

### 弹出停靠：`DockingProps` 与 `space` 未消费

- **`DockingProps`** 只含六个尺寸字段：`width? / height? / minWidth? / maxWidth? / minHeight? / maxHeight?`（类型均为 `string`）。
- **`DockingOptions`** 是 `DockingProps & { getElement: () => HTMLElement | null | undefined; space?: number }`——`space` 声明在 `DockingOptions` 上，不在 `DockingProps` 上。
- `useDocking(options).genDockingStyle()` 在 `getElement()` 为空或非 DOM 元素时返回 `{}`；有元素时按窗口象限计算 `top/left/right/bottom` 和宽高上限。尺寸约束取自 `options` 的六个字段，但计算函数 `getDockingStyle(props: DockingProps, ...)` 收到的类型与实现里**从不读取 `options.space`**。

**传不同 `space` 不会改变停靠结果。** 源码里只有固定局部常量 `boxBorder = 4`：它只从各象限的 `maxHeight` 表达式里减去（`win.bottom - box.bottom - boxBorder` 或 `box.top - boxBorder`），并不把 `top`/`bottom` 额外推开 4px（`top-left` 的 `css.top` 直接等于 `` `${box.bottom}px` ``，`bottom-left` 的 `css.bottom` 直接等于 `` `${win.height - box.top}px` ``）。因此不要把 `space` 写成「默认 4px 的可配置间距」，也不要依赖它调整弹层位置；若业务需要额外偏移，需在外层容器样式或调用方后续计算中处理。

### 行缩进：`RowIndentProps`

类型字段（`src/_type/lib-type-row-indent.ts`）：

- **`rowIndents?: Map<TableRowID, number>`** —— 行缩进级数，`0` 为不缩进。
- **`rowStauts?: Map<TableRowID, 'open' | 'closed'>`** —— 注意公开属性名拼写就是 `rowStauts`（`Stauts`），传 `rowStatus` 不符合类型且不被 hook 读取。
- **`rowIndicators?: Record<'open' | 'closed', string>`** —— 状态指示标记；类型 JSDoc 里写了示意默认值，但 `useRowIndent` 在未传 `rowIndicators` 时把内部 getter 设成直接返回 `undefined`，不会自动套用 JSDoc 示意值。
- **`getRowIcon?`** —— 可为 `IconInput`、`SelectValueArm` 或 `RowIconGetter`；`isIconInput` 命中时若调用结果已有 `rowIcon` 优先用 `rowIcon`，数组配置经 `Util.buildSelectArms` 求值，函数原样调用。

`useRowIndent(props)` 返回 `getRowIndentation(id, rawData, rowIcon?)`：只有当 `props.rowStauts` 这个 Map 存在时，才返回 `rowStauts.get(id)` 的 `rowStatus`、读取 `rowIndents.get(id) ?? 0` 并计算 `indicator`/`rowIcon`；**当 `rowStauts` 整体未传时直接返回 `{ id, indent: 0, rowIcon }`，此时即使传了 `rowIndents` 也不会读取**。组件是否把缩进和图标画到行 DOM 仍以对应组件实现为准。

## 关键细节

- **先看消费再看类型**：`CommonProps`、`ReadonlyProps` 等只保证类型可写；具体组件是否消费、消费在哪个节点/事件上，必须查组件篇或源码模板。
- **条件值不是简单布尔**：`readonly`、`visible`、`hidden`、`enabled`、`disabled` 可传布尔、`Match` 描述等，由 `Match.parse` 编译；求值上下文由各组件传入（表单字段常传 `FormContext` / 行数据上下文）。
- **`useVisibility` 的配对是「一正一反」**：`disabled`/`enabled` 与 `hidden`/`visible` 成对互斥补位，默认结果都是 `false`，容易把 `isHidden` 误读成「是否显示」，调用时确认函数名。

## 主要代码入口

- `src/_type/core-types.ts` —— `CommonProps`、`VisibilityProps`、`EmitAdaptorProps`。
- `src/lib/_features/_com_props.ts` —— `TextShowProps`。
- `src/lib/_features/use-class-style.ts` —— `useClassStyle`（当前直接调用方为 `use-icon-text.ts`）。
- `src/lib/_features/use-readonly.ts`、`use-placeholder.ts`、`use-visibility.ts` —— 只读、占位、显隐 hook。
- `src/lib/_features/use-prefix-suffix.ts`、`use-icon-text.ts` —— 前后缀与图标文字单元。
- `src/lib/_features/use-tipable.ts`、`use-docking.ts` —— 提示注册与停靠计算（`space` 未消费处）。
- `src/_type/lib-type-row-indent.ts`、`src/lib/_features/use-row-indent.ts` —— 行缩进类型与实现。
- `src/lib/_tipbox/lib-tip-types.ts` —— `TipBoxProps` 完整字段。

## 延伸阅读

- **源码入口**：`src/_type/core-types.ts`（`CommonProps` / `VisibilityProps` 定义行）、`src/lib/_features/use-docking.ts`、`src/lib/_features/use-placeholder.ts`、`src/lib/_features/use-visibility.ts`
- **相关文档**：[事件绑定](03-event-binding.md)（`events` 适配器）、[国际化 i18n](04-i18n.md)（`i18n:` 与 `autoI18n` 解析）、[组件模型](01-component-model.md)（`ComRef` 与注册表）；作者维护组件文档的规则见 [文档与弃用规则](../101.dev/05-doc-and-deprecation.md)，不在本篇重复
