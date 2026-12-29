---
title: use-placeholder 占位文本
keywords: [hook, usePlaceholder, use-placeholder, placeholder, 占位符, 占位文本, autoI18n, 空值提示]
status: draft
---

# `use-placeholder` 占位文本

## 解决什么问题

`usePlaceholder` 把输入或标签类组件的占位文本统一按「未传则空串、默认开启 i18n 翻译」的规则解析成一个字符串（`src/lib/_features/use-placeholder.ts:35-42`）。调用方拿到的可以直接绑到原生 `placeholder` 属性或空态文本上。

> **关键限制**：`placeholder` 未传时返回空字符串 `''`（不是 `'请输入'` 之类的自动文案）；默认 `autoI18n` 为 `true`，若把含 `i18n:` 前缀的键交给它翻译，前提是应用已初始化 i18n（`I18n.text`），否则翻译结果取决于 i18n 模块的未初始化回退行为。

## 适用组件

`PlaceholderProps` 为 `{ placeholder?: string; autoI18n?: boolean }`（`src/lib/_features/use-placeholder.ts:4-7`），经各组件 api hook 或组件 setup 间接/直接使用：

- **经输入 api hook 生效（组件 `*Props` 均继承 `PlaceholderProps`）**：
  - `TiInputText`：`src/lib/input/text/ti-input-text-api.ts:30`（`PlaceholderProps` 继承声明见 `ti-input-text-types.ts:18`）；
  - 输入框 box3：`use-ti-input-box3-api.ts:87`；`TiInputCombo`：`use-input-combo-api.ts:74`；
  - `TiInputPassword`：`use-ti-input-password-api.ts:55`；`TiInputDropTag`：`use-drop-tag-api.ts:50`；range 输入：`use-input-range-api.ts:66`。
- **组件直接调用**：`TiLabel`（`TiLabel.vue:67`）与 `TiTags`（`src/lib/tile/tags/TiTags.vue:34`），二者公开 `*Props` 继承 `PlaceholderProps`。
- 若某个自定义组件没有继承 `PlaceholderProps`，只是把 `placeholder` 当普通属性透传给底层 input，则不会走本 hook 的 `autoI18n` 处理。

## 输入 Props

`usePlaceholder(props: PlaceholderProps): string`（`src/lib/_features/use-placeholder.ts:35-42`）：

- `placeholder?: string`：占位文本；`undefined`/`null` 通过 `?? ''` 归一为空串（`:36`）。
- `autoI18n?: boolean`：是否调用 `I18n.text` 翻译，缺省 `true`（`:37`）。只有 `autoI18n && placeholder` 同时为真时才调用翻译（`:38-40`）——因此空串不会进入 `I18n.text`。

## 返回值 API

返回一个普通 `string`（`src/lib/_features/use-placeholder.ts:35,41`），不是 ref 也不是函数。注意文件顶部有一段被注释掉的 `PlaceholderFeature`（`tryPlaceholder` 函数形态，`:9-16`）历史草稿，**当前实现并不是返回函数**，不要按注释草稿调用 `feature.tryPlaceholder(...)`。

## 配合使用

下面示例对比关闭 i18n 的纯文本、`i18n:ok` 默认翻译（在 `en-us` 已初始化环境中返回 `'Ok'`）与未传 `placeholder` 的空串三种形态：

```ts
import { usePlaceholder } from '@site0/tijs';

export function demoPlaceholder() {
  // autoI18n 缺省 true；对无需国际化的纯文本结果不变
  const plain = usePlaceholder({ placeholder: '请输入名称', autoI18n: false });
  const defaultAuto = usePlaceholder({ placeholder: 'i18n:ok' }); // 依赖已初始化 i18n，en-us 下为 'Ok'
  const empty = usePlaceholder({}); // placeholder 未传时返回空串 ''
  return { plain, defaultAuto, empty };
}
```

在输入组件内部，典型写法是把返回值放进 `computed`（或直接读它的 `string` 结果）后传给模板 `:placeholder="..."`。注意 `I18n.text` 是库内部方法，示例只读取它的真实返回值，不对其做 `spyOn`（它通常不可配置为可 spy 属性）。

## 注意事项

- 当 `autoI18n` 缺省为 `true` 且传入普通中文/英文文本时，`I18n.text` 对非 `i18n:` 键通常原样返回（如示例 `plain`），但明确不需要翻译的动态文案建议显式 `autoI18n: false` 省去一次查找。
- 动态切换语言时，如果占位文本是在 setup 中一次性调用 `usePlaceholder` 得到的普通字符串，它不会随语言切换自动重算；需放在 `computed` 中或在语言变化时重算。
- 本函数只做「字符串解析与翻译」，不负责「值为空时才显示占位符」的条件判断（历史上注释中的 `tryPlaceholder` 逻辑并未实现）；显隐条件由调用组件模板自行控制。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-placeholder.ts`
  - `src/lib/input/text/ti-input-text-api.ts`
  - `src/lib/tile/tags/TiTags.vue`
- **相关文档**
  - [共享 Props](../../10.concepts/02-common-props.md)
  - [国际化 i18n](../../10.concepts/04-i18n.md)
