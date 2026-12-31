---
title: TiInputPicker 挑选输入框
keywords: [挑选, 弹窗选择, picker, TiInputPicker, 模态选择, query, valueType, multi, 分页选择, 远程搜索, INPUT, 选项过滤]
status: done
---

# TiInputPicker 挑选输入框

## 介绍

`TiInputPicker` 是输入类（`INPUT`）的挑选输入框，源码目录 `src/lib/input/picker/`。它把
[TiInput](ti-input.md)（box3）、模态对话框、`TiList` / `TiTable` 与条件渲染的 `TiPager`
组合在一起：**普通输入框负责回显选中值，点击后缀图标弹出模态对话框，在更大空间里搜索、翻页、
单选或多选记录，确认后才提交值**。

- 候选较多、需要关键词检索，或需要多列辅助判断时选 `TiInputPicker`；轻量下拉单选优先
  [TiDroplist](ti-droplist.md)。
- **输入 `options` 本地候选**时对话框内即时过滤，**不渲染翻页器**；提供异步 `query` 回调时
  向外部按页取数，**始终渲染 `TiPager`**。
- 对话框用组件内 `<Teleport to="body">` 自有模态壳实现（保留父组件 Vue 上下文与主题变量），
  不是 `TiAppModal` 实例；底部「清除选择」按钮承担明确的清空入口，不与打开对话框的后缀图标抢位。
- 输入框**默认允许手打**（`readonly` 默认 `false`）。输入框文本主要用于回显，选择数据请通过
  对话框完成；手输规则见「手打提交规则」。

```text
TiInput（回显显示文本 + 默认 zmdi-more 后缀）
  │ 点击后缀（suffixIconFor === 'click'）且非 readonly
  ▼
模态对话框（Teleport to body，点击取消/Esc 放弃草稿）
  ├─ 顶部：关键词搜索框（打开自动聚焦，每次打开重置为 ''）
  ├─ 中部：TiList（默认）或 TiTable（viewMode='table' 或 table.columns 非空）
  ├─ 状态行：Loading / Query failed + Retry / 空结果提示（高度稳定）
  └─ 底部：TiPager（仅传了 query 才渲染）+ 清除选择 / 取消 / 确定
```

## 例子

### JSON 配置

```json
{
  "value": "b",
  "placeholder": "请选择一项",
  "options": [
    { "value": "a", "text": "Alpha", "icon": "zmdi-star" },
    { "value": "b", "text": "Beta", "icon": "zmdi-heart" },
    { "value": "c", "text": "Gamma", "icon": "zmdi-flag" }
  ]
}
```

### Vue 标签调用

`change` 载荷就是编码后的值本身（不是 `{ value }` 对象），因此用 `:value` + `@change` 显式绑定最直观：

```xml
<TiInputPicker :value="value" :options="options" placeholder="请选择一项" @change="value = $event" />
```

> Demo Playground 已通过 `exampleModel: { change: "value" }` 把 `change` 载荷自动回写到
> 示例配置 JSON 的 `value`。

## 控件参数

本组件参数主体继承自 `InputBoxProps`（类型上为 `Omit<InputBoxProps, "valueType">`，
把 box3 的 `valueType` 替换为本组件的 `'str' | 'array'`）。五个定制属性 `input` / `pager` /
`list` / `table` / `dialog` 均按各自合并优先级展开到对应子组件，组件受控的当前值、数据行、
选中模型与分页动态字段最后绑定，调用方静态配置不能覆盖它们。机械共享 Props（`className`、
`style` 等）详见 [共享 Props](../../10.concepts/02-common-props.md)。

### 数据

- **`value`（`any`，无默认值）**：当前外部值，形态由 `valueType` 与 `multi` 决定（`str` 为字符串、
  `array` 为数组）。输入框显示文本 `InputDisplayValue` 先把 `value` 解码为选中值数组，逐项按
  **已见行缓存 `_row_cache` 中的文本 → 本地 `options` 匹配项的 `getText` 文本 → `String(itemValue)`**
  顺序解析文本，多个文本用 `", "`（逗号加空格）连接展示；空值（`null`/`undefined`/`''`/`[]`）显示 `''`。
- **`valueType`（`'str' | 'array'`，默认 `'str'`）**：规定 `value` 与 `change` 载荷的编码格式，
  注意它不再是 box3 的 `valueType`（内部传给 `TiInput` 的固定为 `'val'`）：

  | `valueType` | `multi` | 选中值数组 | 输出编码值 |
  | --- | --- | --- | --- |
  | `'str'` | `false` | `['b']` | `'b'` |
  | `'str'` | `false` | `[]` | `''` |
  | `'str'` | `true` | `['a','b']` | `'a,b'` |
  | `'str'` | `true` | `[]` | `''` |
  | `'array'` | `false` | `['b']` 或 `[]` | `['b']` 或 `[]` |
  | `'array'` | `true` | `['b','a']` | `['b','a']`（新数组副本） |

  反向解码 `decodePickerValue` 规则：`valueType='array'` 时数组取副本、`null`/`undefined`/`''`
  得 `[]`、其他标量得 `[value]`；`valueType='str'` 时 `null`/`undefined`/`''` 得 `[]`，`multi` 且为
  字符串时按 `,` 切分、`trim` 各段并丢弃空段（`'a, b'` → `['a','b']`），非多选直接得 `[value]`。
  多选 `'str'` 的值顺序采用**点选顺序**（新选追加、再点取消对应项、跨页保留），空选固定 `''` / `[]`。
  **`'str'` 的分隔符是半角逗号，业务选项值本身包含英文逗号时必须改用 `valueType: 'array'`。**
  内部查找键统一为 `typeof v + ':' + String(v)`，数字 `1` 与字符串 `'1'` 互不混淆，原始类型在
  `'array'` 编码与 `select` 载荷中保留。

- **`options`（`Vars[]`，无默认值）**：本地候选选项数组，类型已收窄为数组（不再声明为 `DictInput`）。
  提供 `options` 且不传 `query` 时在对话框内做本地关键词过滤。每个候选按 `getValue` / `getText` /
  `getIcon` / `getTip` 归一化（缺省值依次回退 `value ?? id ?? uniqKey ?? key` 与
  `text ?? title ?? name`），显示文本缺省回退字符串值。`null`/`undefined` 选项值不进入对话框候选。
  **不支持字符串字典名 / `DictName` 作为对话框本地候选**：若通过运行时强制传字符串或写
  `input.options: 'my-dict'`，对话框候选为空、输入框回显退化为原始值字符串；字符串字典场景请改用 `query`。
- **选项预过滤与固定项（继承自 `InputBoxProps` 的 `BoxOptionsDataProps`，由对话框本地候选直接消费）**：
  - **`optionFilter`（`Record<string, any> | Record<string, any>[] | BoxOptionFilterMaker | "lookup"`，无默认值）**：
    在本地候选原始行上执行过滤；函数形态接收 `optionFilterVars` 返回 `(item) => boolean`。
    与 box3 字典链路不同，对话框过滤直接面向原始行，自定义字段不会因为字典标准项转换而丢失。
  - **`optionFilterVars`（`Vars`，无默认值）**：`optionFilter` 函数入参或对象模板解释上下文。
  - **`fixedOptions`（`Vars[] | (() => Vars[])`，无默认值）**：置顶到候选前部，与动态候选按
    选项值键去重，且不被 `optionFilter` 筛掉。
  - **`showCleanOption`（`boolean`，默认 `false`）**：透传给内部 `TiInput`，**不**在对话框中部
    插入 `value: null` 的清除行；对话框清空统一使用底部「清除选择」按钮。`optionKeepRaw` 同样仅
    透传给内部 `TiInput`（对话框候选本身已保留原始行引用）。流水线原理见
    [use-options-filter](../../40.features/options/use-options-filter.md)。

### 行为

- **`multi`（`boolean`，默认 `false`）**：是否多选，驱动内部 `TiList` / `TiTable` 的 `multi`，
  并决定确认时 `select` 载荷是单个原始行对象还是原始行数组。
- **`clearable`（`boolean`，默认 `true`）**：是否在对话框底部左侧显示「清除选择 / Clear」按钮；
  最终可见条件为 `clearable !== false && !readonly`。
- **`viewMode`（`'list' | 'table'`，无 `withDefaults` 默认值）**：中部视图模式。显式传入优先；
  未传时若 `table.columns` 非空自动为 `'table'`，否则为 `'list'`。
- **`readonly`（`boolean`，默认 `false`）**：最终只读为 `props.readonly || props.input?.readonly`
  （任一为真即只读）。只读时点击后缀不打开对话框、手输与清除均不产生改动，也不显示「清除选择」按钮。

**`options` 本地模式与 `query` 远程模式的区别**：

- 本地模式（未传 `query`）：对预过滤后的候选做同步大小写不敏感关键词过滤，匹配显示 `text` 或
  字符串 `value`；关键词 `trim` 后为空显示全部候选；DOM 中不存在 `.ti-pager`。
- 远程模式（传入 `query`）：搜索关键词变化使用 **300ms 防抖**，触发时把页码重置为 `1`；打开对话框
  的首次查询**立即执行不延迟**。翻页改 `pageNumber`（页码不变不重复请求）；改页大小改当前页大小并把
  页码重置为 `1`（与当前页大小相同则忽略；若外部连续触发多个分页事件，内部请求序号守卫保证只落地
  最后一次响应）。`pageSize` 非有限数或向下取整后小于 `1`（含 `0.5`）回退 `20`，小数向下取整。
- 远程竞态与生命周期守卫：每次请求递增内部 `_request_seq`，响应返回时仅当序号仍为最新**且对话框
  仍打开**才写入当前页数据与分页状态并写入行缓存；旧响应、关闭后的迟到响应直接丢弃。`query` reject
  或抛错会被捕获（不产生 unhandled rejection），状态行显示英文 `Query failed` 与重试按钮，点击
  按当前查询参数立即重新查询。加载与查询期间旧列表保留，直到最新成功响应替换；空结果显示
  `No matching items`（中文 `没有匹配项`）。

### 外观

- **`input`（`InputBoxProps`，无默认值）**：传给内部 `TiInput`（box3）的配置。
  内置默认 `suffixIcon: 'zmdi-more'`、`suffixIconFor: 'click'`、`tipShowTime: () => false`
  （避免 box3 下拉提示层盖在对话框上）、`width: '100%'`、`valueType: 'val'`。
  `props.input.value` 与 `props.input.valueType` 被忽略，当前值固定绑定为 `InputDisplayValue`。
  后缀点击行为与 box3 一致：仅当最终 `suffixIconFor === 'click'` 时 box3 发出
  `click:suffix-icon` 由本组件打开对话框；若 `input.suffixIconFor` 传了函数，box3 只调用该函数，
  本组件不覆盖也不自动弹窗。若配 `input.suffixIconFor: 'clear'`，点清空图标走 box3 清空并发
  `change(null)`，本组件规范化为空编码值。默认对话框后缀图标与清空图标互不抢位。
  `input.options` 作为对话框本地候选时也只支持数组（字符串字典名限制见上方 `options`）。
  根元素 `.ti-input-picker` 消费合并 `className` 与 `style`（不转发到内部 `TiInput`）。
  注意组件只显式声明 `change` / `select` 事件，**不再透传 `@click:prefix-icon` 等 box3 事件监听**；
  需要前缀图标自定义行为请使用 `input.prefixIconFor` 函数回调（或 `input` 中合法的 box3 回调配置）。
  另外 `list`/`table` 中涉及选择变更拦截的回调（如 `table.canChangeSelection`）会被对话框草稿模型
  接管而不直接作用于行点击草稿；行内的按钮、链接、输入框、勾选框 input 与树展开指示器
  `.as-indicator` 点击会正常放行给目标控件自身，不会被祖先捕获拦截而误改草稿。
- **`list`（`Partial<ListProps>`，无默认值）**：传给中部 `TiList` 的外观与行为配置，如
  `textFormat`、`showIndexFrom`、`borderStyle`、`size`、`canHover` 等。组件受控字段为
  `data`（当前候选视图行）、`multi`、`showChecker`（未显式指定时随 `multi`）、`getId`/`getText`/
  `getIcon`/`getTip`、`currentId`/`checkedIds`。`list.data` 不生效；`list.getText` 若提供会应用到
  候选原始行生成显示文本。`list` 默认带 `fit-parent` 以填充对话框中部区域。
- **`table`（`Partial<TableProps>`，无默认值）**：传给中部 `TiTable` 的配置。`table.columns`
  提供表格列（列字段用 `name`，见 `ColumnRefer`）；未传 `columns` 且处于表格模式时，组件根据首行
  原始字段生成至多 4 个简单列，或兜底 `[{ name: 'text', title: 'Name' }]`。`table.data` 由当前页
  原始行覆盖，`multi` 统一驱动多选，`getId` 按行选项值（`toPickerRowKey`）计算，`currentId`/
  `checkedIds` 由草稿选中集驱动。默认 `editable: false`（防单元格编辑器抢点击，可在 `table.editable`
  覆盖）与 `showChecker: multi`；根高度固定 `100%` 并合并 `table.style`。
- **`pager`（`Partial<PagerProps>`，无默认值）**：传给底部 `TiPager` 的配置（仅 `query` 模式渲染，
  即使只有一页也渲染），如 `mode`、`brief`、`showText`、`canAskPageSize`、`maxShowPages`。
  动态字段 `pageNumber`、`pageSize`、`pageCount`、`totalCount`、`count` 始终由内部状态覆盖
  `pager` 中的同名静态值。监听 `change-page-number`（载荷为数字页码）与 `change-page-size`
  （载荷为数字页大小）。
- **`dialog`（`AppModalProps`，无默认值）**：自有模态壳外观配置。支持生效字段与默认值：
  - `title`：默认 `'i18n:ti-input-picker-dialog-title'`（en `Select` / zh_cn `选择`）；纯文本原样显示，
    `i18n:` 键经 `I18n.text` 翻译。
  - `icon`：默认 `'zmdi-more'`（标题左侧 `TiIcon`）。
  - `type`：默认 `'primary'`（确定按钮 `colorMode="box"` 逻辑色与对话框 `is-*` 类）。
  - `width`（默认 `'860px'`）、`height`（默认 `'560px'`）、`minWidth`（默认 `'480px'`）、
    `minHeight`（默认 `'320px'`）、`maxWidth`（默认 `'92vw'`）、`maxHeight`（默认 `'90vh'`）：
    尺寸直接写入对话框内联样式，`dialog.style` 最后合并。
  - `position`：默认 `'center'`，支持 `PopPosition`（如 `top`、`bottom`、`left-top` 等）的
    flex 对齐定位。
  - `clickMaskToClose`：默认 **`false`**（防误触丢失草稿）；传 `true` 点击遮罩视同取消。
  - `escToClose`：默认 `true`；显式传 `false` 时按 Esc 不关闭。
  - `textOk`（默认 `'i18n:ok'`）、`textCancel`（默认 `'i18n:cancel'`）：传给 `TiButton` 的按钮文字，
    支持 `i18n:`；传 `null` 可隐藏对应按钮。
  - `comConf`、`model`、`result`、`actions`、`ok`、`cancel`、`beforeClose` 等 `TiAppModal` 内部接管字段
    **不消费**，内部草稿状态、主体渲染与关闭逻辑由本组件固定控制。

**五个定制属性合并优先级**（从左到右优先级递增，右侧覆盖左侧同名配置）：

| 定制属性 | 目标子组件 | 合并优先级 |
| --- | --- | --- |
| `input` | `TiInput` | 内置默认 < 顶层 InputBoxProps < input < 受控绑定 |
| `list` | `TiList` | 内置默认 < list < 数据与选中受控 |
| `table` | `TiTable` | 内置默认 < table < 数据/列/选中受控 |
| `pager` | `TiPager` | 内置默认 < pager < 动态分页状态 |
| `dialog` | 自有模态壳 | 壳内固定接线 < dialog 外观尺寸字段 |

### 回调

- **远程取数回调 `query`**：签名与完整示例见上方「数据」小节；它是取数函数而非事件回调。
- **后缀与选项回调**：`input.suffixIconFor` 为函数时由内部 `TiInput` 调用并收到 box3 API 参数；
  顶层 `onValueChange` 透传给内部 `TiInput`（手输提交时 box3 先调用它再 emit 内部 `change`）。
  本组件自身无额外 `onXxx` 函数 Props。

`query` 入参与返回类型定义：

```ts
export type InputPickerQuery = {
  keyword: string;
  pageNumber: number; // 从 1 开始
  pageSize: number;
  vars?: Vars; // 来自 queryVars
};

export type InputPickerQueryResult = {
  data: Vars[]; // 当前页原始行数据
  totalCount: number;
  pageCount?: number; // 缺省 Math.ceil(totalCount / pageSize)
  count?: number; // 缺省 data.length
};
```

完整 TypeScript 远程查询用法（模拟 137 条记录，150ms 延迟，带关键词过滤与分页切片）：

```ts
import type { InputPickerProps, InputPickerQueryResult } from "@site0/tijs";

const allRows = Array.from({ length: 137 }, (_, i) => ({
  value: `id-${i + 1}`,
  text: `Item ${i + 1}`,
  code: `C-${String(i + 1).padStart(3, "0")}`,
}));

const props: InputPickerProps = {
  multi: true,
  valueType: "array",
  pageSize: 20,
  queryVars: { scope: "demo" },
  query: ({ keyword, pageNumber, pageSize, vars }) => {
    return new Promise<InputPickerQueryResult>((resolve) => {
      setTimeout(() => {
        const kw = keyword.trim().toLowerCase();
        const filtered = kw
          ? allRows.filter((r) => r.text.toLowerCase().includes(kw) || r.code.toLowerCase().includes(kw))
          : allRows;
        const start = (pageNumber - 1) * pageSize;
        resolve({
          data: filtered.slice(start, start + pageSize),
          totalCount: filtered.length,
        });
      }, 150);
    });
  },
  table: {
    columns: [
      { name: "code", title: "Code" },
      { name: "text", title: "Name" },
    ],
  },
};
```

### 嵌套

本组件未提供插槽，内容（搜索框、候选列表/表格、状态行、分页器、底部按钮）由数据与配置属性决定；
内部 `TiList` / `TiTable` / `TiInput` 的插槽也不向外转发。

### 事件

- **`change`**：载荷为**编码后的值本身**（`string | any[]`，正常为 `str` 字符串或 `array` 数组），
  不是 `{ value }` 包装对象。触发时机：点「确定」、单选双击行、点「清除选择」、手输提交。
  仅当编码值与当前 `props.value` 不 deep-equal 时发出；同一次确认若有非空选中项，**先 `emit('change')`
  再 `emit('select')`，最后关闭对话框**。
- **`select`**：仅在**对话框确认（含单选双击）且草稿非空**时发出，载荷为选中**原始行数据**：
  `multi=false` 为原始行对象，`multi=true` 为原始行数组（按点选/保留顺序，跨页选中的行从行缓存取回
  原始行引用）。清空、取消与手输均不发出 `select`。

**草稿与关闭交互语义**：打开对话框时从 `props.value` 重新解码草稿 `_draft_values`，搜索词重置 `''`、
页码重置 `1`、页大小重置为规整后的 `props.pageSize`；点选行只改草稿，不改外部 `value`。

| 交互 | 行为结果 | 是否 emit |
| --- | --- | --- |
| 单击行/勾选框 | 改草稿（单选替换、多选切换） | 不发 |
| 点「确定」 | 提交编码值并关闭 | 值变发 change；非空再发 select |
| 单选双击行 | 选中该行并立即提交关闭 | 同「确定」 |
| 多选双击行 | 不直接关闭 | 不发（仅前序单击改草稿） |
| 点「清除选择」 | 清空草稿并关闭 | 仅值变发 change（''/[]），不发 select |
| 取消按钮 / 右上 X | 放弃草稿并关闭 | 不发 |
| 按 Esc | 放弃草稿并关闭（escToClose 可关） | 不发 |
| 点遮罩 | 默认不关闭；clickMaskToClose=true 时取消 | 不发 |

**手打提交规则**：输入框 `:value` 绑定回显文本，手输走 `TiInput` 的 `@change`（box3 在原生 `change`
且非 Enter/Tab 预提交冲突时提交，清空后缀走 `clear` 路径）：

- 输入为空串：输出空编码值（`str` 为 `''`，`array` 为 `[]`）。
- 输入与某候选显示文本**精确相等**：取该候选的 option value 后编码（例如输入 `'Apple'` 且该项
  `value='apple'`，`str` 输出 `'apple'`，`array` 输出 `['apple']`）。
- 其余 `valueType='str'` 且 `multi=true`：把输入按 `,` 切分、`trim`、去空段后重新以 `,` 拼接
  （`'a, b,,'` → `'a,b'`）。
- 其余情况：`str` 输出手输原字符串；`array` 把非空输入包成单元素数组（`'a, b'` → `['a, b']`，
  若希望手输多段自动拆成多元素请用 `str` 多选或在业务侧处理）。
- 所有路径都先与 `props.value` 做 `_.isEqual` 比较，未变化不 emit；手输不发 `select`。

## 更多例子

源码共 6 个示例，Playground 中 `change` 均回写到配置 JSON 的 `value`。

### 本地单选列表（`simple`）

**JSON 配置**

```json
{
  "value": "apple",
  "placeholder": "i18n:ti-input-picker-placeholder",
  "options": [
    { "value": "apple", "text": "Apple", "icon": "zmdi-label", "tip": "Crisp fruit" },
    { "value": "banana", "text": "Banana", "icon": "zmdi-label", "tip": "Yellow fruit" }
  ]
}
```

**Vue 标签**

```xml
<TiInputPicker value="apple" :options="options" placeholder="i18n:ti-input-picker-placeholder" />
```

> `src/lib/input/picker/example/ex-simple.ts`（exampleProps key：`simple`）

### 本地多选 `str`（`multi_str`）

**JSON 配置**

```json
{
  "value": "apple,banana",
  "multi": true,
  "valueType": "str",
  "placeholder": "i18n:ti-input-picker-placeholder",
  "options": [
    { "value": "apple", "text": "Apple", "icon": "zmdi-label", "tip": "Crisp fruit" },
    { "value": "banana", "text": "Banana", "icon": "zmdi-label", "tip": "Yellow fruit" }
  ]
}
```

**Vue 标签**

```xml
<TiInputPicker value="apple,banana" multi value-type="str" :options="options" />
```

> `src/lib/input/picker/example/ex-multi-str.ts`（exampleProps key：`multi_str`）

### 异步分页查询单选（`query_list`）

源例在 `comConf` 工厂闭包内生成 137 条记录并提供带 180ms 延迟的 `query`；因 `query` 是函数，静态
JSON 无法表达，下面给出等价的精简可运行 TS 配置（仅把模拟记录缩到 25 条以便最小运行，分页语义不变）。

**TS 配置**

```ts
const rows = Array.from({ length: 25 }, (_, i) => ({
  value: `rec-${i + 1}`,
  text: `Record ${i + 1}`,
}));

export default {
  value: "",
  pageSize: 20,
  query: async ({ keyword, pageNumber, pageSize }: any) => {
    const kw = keyword.trim().toLowerCase();
    const hit = kw ? rows.filter((r) => r.text.toLowerCase().includes(kw)) : rows;
    const start = (pageNumber - 1) * pageSize;
    return { data: hit.slice(start, start + pageSize), totalCount: hit.length };
  },
};
```

**Vue 标签**

```xml
<TiInputPicker :value="value" :query="query" :page-size="20" @change="value = $event" />
```

> `src/lib/input/picker/example/ex-query-list.ts`（exampleProps key：`query_list`）

### 异步跨页多选 `str`（`query_multi_str`）

与 `query_list` 相同的延迟模拟数据，开启 `multi: true` 跨页勾选后按点选顺序以半角逗号拼合提交，
跨页已选项在翻页与过滤时不丢失（草稿只随确认/清除提交）。

**TS 配置**

```ts
const rows = Array.from({ length: 25 }, (_, i) => ({
  value: `rec-${i + 1}`,
  text: `Record ${i + 1}`,
}));

export default {
  value: "",
  multi: true,
  valueType: "str",
  pageSize: 20,
  query: async ({ keyword, pageNumber, pageSize }: any) => {
    const kw = keyword.trim().toLowerCase();
    const hit = kw ? rows.filter((r) => r.text.toLowerCase().includes(kw)) : rows;
    const start = (pageNumber - 1) * pageSize;
    return { data: hit.slice(start, start + pageSize), totalCount: hit.length };
  },
};
```

**Vue 标签**

```xml
<TiInputPicker value="" multi value-type="str" :query="query" @change="onChange" />
```

> `src/lib/input/picker/example/ex-query-multi-str.ts`（exampleProps key：`query_multi_str`）

### 表格列多选 `array`（`table_multi`）

原始行带 `code/name/category` 字段，用 `getValue="code"`、`getText="name"` 指定值与文本映射，
`valueType="array"` 输出代码数组，确认时 `select` 给出完整原始行。表格示例同样保留 6 个候选中的前 2 项，
初值 `["CN"]` 落在候选内（源例传了 `viewMode: "table"`，此处等价保留，仅靠 `table.columns` 也会自动表格）。

**JSON 配置**

```json
{
  "value": ["CN"],
  "options": [
    { "code": "CN", "name": "China", "category": "Asia" },
    { "code": "JP", "name": "Japan", "category": "Asia" }
  ],
  "multi": true,
  "valueType": "array",
  "viewMode": "table",
  "getValue": "code",
  "getText": "name",
  "table": {
    "columns": [
      { "name": "code", "title": "Code" },
      { "name": "name", "title": "Name" },
      { "name": "category", "title": "Category" }
    ]
  }
}
```

**Vue 标签**

```xml
<TiInputPicker
  :value="['CN']"
  :options="options"
  multi
  value-type="array"
  view-mode="table"
  get-value="code"
  get-text="name"
  :table="table" />
```

> `src/lib/input/picker/example/ex-table-multi.ts`（exampleProps key：`table_multi`）

### 输入框定制与手输（`input_custom`）

通过 `input` 覆盖默认提示语与后缀图标为 `zmdi-star`（保留 `suffixIconFor: 'click'` 所以点星形后缀仍弹窗），
输入框留空显示定制 placeholder，也可直接手输文本回车/失焦提交。源例 `options` 为 8 项水果，这里精简为前 2 项。

**JSON 配置**

```json
{
  "value": "",
  "options": [
    { "value": "apple", "text": "Apple", "icon": "zmdi-label", "tip": "Crisp fruit" },
    { "value": "banana", "text": "Banana", "icon": "zmdi-label", "tip": "Yellow fruit" }
  ],
  "input": {
    "placeholder": "Type or click star icon",
    "suffixIcon": "zmdi-star",
    "boxFontSize": "m"
  }
}
```

**Vue 标签**

```xml
<TiInputPicker value="" :options="options" :input="inputConf" @change="onChange" />
```

> `src/lib/input/picker/example/ex-input-custom.ts`（exampleProps key：`input_custom`）

## 总结

`TiInputPicker` 面向「候选多、需要搜索或表格列判断」的选择场景：本地数组 `options` 在对话框内即时
过滤且没有分页条，传入 `query` 则变成带 300ms 防抖、竞态序号守卫和错误重试的服务端分页挑选。点选只改
对话框草稿，确认/双击/清除才按 `valueType` 编码提交并发 `change`（非空确认再按固定顺序发 `select`
原始行）。业务选项值本身含英文逗号时务必用 `valueType: 'array'`；跨页初始值若尚未被任何一次查询见过，
输入框回显暂时回退为 `String(value)`，见过一次后即从行缓存解析为显示文本。

## 延伸阅读

- **源码入口**
  - `src/lib/input/picker/ti-input-picker-index.ts` —— 注册信息组装与类型导出。
  - `src/lib/input/picker/ti-input-picker-meta.ts` —— i18n、`exampleModel` 与 6 个示例元数据。
  - `src/lib/input/picker/ti-input-picker-types.ts` —— `InputPickerProps` / `InputPickerEmitter` / `InputPickerQuery` 类型。
  - `src/lib/input/picker/TiInputPicker.vue` —— 输入框、Teleport 模态壳与子组件接线。
  - `src/lib/input/picker/use-input-picker-api.ts` —— 草稿、解码显示、防抖竞态与分页状态机。
  - `src/lib/input/picker/support/picker-value.ts` —— 值解码/编码、手输规范化与页大小纯函数。
  - `src/lib/input/picker/support/picker-options.ts` —— 本地过滤纯函数、行键与兜底列生成。
- **相关文档**
  - [TiInput 输入框](ti-input.md) —— 内部输入框底座与 box3 后缀图标/change 时机。
  - [TiDroplist 下拉列表](ti-droplist.md) —— 轻量下拉单选替代方案。
  - [use-options-filter](../../40.features/options/use-options-filter.md) —— 本地候选预过滤规则。
  - [动态选项与级联过滤](../../40.features/options/options-cascade.md) —— `optionFilter` 使用场景。
  - [共享 Props](../../10.concepts/02-common-props.md) —— `className`、`style` 等公共属性。
