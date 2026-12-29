---
title: TiLabelTags 选项标签
keywords: [标签组, label-tags, tags, TiLabelTags, 多值展示, 字典翻译, 标签云, TILE]
status: done
---

# TiLabelTags 选项标签

## 介绍

`TiLabelTags` 是小片类（`TILE`）的多值标签展示件：它接受任意形式的 `value`（逗号分隔字符串
或数组），先按字典把每个编码值翻译成标准选项项，再交给内部的 `TiTags` 渲染成一排并列标签。

它与 `TiTags` 的分工是：`TiTags` 直接吃已经是 `TagItem[]` 或 `Vars` 的结构化数据；
`TiLabelTags` 则帮你把一个原始的、未翻译的多值字段（如 `"A,B,C"`）拆好、译好，适合在表格
单元格、详情区里只读回显一组标签。

使用时需要注意：

- `value` 为字符串时按英文逗号 `,` 拆分并去掉两端空格；为数组时逐项转成字符串 ID。
- 声明了字典（`options` 等）就用字典把值翻译成标准项；翻不到时回退为 `startCase` 后的
  原样文字。
- 空值（`null`、`undefined`、空串）渲染空标签区。

源码目录：`src/lib/tile/label-tags/`。

## 例子

最小可用配置如下，JSON（`comConf`）与 Vue 标签两种写法 props 严格等价（均已通过挂载 smoke 与 `vue-tsc` 核验）：

### JSON 配置

```json
{
  "value": "red,green,blue",
  "options": [
    {
      "value": "red",
      "text": "红色"
    },
    {
      "value": "green",
      "text": "绿色"
    },
    {
      "value": "blue",
      "text": "蓝色"
    }
  ]
}
```

（schema / 动态渲染视角的 `comConf` 对象。）

### Vue 标签调用

```xml
<TiLabelTags
  value="red,green,blue"
  :options='[{"value":"red","text":"红色"},{"value":"green","text":"绿色"},{"value":"blue","text":"蓝色"}]' />
```

（等价的 `<TiLabelTags ... />` 模板写法。）

## 控件参数

### 数据

- **`value`（`any`，无默认值）**：多值输入。nil/空白字符串转 `[]`；数组逐项保留表行 ID、其余 `Str.anyToStr`；非数组字符串按逗号 split 后逐段 trim（**不滤空段**，如 `"A,,B"` 得 3 项）；非数组非字符串非空标量（如 `123`）在 `props.value.split(",")` 抛 `TypeError`（进 Vue `errorHandler`）。未命中字典项文字用 `_.startCase`（如 `foo_bar` → `Foo Bar`）。初次转换在 `onMounted`（SSR 首帧标签为空，挂载后补齐）。
- **字典翻译**：`options`、`dictVars`、`getIcon`、`getText`、`getTip`、`getValue` 来自
  `DictProps`，用于把每个值翻译成标准选项项（文字 / 图标 / 提示）；规则见
  [字典模型](../../10.concepts/06-dict-model.md)。

### 行为

本组件自身无额外行为开关；透传时 `_.omit(props, ["value", "options", "dictVars", "getIcon", "getText", "getTip", "getValue"])` 后把其余属性全部 `v-bind` 给内部 `TiTags`（`DictProps` 正好就是那 6 个字典字段，已全部 omit），故 `editable`、`tagClickable`、`nowrap` 等直接作用到内部标签组。删除标签只依赖内部 `TiTags` 事件通知，组件不自动减少 `_tag_items`，需外层回写 `value`。

### 外观

外观属性随 `TiTags` 透传生效，见 [TiTags](./ti-tags.md)。

### 回调

本组件无此组参数。

### 嵌套

本组件未提供插槽，标签内容完全由 `value` 与字典翻译决定；内部结构由 `TiTags` 托管，不支持
通过 slot 替换。

### 事件

- **`click`**：转发内部 `TiTags` 的 `click`；`tagClickable` 未开时点具体标签也会触发一次（非仅空白区）。
- **`click-tag`**：`tagClickable` 开启时点击具体标签触发，载荷为重建后的 `TagItem`。
- 补充：`remove` 不在 `LabelTagsEmitter` 类型中，但外层 fallthrough `onRemove` 会落到内部 `TiTags` 收到被移除项；`_tag_items` 不自动减少（需外层改 `value`）。

> 本组件同时继承 `CommonProps`（`className`、`style`），字段含义见
> [共享 Props](../../10.concepts/02-common-props.md)，本篇不再罗列。

## 更多例子

以下 2 个示例按顺序对应注册表 `exampleProps`（示例名与 `exampleProps` 的 `name` 一致；每组 JSON `comConf` 与 XML 标签 props 深等）。与源例有差异处在各示例下注明。

### 简单标签（`simple`）

**JSON 配置**

```json
{
  "value": "A,B,C"
}
```

**Vue 标签**

```xml
<TiLabelTags
  value="A,B,C" />
```

### 带选项标签组（`with-options`）

**JSON 配置**

```json
{
  "value": "A,B,C",
  "options": [
    {
      "text": "Option A",
      "value": "A"
    },
    {
      "text": "Option B",
      "value": "B"
    },
    {
      "text": "Option C",
      "value": "C"
    }
  ]
}
```

**Vue 标签**

```xml
<TiLabelTags
  value="A,B,C"
  :options='[{"text":"Option A","value":"A"},{"text":"Option B","value":"B"},{"text":"Option C","value":"C"}]' />
```

## 总结

`TiLabelTags` 把逗号字符串或数组值经字典翻译成标签组，不自行改写 `value`。

`done` 核验范围：拆解、字典翻译、透传与 `click`/`click-tag` 已核对，最小例与 2 组示例通过 JSON/XML 深等与挂载 smoke；空段保留与非字符串标量报错为已披露 legacy 边界。

## 延伸阅读

- **源码入口**
  - `src/lib/tile/label-tags/ti-label-tags-index.ts` —— 注册表信息与示例配置。
  - `src/lib/tile/label-tags/ti-label-tags-types.ts` —— `LabelTagsProps`、`LabelTagsEmitter`。
  - `src/lib/tile/label-tags/TiLabelTags.vue` —— 值拆分、字典翻译与透传 TiTags。
- **相关文档**
  - 标签组本体（可移除 / 排序 / 动作条）：[ti-tags](ti-tags.md)。
  - 单值标签：[ti-label](ti-label.md)。
  - 字典值到文字 / 图标的翻译规则：[字典模型](../../10.concepts/06-dict-model.md)。
