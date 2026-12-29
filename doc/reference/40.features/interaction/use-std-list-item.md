---
title: use-std-list-item 列表项标准化
keywords: [hook, useStdListItem, use-std-list-item, toStdItem, StdOptionItem, icon, text, tip, value, 列表项, 选项]
status: draft
---

# `use-std-list-item` 列表项标准化

## 解决什么问题

`useStdListItem` 把业务数据（如 `{ code, name }`、`{ name }`）标准化成统一的 `StdOptionItem`（含 `icon`、`text`、`tip`、`value` 等键），方便列表、单选/多选列表、穿梭框等共用渲染模板（`src/lib/_features/use-std-list-item.ts:11-116`）。它允许用字符串路径（`_.get`）或函数提取文本、图标、提示与值。

> **关键限制（先读 `T04-F09`）**：InputBox3 的选项数据 hook（`use-box-options-data.ts`）和 `TiSwitcher` **都不是本 hook 的消费方**——前者用 `useOptionItem` 做选项标准化，后者走 `useOptions`/`dict.toStdItem`。把 `use-box-options-data.ts` 或 `TiSwitcher` 写成本页消费方会把两条不同标准化链路混为一谈。

## 适用组件

严格区分「直调本 hook 且公开继承 `StdListItemProps`」与「部分继承/不消费」：

- **直调且公开继承 `StdListItemProps` 的组件**：
  - `TiList`：`use-list.ts:64` 直调（注意内部把 `getValue` **覆盖为选区模块的 `getDataId`**，确保列表项的 `value` 与选区 ID 规则一致；外部给 `TiList` 传 `getValue` 在列表行数据标准化中会被该内部规则替代）；`StdListItemProps` 公开继承见 List 类型声明。
  - `TiCheckList`：`use-checklist.ts:8` 直调，公开继承 `StdListItemProps`。
  - `TiRadioList`：`use-radio-list.ts:8` 直调，公开继承 `StdListItemProps`。
  - `TiTransfer`：`TiTransfer.vue:31`（注意调用位置在 **`TiTransfer.vue` 组件文件**，不是 `use-transfer.ts`）直调，公开继承 `StdListItemProps`。
- **部分继承（Omit 掉 `getValue`）**：`TiCrumb` 的 `ti-crumb-types.ts:28` 用 `Omit` 排除了 `getValue`，其内部在 `use-ti-crumb-api.ts:32-37` 使用标准化逻辑——因此 `TiCrumb` 公开只支持 `getIcon`/`getText`/`getTip` 这类提取器，**不公开支持 `getValue`**。
- **明确不消费本 hook**：
  - `InputBox3`（`src/lib/input/box3/_fea/use-box-options-data.ts`）：使用 `useOptionItem` 处理选项数据，不是 `useStdListItem` 调用方；
  - `TiSwitcher`（`src/lib/input/switcher/use-switcher.ts`）：走 `useOptions`/`dict.toStdItem`，不是 `useStdListItem` 调用方。旧文档把这两者列入消费方列表属于误判（`T04-F09`）。

## 输入 Props

`useStdListItem(props)`（`StdListItemProps`，`src/lib/_features/use-std-list-item.ts:11-116`）：

- `getText?: string | ((item, index?) => any)`：文本提取器；字符串时按 lodash `_.get` 路径从原对象取值（示例 `'name'`），函数时自定义提取。
- `getValue?: string | ((item, index?) => any)`：值提取器；函数签名接收 `(item, i)`（示例 `(item, i) => item.code ?? i`）。注意 hook 内部对函数/取值结果为空的情况仍有**回退到数组下标 `i`** 的规则（示例注释与实测：`getValue` 返回空值时回退 `i`），不传 `getValue` 时也有默认取值/回退逻辑（见源码 `:11-116`）。
- `getIcon?`、`getTip?`：对称的图标与提示提取器（字符串路径或函数）；未配置时结果中对应字段为 `undefined`（示例返回对象里 `icon: undefined, tip: undefined`）。

## 返回值 API

返回标准化接口对象（`src/lib/_features/use-std-list-item.ts:11-116`），核心已实测方法：

- `toStdItems(rawList: any[])`：把原始数组逐项转换为标准项数组。单项结果形状示例：`{ icon: undefined, text: '苹果', tip: undefined, value: 'A1' }`。
- 底层单项标准化与 `isStdOptionItem`（`core-types.ts:114-124`）的关系（源码行为要点）：
  - 若原对象**已经是标准项**（`value` 为 `TableRowID` 或 `null` 且自有键不超出 6 个白名单键），会按原引用原样返回（不重复新建对象）；
  - 非标准原对象则新建标准对象，提取 `icon`/`text`/`tip`/`value`；源码在该分支只附带 `style` 字段而**不带 `className`**（若你的原数据靠 `className` 定制样式，不要期望标准转换自动保留它）。

## 配合使用

下面示例用字符串路径 `'name'` 提取文本，用函数 `(item, i) => item.code ?? i` 提取值：第 1 项有 `code: 'A1'` 得 `value: 'A1'`，第 2 项无 `code` 且函数返回 `i = 1` 得 `value: 1`，返回数组与实测完全一致：

```ts
import { useStdListItem } from '@site0/tijs';

export function demoStdListItem() {
  const std = useStdListItem({
    getText: 'name',                     // 字符串按 _.get 路径取 text
    getValue: (item, i) => item.code ?? i, // 函数自定义 getValue，空值仍由 hook 回退到 i
  });
  const rawList = [
    { code: 'A1', name: '苹果' },
    { name: '香蕉', title: '次标题' }, // 无 code：getValue 回退 index=1
  ];
  return std.toStdItems(rawList);
}
```

如果输入数据本身已经是标准 `StdOptionItem` 形态，标准项会按引用复用（见 `isStdOptionItem` 规则），修改返回项字段会直接改到原对象——需要隔离副本时请自行克隆后再标准化。

## 注意事项

- **`getValue` 的 `null` 回退**：传函数 `getValue` 时若返回 `undefined`/`null` 等空值，hook 会回退到下标 `i`（避免选项 `value` 为 nil 导致选区无法识别）。业务若确实需要 `value: null`，请确认是否符合 `TableRowID | null` 语义与源码分支条件。
- **引用保留边界**：`isStdOptionItem` 为真时原引用返回，意味着同一批数据跨多个列表共享时，在某一组件里就地改 `item.text` 会污染另一组件。非标准对象转换则只产出新对象。
- **消费方配置核对**：在 `InputBox3` 里请查 `useOptionItem`/`useBoxOptionsData` 对应文档（`40.features/options/` 或输入组件参考页）而不是本页；`TiSwitcher` 的选项标准化字段也走其自身选项模型。给 `TiCrumb` 传 `getValue` 会因 `Omit` 类型检查报错或被忽略。
- `TiTransfer` 中相关转换写在 `TiTransfer.vue:31`，排查源码时直接看组件文件，不要只搜 `use-transfer.ts`（这也是旧 `SOURCEMAP`/文档源码列表容易指错的地方，已另提 `T-GOV` 建议项）。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-std-list-item.ts`
  - `src/lib/view/list/use-list.ts`
  - `src/lib/input/switcher/use-switcher.ts`
  - `src/lib/input/checklist/use-checklist.ts`
  - `src/lib/input/radiolist/use-radio-list.ts`
  - `src/lib/input/transfer/use-transfer.ts`
  - `src/lib/tile/crumb/use-ti-crumb-api.ts`
  - `src/lib/input/box3/_fea/use-box-options-data.ts`
- **相关文档**
  - [use-selectable 列表选区](use-selectable.md)
  - [TiList 列表](../../30.components/view/ti-list.md)
  - [TiCheckList 多选列表](../../30.components/input/ti-check-list.md)
  - [TiRadioList 单选列表](../../30.components/input/ti-radio-list.md)
  - [TiTransfer 穿梭框](../../30.components/input/ti-transfer.md)
  - [TiCrumb 面包屑导航条](../../30.components/tile/ti-crumb.md)
