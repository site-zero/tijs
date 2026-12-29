---
title: TiInputText 文本框
keywords: [文本框, textarea, TiInputText, 多行文本, 列表值, 文本输入]
status: done
---

# TiInputText 文本框

## 介绍

`TiInputText` 是一个带可选动作条的 `<textarea>` 封装，用来编辑多行自由文本或逐行字符串数组。
**无论 `valueType` 是 `'text'` 还是 `'list'`，视图渲染的都是 `<textarea>`（0 个 `<input>`）；需要单行 `<input>` 请直接用 [ti-input](ti-input.md)。**
- 组件 `race` 为 `INPUT`，源码目录为 `src/lib/input/text/`。
- `change` 只在原生 `<textarea>` 触发 `change`（失焦提交）且转换后的新值与 `props.value` 深比较不等时发出；`trimed` 未设默认（默认**不** trim）。

## 例子

先给一份最小可用配置，同时给出 schema / `comConf` 的 JSON 形态与 Vue 模板形态（两者配置项等价，Vue 片段附 `@change` 监听入口）：

### JSON 配置

```json
{
  "value": "hello"
}
```

`value: 'hello'` 会在 `<textarea>` 中显示 `hello`；下面两种 JSON/Vue 写法完全等价。

### Vue 标签调用

```xml
<TiInputText
  value="hello"
  @change="onChange"
/>
```

（Vue 标签片段的 props 绑定与上面的 JSON `comConf` 一一对应；`@change` 为可选事件监听示例。）

## 控件参数

> 机械共享 Props（尺寸、颜色、样式、提示、禁用等横切字段）不在此逐一复制，见 [共享 Props](../../10.concepts/02-common-props.md)。`readonly` 因涉及本组只读契约在本篇「行为」单列。

### 数据

- **`value`（`string | string[] | any`，默认 `undefined`）**：初始 / 受控值。`valueType: 'list'` 时数组按 `\n` 连接显示（`['a','b']` 显示为两行 `a`、`b`）；非 `'list'` 模式下数组也按换行 join，对象值经 `JSON5.stringify` 序列化后显示。
- **`valueType`（`'text' | 'list'`，默认 无（非 `'list'` 即文本模式））**：`'text'`（或未设）是多行自由文本模式；`'list'` 是逐行数组模式：提交时用 `Str.splitIgnoreBlank(v2, /\r?\n/g)` 按换行拆分、去掉空行并 trim 每行（如 `'  x  \n\ny  '` 提交为 `['x', 'y']`）。两种模式**都**渲染 `<textarea>`（`TiInputText.vue:65`）。

### 行为

- **`readonly`（`boolean | Match`，默认 无（假值））**：为真时 `<textarea>` 绑定只读，且值提交收口 `tryNotify`（`ti-input-text-api.ts:71`）直接返回：既拦截手输失焦提交，也拦截自定义动作条经 `vars.textApi.tryNotify(...)` 的程序化改值，不发 `change`。
- **`trimed`（`boolean`，默认 `undefined`（默认不 trim））**：为 `true` 时提交文本先做 `trim`（`'  x  '` 发 `'x'`）；未设或为假时 `'  x  '` 原样发 `'  x  '`。与 box3 的 `trimed` 不同，这里没有强制 `$TRIM` 管道。
- **`actionBarPosition`（`'top' | 'bottom'`，默认 `"top"`）**：自定义 `actionBar` 渲染在文本域上方还是下方；组件 `withDefaults` 唯一设置的默认值就是它（`TiInputText.vue:14`）。
- **`autoI18n`（`boolean`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.autoI18n`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。

### 外观

- **`height`（`string`，默认 无）**：文本域高度 CSS 值（如 `'12em'`），注册表 `list` 与 `readonly` 示例用它控制高度。
- **`actionBar`（`ActionBarProps`（外观/项布局相关字段），默认 无）**：传入非空配置时显示动作条；按钮外观由 `ActionBarProps` 决定。
- **`hideBorder`（`boolean`，默认 无（假值，显示边框））**：驱动根节点 class `show-border` / `hide-border`（`TiInputText.vue:34-35`：`!props.hideBorder` 加 `show-border`，`props.hideBorder` 加 `hide-border`）。
- **`inputStyle`（`Vars`，默认 无）**：合入 `<textarea>` 的 `InputStyle` 样式数组（`TiInputText.vue:50`：`CssUtils.mergeStyles` 合并 `props.inputStyle` 与宽高）。
- **`width`（`number | string`，默认 无）**：经 `CssUtils.toSize(props.width)` 转为 CSS `width` 写入 `<textarea>` 的 `InputStyle`（`TiInputText.vue:52`），与 `height` 并列。
- **`placeholder`（`string`，默认 无）**：占位提示文本，经 `api.Placeholder.value` 绑定到 `<textarea :placeholder="api.Placeholder.value">`（`TiInputText.vue` 模板）生效。

### 回调

- **actionBar 内 item 的 action**：动作按钮回调；第二个参数 `vars` 暴露 `textApi`，按钮内可调用 `vars.textApi.tryNotify(newText)` 尝试改值（受只读守卫约束）。

### 嵌套

本组件未提供插槽，内容由 `value`、`actionBar` 与占位等属性决定。

### 事件

- **`change`**（载荷 `string` 或 `string[]`）：原生 `<textarea>` `change`（用户编辑后失焦）且规范化后的值与 `props.value` 深比较不等时触发；`valueType: 'list'` 下载荷为拆行后的数组，其余模式为字符串。组件不对外 emit `input` / `blur` / `focus` 作为标准业务事件。

## 更多例子

下面逐个对应 `ti-xxx-index.ts` 中的 `exampleProps`（示例名与注册表 `name` 保持一致，JSON 为 `comConf` 原文，Vue 为等价标签写法）。

### i18n:simple（`simple`）

**JSON 配置**

```json
{
  "value": "hello world"
}
```

**Vue 标签**

```xml
<TiInputText
  value="hello world"
  @change="onChange"
/>
```

### i18n:ti-input-text-example-list（`list`）

**JSON 配置**

```json
{
  "valueType": "list",
  "height": "12em",
  "value": [
    "cat",
    "dog",
    "bird",
    "fish",
    "tigger"
  ]
}
```

**Vue 标签**

```xml
<TiInputText
  value-type="list"
  height="12em"
  :value="['cat', 'dog', 'bird', 'fish', 'tigger']"
  @change="onChange"
/>
```

显式 `valueType: 'list'`：数组初值按换行显示为 5 行，失焦提交拆回字符串数组。

### i18n:ti-input-text-example-readonly（`readonly`）

**JSON 配置**

```json
{
  "value": "hello",
  "readonly": true,
  "height": "18em"
}
```

**Vue 标签**

```xml
<TiInputText
  value="hello"
  :readonly="true"
  height="18em"
  @change="onChange"
/>
```

`readonly: true` 下 `<textarea>` 只读且任何动作条改值均被拦截；把 `readonly` 去掉即可编辑。

## 总结

`TiInputText` 适合大段备注文本（`'text'`）或「一行一项」的字符串列表（`'list'`），两者都是 `<textarea>`。若只要单行输入框选 `TiInput`；若要带删除/排序/新增动作条与标签样式的多行标签编辑，选 `TiInputMultiLines`。

## 延伸阅读

- **源码入口**
  - `src/lib/input/text/ti-input-text-index.ts` —— 注册表信息与示例配置。
  - `src/lib/input/text/ti-input-text-types.ts` —— `InputTextProps`、`InputTextEmitter`。
  - `src/lib/input/text/TiInputText.vue` —— 视图与状态接线。
  - `src/lib/input/text/ti-input-text-api.ts` —— 内部计算 hook。
- **相关文档**
  - 单行输入与字典候选：[ti-input](ti-input.md)。
  - 逐行标签数组编辑（含增删移动动作条）：[ti-input-multi-lines](ti-input-multi-lines.md)。
  - 共享 Props：[02-common-props.md](../../10.concepts/02-common-props.md)。
