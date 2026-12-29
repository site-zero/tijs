---
title: use-prefix-suffix 前后缀单元
keywords: [hook, usePrefixSuffix, use-prefix-suffix, PrefixSuffix, prefix, suffix, 前缀, 后缀, prefixIcon, suffixText, has-prefix]
status: draft
---

# `use-prefix-suffix` 前后缀单元

## 解决什么问题

`usePrefixSuffix` 为输入类或复合单元生成「前缀（Prefix）」与「后缀（Suffix）」两组图标/文字视图配置，并汇总 `has-prefix`/`has-suffix` 等容器类名（`src/lib/_features/use-prefix-suffix.ts:33-180`）。它内部组合 `useIconText`（分别处理前缀与后缀）和 `useClassStyle`（生成容器类名），让输入框左侧搜索图标、右侧清除图标等配置可以共用一套描述方式。

> **关键限制（先读）**：`PrefixSuffixProps` **没有被任何组件的公开 `XxxProps` 直接继承**，唯一代码调用方 `useValueBox`（`src/lib/_features/use-value-box.ts:226`）自身也没有组件调用方。你在 `TiInputBox3`/`TiInputCombo` 里见到的前缀后缀是**另一套机制**（`BoxPrefixSuffixProps` 与 `useBoxPrefixSuffix`，见下节），不要把两套配置混用。另外返回对象的 `getClass` 签名是 `() => Vars`（返回类名对象），**不是 `() => () => Vars`**（旧文档误写成嵌套函数，见 `src/lib/_features/use-prefix-suffix.ts:76-77,152-163`）。

## 适用组件

- **无公开继承 `PrefixSuffixProps` 的组件**：经核对各组件 `XxxProps` 声明，当前没有任何组件直接公开完整继承 `PrefixSuffixProps`。
- **唯一 hook 内部调用方**：`useValueBox`（`src/lib/_features/use-value-box.ts:226`）调用它，但 `useValueBox` 目前没有组件调用方，属于包内待接线/内部机制。
- **易混淆的真实公开路径**：`TiInputBox3`（`ti-input-box3-types.ts:76`）与 `TiInputCombo`（`input-combo-types.ts:36`）公开的是 `BoxPrefixSuffixProps`（前缀/后缀配置形态不同），对应 hook 是 `useBoxPrefixSuffix`，不走本文的 `usePrefixSuffix`。业务组件需要输入框前后缀时，应查 box3/combo 对应参考页，不要因旧文档声称「经 `useValueBox` 间接被输入组件使用」而给输入组件传 `prefixIconClickable` 等字段。
- 业务代码若自行调用 `usePrefixSuffix(state, props, emit)` 渲染前缀/后缀 DOM，则可完整使用本 hook 的输入输出。

## 输入 Props

`usePrefixSuffix(state, props, emit)`（`src/lib/_features/use-prefix-suffix.ts:90-180`）：

- 第 1 参 `state`：外部 hover 状态对象，含 `prefixIconHovered`、`prefixTextHovered`、`suffixIconHovered`、`suffixTextHovered` 四个布尔字段（通常用 `reactive` 创建）。
- 第 2 参 `props`（`PrefixSuffixProps`，`:33-84`）：
  - `prefixIcon?`、`prefixText?`、`prefixHoverIcon?`、`prefixIconClickable?` 等前缀配置（示例 B07 已实测这四个键名均可通过 strict TS 类型检查）；
  - `suffixIcon?`、`suffixText?` 等后缀对称配置；
  - 类名/样式相关配置经内部 `useClassStyle` 合并。
  - 写具体字段时请对照 `src/lib/_features/use-prefix-suffix.ts:33-84` 的 `PrefixSuffixProps` 定义（本文示例使用已实测的 `prefixIcon`、`prefixHoverIcon`、`prefixIconClickable`）。
- 第 3 参 `emit`：事件回调，接收 `PrefixSuffixEvents`（如 `'click-prefix-icon'`、`'click-prefix-text'`、`'click-suffix-icon'` 等字面量联合）。

## 返回值 API

返回对象（`src/lib/_features/use-prefix-suffix.ts:90-180`）包含：

- `Prefix`、`Suffix`：由两次 `useIconText` 得到的视图单元对象（含当前 `icon`/`text`/`OnClickIcon` 等）。
- `getClass: () => Vars`（`:76-77,152-163`）：调用后返回类名映射对象（例如 `has-prefix`、`has-suffix` 等键），模板中写 `:class="box.getClass()"`，**不要再多调用一层**。
- `setPrefixIconHover(bool)`、`setPrefixTextHover(bool)`、`setSuffixIconHover(bool)`、`setSuffixTextHover(bool)`（`:165-176`）：直接改写外部 `state` 的对应布尔值，**不检查 `canHover*`**，写完是否触发视图更新取决于外部是否用 `computed` 重新调用了 `usePrefixSuffix`。
- 快照语义：`Prefix`/`Suffix`/`has-*` 基础数据在调用时一次性构建（`:95-139` 为一次性快照），仅把返回对象存为常量不会响应后续 props/state 变化。

## 配合使用

下面示例把 `usePrefixSuffix` 包在 `computed` 中，先调 `setPrefixIconHover(true)` 改外部 state，再触发重算后的 `Prefix.OnClickIcon()` 发出 `click-prefix-icon`；返回的 `prefixIconNow` 为 `'fas-times'`，`hasPrefixClass` 为 `true`：

```ts
import { computed, reactive } from 'vue';
import { usePrefixSuffix, type PrefixSuffixEvents } from '@site0/tijs';

export function demoPrefixSuffix() {
  const state = reactive({
    prefixIconHovered: false,
    prefixTextHovered: false,
    suffixIconHovered: false,
    suffixTextHovered: false,
  });
  const clicked: PrefixSuffixEvents[] = [];
  const emit = (e: PrefixSuffixEvents) => clicked.push(e);
  const props = {
    prefixIcon: 'fas-search',
    prefixHoverIcon: 'fas-times',
    prefixIconClickable: true,
  };

  // usePrefixSuffix 内部一次性构建 Prefix/Suffix，包进 computed 跟随 state 重算
  const box = computed(() => usePrefixSuffix(state, props, emit));

  box.value.setPrefixIconHover(true); // 直接改外部 state（不查 canHover*）
  box.value.Prefix.OnClickIcon();     // 重新求值后的 Prefix 已切到 prefixHoverIcon
  return {
    prefixIconNow: box.value.Prefix.icon,
    hasPrefixClass: box.value.getClass()['has-prefix'],
    clicked,
  };
}
```

在自定义组件模板里，前缀区域可绑定 `box.Prefix.icon`、`:class="box.getClass()"` 并给前缀图标绑定点击方法（调用 `box.Prefix.OnClickIcon()`）；若包在 `computed` 中，模板里写 `box.Prefix...` 会自动解包 ref。

## 注意事项

- `set*Hover` 只负责写 `state` 标志，不会自己替换已返回快照里的 `Prefix.icon`；必须让外层 `computed` 重新执行 `usePrefixSuffix` 才能读到切换后的 `hoverIcon`。
- 前后缀图标点击同样受 `useIconText` 内部 `OnClickIcon` 条件守卫影响（未启用对应点击配置时点击不发事件）。
- 再次强调与 `BoxPrefixSuffixProps` 的区别：box3/combo 的前缀后缀文档与配置键以各自组件参考页为准；本页描述的是 `_features/use-prefix-suffix.ts` 这套 hook 契约。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-prefix-suffix.ts`
  - `src/lib/_features/use-icon-text.ts`
  - `src/lib/_features/use-value-box.ts`
- **相关文档**
  - [共享 Props](../../10.concepts/02-common-props.md)
  - [样式体系](../../10.concepts/05-style-system.md)
  - [use-icon-text 图标文字单元](use-icon-text.md)
