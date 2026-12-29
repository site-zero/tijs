---
title: 字典模型
keywords: [字典, Dicts, 选项, options, 静态字典, 动态字典, 动态选项, 依赖选项, 级联, 联动, optionFilter, linkFields]
status: draft
---

# 字典模型

## 要解决的问题

下拉框、单选列表、多选列表、评分、传输框这类控件都面临同一个问题：**选项来自哪里、
选中值怎么翻译成显示文本**。选项可能是：

- 写死在组件配置里的静态数组；
- 调用后端接口按关键字查询；
- 从一份大字典里按条件过滤出子集；
- 依赖当前表单上下文（例如"先选国家，再选省份"）：可能要换一份字典、要从同一份字典里筛子集，
  或者要在父字段变化时清掉子字段旧值——这是三件事，见下文「依赖表单上下文的三种做法」。

如果每个控件各自实现数据加载、缓存、值到文本/图标/提示的转换，口径会完全失控。
TiJS 用统一的 **字典（Dict）模型** 承载选项数据集与取值转换，控件只消费字典实例。

不知道从哪个 Prop 下手时，先按任务查 [任务索引](../TASK-INDEX.md)；选项级联的选型与完整示例见
[动态选项与级联过滤](../40.features/options/options-cascade.md)。

## 解决思路

### 两层数据形态

```text
原始数据 T[]（后端返回/静态数组，字段名任意）
        │  getItemText / getItemIcon / getItemTip / getItemValue 抽取
        ▼
标准项 DictItem<V>（{ value, text, icon, tip }）
        │  toOptionItem()
        ▼
控件可直接渲染的 OptionItem
```

`IDict<T, V>` 同时提供两套方法：`getData / getItem / queryData / getChildren` 返回
原始项；`getStdData / getStdItem / queryStdData / getStdChildren` 与 `checkStdItem` 返回标准
`DictItem`（内部桥接 `getData`/`queryData`/`getChildren`/`checkItem` 后逐项 `toStdItem`，
见 `src/core/dict/dict-abstract.ts:18-80`）；`getStdItem(val)` 在底层 `getItem` 返回空时给
`undefined`，命中时给 `toStdItem(it)`。标准项构造完成后可通过 `toOptionItem()` 转为控件选项对象。

### 字典接口：`IDict`

**异步数据方法**（参数里都可带 `AbortSignal`，但它只是向下透传给底层 `data/query/item`
函数的参数；字典缓存命中分支与默认匹配器 `dft_get_item`/`dft_is_matched` 自身**不主动检查**
`signal.aborted`，能否真正中止网络请求取决于底层加载器是否监听 `signal`）：

- **`getData(force?, signal?)`** —— 取全部数据（`dict-impl.ts:68-102`）：`_.isEmpty(_cache_data)`
  为真或 `force=true` 时调底层 `data` 加载；因此**非空数组缓存**直接复用，**空数组结果**（`_.isEmpty([])`
  为真）下一次普通 `getData()` 仍会重新加载。加载期间并发进入的调用进入 `__loading_resolves`
  队列、完成后统一唤醒；返回的是 `_.cloneDeep(_cache_data)` 副本，改返回数据不污染缓存。
  加载时还会按行值填充 `_cache_item`（键由内部 `_get_value(it, -1)` 抽取）。
- **`getItem(val, signal?)`** —— 先查 `_cache_item.get(val)`（`dict-impl.ts:104-115`），命中缓存
  直接返回且**不调用 `item` 加载器**；未命中才调 `_item`，非空结果按**请求的 `val`** 写入
  `_cache_item`。**`checkItem(val, signal?)`** 同样先查缓存再查 loader，但最终仍无项时抛错
  reject——抛出的是**字符串** `'Item NoExists: ' + val`（`dict-impl.ts:128-146`），不是 `Error` 实例。
- **`queryData(args, signal?)`** —— 按输入查询候选（`dict-impl.ts:117-122`、`dict-impl-dft.ts:36-55,81-111`、
  `dict-options.ts:32-59`）：`_.isEmpty(args)`（如 `undefined`/`''`/`[]`/`{}`）直接走全量
  `getData(false, signal)`；非空参数交给 `_query` 三种形态：
  - 未配 `query`：用默认 `dft_query` + `isMatched`。字符串走 `text`/`value` 小写包含、`^` 开头正则、
    `[...]`/`(...)` 区间匹配；非字符串走 `Match.parse(val)` 测试 `std.value` 或 `std.text`
    （注意 `{ hint: 'A' }` 这种对象会被当成字段 `hint` 的 Match 条件，通常返回 `[]`）。
  - `setup.query` 是函数：原样透传为 `(dict, args, signal)`，入参形态由该函数约定。
  - `setup.query` 是非函数真值：走 `_gen_data_query`——**忽略配置内容本身**，对传入的整个 `input`
    做 `_.trim(input).toLowerCase()` 后逐行 `isMatched`（对象 `input` 会被 trim 成 `"[object object]"`，
    首 `[` 尾 `]` 形似区间串而误命中全部行）。

  类型上有个小差异：`IDict.queryData` 声明为 `QueryItems<T, any>`（入参 `input: any`，`dict-types.ts:108,145`），
  而 `AbstractDict`/`DictImpl` 方法签名写的是 `queryData(args: any[], ...)`（`dict-abstract.ts:8`、
  `dict-impl.ts:117`）。用 `TiDict`/`IDict` 类型时传字符串 `hint` 或对象都能过 TS 检查，但只有字符串参数
  在默认与配置查询下语义明确——查询关键字统一写 `dict.queryData(hint ?? '')`（空串因 `_.isEmpty` 回退全量），
  对照测试见 `src/test/core/dict.simple.test.ts:39-52` 与 `src/test/core/dict-match-item.test.ts`。
- **`getChildren(v, signal?)`** —— 取子级（默认实现返回空数组）。

**异步文本/图标读取**：

- **`getText / getTip / getIcon(val): Promise<string>`** —— 它们**不是同步方法**：内部先 `checkItem`
  （`dict-abstract.ts:82-111`、`dict-impl.ts:162-192`），未命中会随 `checkItem` 一起 **reject 字符串**
  `'Item NoExists: ' + val`，调用方必须 `await` 并处理拒绝。

**同步转换与工具方法**：

- **`toStdItem(it, index?)`** —— 原始项转标准项（`index` 形参默认 `-1`，但实际下标传递见下方 `value?` 说明）。
- **`getItemValue / getItemText / getItemTip / getItemIcon(it)`** —— 直接从原始项抽取字段。
- **`isMatched(item, val)`** —— 判定原始项是否匹配查询条件。
- **`clearCache()`** —— 清空 `_cache_data` 与 `_cache_item`。

### 字典配置：`DictSetup`

`Dicts.makeDictOptions(setup)` 把一份简化配置编译成 `DictOptions`（`ti-dict.ts:30-65`、
`dict-options.ts`）：

- **`data`** —— 静态数组，或异步加载函数（必填）。
- **`query?`** —— 查询函数或匹配配置；未声明时用默认 `dft_query` 匹配逻辑遍历已加载数据（三种分支见上）。
- **`item?`** —— 自定义单项加载器有三种形态（`ti-dict.ts:41-43`、`dict-options.ts:6-30`）：
  1. **不传**：用默认 `dft_get_item()`（`dict-impl-dft.ts:13-34`），遍历 `getData` 行，以
     `getItemValue(li, i)` 与 `val` 做 `v == val || _.isEqual(v, val)` 比较，命中返回该行、否则
     `undefined`（不检查 `signal.aborted`）。
  2. **函数**：原样作为 `(dict, val, signal) => Promise<row | undefined>` 加载器透传，**按传入的
     `val` 查项**——需要按值精确查项时推荐用函数形态。
  3. **`Match` 匹配对象/条件（非函数）**：在 `makeDictOptions` 时执行一次 `Match.parse(input)`
     得到**固定匹配条件** `am`；生成的 loader **忽略 `getItem(val)` 传入的 `_val`**，在
     `getData` 列表里返回**首个** `am.test(li)` 命中的原始行；没有任何行匹配时 `resolve(undefined)`。
     该 loader 同样只在 `_cache_item` 未命中该请求 `val` 时才会被调用，且命中结果会按**请求的
     `val`** 写入 `_cache_item`（`dict-impl.ts:104-110`）。

  > 缺陷修复说明：旧版本 Match 形态在命中分支只做了 `re = li; return;` 而没有 `resolve`，导致
  > 命中时 Promise 永久 pending；本版本已修为 `resolve(li)`，命中/未命中都能正常结束。另注意该
  > loader 的 Promise 执行器未接 `reject` 回调：若底层 `getData` reject 会产生未处理拒绝并导致
  > 外层 Promise 悬挂，因此自定义 `data` 加载器应自行妥善处理加载错误。

  `value?` 与 `text? / icon? / tip?` 是展示/取值字段映射：`value` 支持字段路径或函数（缺省 `'value'`），
  `text`/`icon`/`tip` 缺省分别为 `'text' / 'icon' / 'tip'`。

  **关于 `row-<index>` 回退的真实边界**：`ti-dict.ts:53-61` 的 `getValue(item, index)` 在值字段为
  `nil` 且 `index >= 0` 时确实返回 `` `row-${index}` ``——但这只在**直接调用**
  `makeDictOptions(setup).getValue(item, 0)` 时出现。标准 `DictImpl` 链上，`getItemValue(it)` 恒传
  `-1` 且忽略调用方传入的第二参（`dict-impl.ts:148-150`），`toStdItem`（`dict-abstract.ts:113-118`）、
  `getStdData`/`queryStdData`/`getStdChildren`（`_.map` 回调不传下标）以及 `getData` 填 `_cache_item`
  也都传 `-1`。所以缺 `value` 字段的行在标准公开链上得到的是 **`undefined`** 而非 `row-0`（多行
  缺值还会让 `_cache_item` 的 `undefined` 键互相覆盖）；自定义 `value` 函数在 `getItemValue` 链上
  收到的 `index` 同样恒为 `-1`。生产配置务必显式提供稳定 `value` 字段名或函数。

一个可独立运行的最小示例，对比三种 `item` 形态与字段映射（完整类型检查与 smoke 用例见
`src/test/features/dict-value-doc-examples.test.ts`）：

```ts
import { Dicts } from "@site0/tijs";
import type { TiDict } from "@site0/tijs";

async function main() {
  const rows = [
    { id: 1, name: "Alpha", role: "user" },
    { id: 2, name: "Beta", role: "admin" },
    { id: 3, name: "Gamma", role: "admin" },
  ];

  // 1. 默认 item：用 value: "id" 映射按值查找（宽松相等 / isEqual）
  const byValue = Dicts.createDict(
    Dicts.makeDictOptions({ data: rows, value: "id", text: "name" }),
  );
  const hitDefault = await byValue.getItem(2); // { id: 2, name: "Beta", role: "admin" }

  // 2. 函数 item：按 getItem(val) 传入的 val 自定义查项
  const byFn = Dicts.createDict(
    Dicts.makeDictOptions({
      data: rows,
      value: "id",
      text: "name",
      item: async (dict: TiDict, val: number) => {
        const list = await dict.getData();
        return list.find((r: any) => r.id === val);
      },
    }),
  );
  const hitFn = await byFn.getItem(1); // { id: 1, name: "Alpha", role: "user" }

  // 3. Match item：固定条件 { role: "admin" }，忽略 getItem(999) 的 999，取首匹配行
  const byMatch = Dicts.createDict(
    Dicts.makeDictOptions({
      data: rows,
      value: "id",
      text: "name",
      item: { role: "admin" },
    }),
  );
  const hitMatch = await byMatch.getItem(999); // { id: 2, name: "Beta", role: "admin" }

  // 4. 固定 Match 无任何行命中时正常 resolve undefined
  const noMatch = Dicts.createDict(
    Dicts.makeDictOptions({ data: rows, item: { role: "nobody" } }),
  );
  const missMatch = await noMatch.getItem(1); // undefined

  if (hitDefault?.name !== "Beta" || hitFn?.id !== 1 || hitMatch?.id !== 2 || missMatch !== undefined) {
    throw new Error("dict item example assertion failed");
  }
}

void main();
```

### 静态字典与动态字典

`Dicts` 命名空间维护两类注册表：

**静态字典**（`DictFactoryImpl`）：按名字缓存实例。

- **`createDict(options, name?)`** —— 新建并（可选）缓存；同名会被替换。
- **`getOrCreate(options, name?)`** —— 已存在则返回缓存实例。
- **`setDict / getDict / checkDict / hasDict(name)`** —— 注册、查询、强制查询、判断存在。
  `checkDict` 未注册时抛 `Error("Dictionay<...> NOT Exists!!!")`（`dict-factory.ts:32-36`）。
- **`wrapDict(dict, options)`** —— 在不改原实例的前提下，包裹一层新的取值规则。

**动态字典**（`DynDictFactoryImpl`）：同一个字典类型按上下文键生成多份实例。

- **`createDynamicDict(creator, name)`** —— 注册工厂函数 `(vars) => IDict`。
- **`getDynamicDict(name, key, vars)`** —— 按 `name.key` 取实例，不存在则调用工厂生成；
  **`checkDynamicDict`** 取不到直接抛错。

实例缓存键形如 `pet.cat`、`foo.A`；`key` 为数组时用 `.` 拼接成多级键。`vars` 只作为工厂入参，
**不参与缓存键**：同一 `name.key` 即使 `vars` 变了也复用旧实例；不同 key 各自缓存，当前没有淘汰机制。

### 字典名解析

控件 `options` 传入字符串时，先去掉 `#` 或 `@Dict:` 前缀（`dictReferName`），再由
`explainDictName` 解析出结构化字典名：

| 写法 | 含义 |
| --- | --- |
| `"pet"` | 静态字典 `pet` |
| `"pet:.icon"` | 解析出 `name: "pet"`、`vkey: ".icon"` |
| `"pet(dog)"` | 解析出 `name: "pet"`、`args: ["dog"]` |
| `"pet(dog, 12)"` | 解析出 `args: ["dog", 12]` |
| `"pet(=age)"` | 动态字典，键取自上下文 `dictVars.age` |
| `"pet(=age):.icon"` | 动态字典 + `vkey: ".icon"`（当前未消费） |

解析结果 `DictName` 包含 `name / args / vkey / dynamic / dictKey`。当前 `useOptions` / `useDict`
只读取 `name`、`dynamic`、`dictKey`：`args` 不会自动拿去过滤子集（要按父字段筛子集请用
`optionFilter`），`vkey` 也不会改变展示字段（展示字段用 `getText` / `getIcon` / `DictSetup.text`
等指定）。恰好一个以 `=` 开头的参数才判定为动态字典。动态字典缺少对应上下文键时，
`useOptions` / `useDict` 返回 `undefined`，不抛错；空串、`0`、`false` 也按 `if (!key)` 视为缺键。

### 依赖表单上下文的三种做法

「选项依赖当前表单上下文」在 TiJS 里对应三个不同机制，不要混为一谈：

- **动态字典**：父字段值决定**用哪一份字典**。`options: "#Provinces(=country)"` + `dictVars: { country: "=country" }`，
  `explainDictName` 把 `(=country)` 解析为 `dynamic: true`、`dictKey: "country"`；`useOptions` / `useDict`
  用 `dictVars.country` 调 `checkDynamicDict(name, key, vars)`，同一个 `name.key` 复用同一实例。适合不同父值
  对应不同数据集，或需要按父值向后端查询。字段配置里要开 `dynamic: true` 才会把 `dictVars` 的 `=country`
  解释成真实值。完整示例见 [options-cascade 方案 B](../40.features/options/options-cascade.md)。
- **`optionFilter`**：字典只有一份，按父字段值**筛子集**。字段配置开 `dynamic: true` 先解释
  `optionFilter: { type: "=cate0" }`，再由 [use-options-filter](../40.features/options/use-options-filter.md)
  在候选列表上过滤。适合同一份字典按分组字段显示子集，完整示例见
  [options-cascade 方案 A](../40.features/options/options-cascade.md)。
- **`linkFields`**：父字段变化后**改子字段的值**（最常见是清空旧值）。它是 `TiForm` / `TiGridFields`
  容器的 prop，由 [use-field-change](../40.features/field/use-field-change.md) 在字段变更流水线里调用，
  不负责生成或过滤候选。完整示例见 [options-cascade 方案 C](../40.features/options/options-cascade.md)。

关键区别：**动态字典与 `optionFilter` 只换候选，不会自动清空当前值；`linkFields` 只改值，不会过滤
候选。** 典型的二级下拉要同时用到「过滤候选」与「清旧值」。

### 控件消费方式

选项型控件通过 `OptionsProps`（或字段名不同的 `DictProps`）接入字典：

- **`options?`** —— 三种形态：原始数组、`DictSetup` 配置对象、字典名字符串/`DictName`。
- **`dictVars?: Vars`** —— 动态字典的上下文变量。
- **`mustInOptions?: boolean`** —— 「值必须在候选内」的声明字段，但**各消费链读取它的位置和
  未命中处理完全不同**，不存在跨组件统一口径（对照表见下）。
- **`getOptionIcon / getOptionText / getOptionTip / getOptionValue?`**
  —— 字段路径或自定义转换函数，**只对 `options` 为原始数组的分支生效**（传给 `makeDictOptions`
  的 `icon/text/tip/value`）；`options` 为 `DictSetup` 对象时走 `makeDictOptions(options)`，这四个
  `getOption*` 被忽略，字段映射以 `DictSetup` 自身的 `value/text/icon/tip` 为准（`use-options.ts:50-65`）。
  `useDict` 的 `getIcon/getText/getTip/getValue` 同理只在数组分支生效（`use-dict.ts:46-61`）。

`useOptions(props)` 只负责根据 `options` 构建并返回 `{ dict }`，自身**不读取也不转发** `mustInOptions`。
`useDict` 是带 `getText/getTip/getIcon/getValue` 转换覆盖能力的同类构建器，直接返回 `TiDict`。

**独立 hook 与现行组件消费链不要混为一谈**：

- `useValueInput` 当前**只被 `useValueBox` 内部聚合调用**，而 `useValueBox` 在全仓库**没有任何组件调用方**
  （`use-value-box.ts:208-209`、`use-value-input.ts:168`；`_features/index.ts` 标注其「可能要移除」）。
  因此下表中 `useValueInput` / `useValueBox` 列描述的是这两个公开 hook 自身的契约，不是现行输入组件的接线。
- 现行 box3 输入链（`TiInput` 等，`use-ti-input-box3-api.ts:59-69`）组合的是 `useDisplayText`、
  `useValuePipe`、`useDict`、`useBoxHintCooking` 与 `useBoxOptionsData`；值管道见
  [use-value-pipe](../40.features/value/use-value-pipe.md)、显示取值见
  [use-display-text](../40.features/value/use-display-text.md)、字典构建见
  [use-dict](../40.features/options/use-dict.md)。
- `TiInputCombo`（`use-input-combo-api.ts:50-55,248-261`）组合 `useDisplayText`、`useValuePipe`、
  `useOptionsFilter`、`useOptionsReloading`（异步重载见
  [use-options-reloading](../40.features/options/use-options-reloading.md)）。

**各链 `mustInOptions` 对照主表**（其余 feature 页统一链接本表，不另建副本）：

| 链路 / 入口 | 是否声明/接收该字段 | 生效前提与未命中行为 | 组件接入现状 |
| --- | --- | --- | --- |
| `useOptions` 本身 | `OptionsProps` 有声明，但 hook 不读取 | 构建 `dict` 完全不受 `mustInOptions` 影响（`use-options.ts:46-99`） | 各调用方自行决定是否读取 `props.mustInOptions` |
| `useValueInput.tidyValue` | `ValueInputProps` 经 `OptionsProps` 继承 | setup 时 `props.mustInOptions && dict` 同时成立才挂载 `dict` 段；`getStdItem` 未命中返回 `undefined`（`it?.value`），且 `tail` 段继续处理该 `undefined`（`use-value-input.ts:127,146`） | `useValueInput` 仅被 `useValueBox` 聚合，无组件直接消费 |
| `useValueInput.translateValue` | 同上 | 默认 `toStdItem` 恒返回真值 `DictItem`，`!it` 分支不可达，`mustInOptions` 默认**不改变结果**；未命中返回 `value`/`text` 等为 `undefined` 的 `DictItem` 实例（`use-value-input.ts:294-308`） | 同上，无组件直接消费 |
| `useValueBox`（`doChangeValue` / `doUpdateText`） | `ValueBoxProps` 经 `ValueInputProps` 继承 | `doChangeValue` 只调 `tidyValue` 后 `emit('change', v)`；`doUpdateText` 只在 `:300` 用 `mustInOptions` 决定空文本是否回退原值（`true` 时不回退，`use-value-box.ts:300,319-328`） | `useValueBox` 无组件调用方 |
| box3 提交值 `tryNotifyChange`（`TiInput` 等） | `BoxOptionsDataProps` 声明（`types-box-options-data.ts:29`）；`InputBoxProps` 组合该接口 | 存在 `_dict`（`hasOptionsData`）时先 `reloadItem(val)`，查不到项且 `mustInOptions` 为真 → 待提交值改为 `null` 后继续通知；为假 → 保留原 `val`（`use-ti-input-box3-api.ts:95,239-255`） | `TiInput` 各预设 `defaultProps.mustInOptions` 有 `true`（`ti-input-box3-index.ts:87,110,133,174`）也有 `false`（`:154`），不能一概而论默认都是 `true` |
| box3 初值/受控更新 `try_update_by_props` → `reloadCurrentItem` | 同上 | 只把 `_current_item` 设为查到的项或 `undefined`（`use-ti-input-box3-api.ts:328-341`），**不走** `mustInOptions` 清 `null` 的 `tryNotifyChange`；显示文本在 `boxItem` 为空时回退原始值字符串 `InputStrValue`（`_fea/get-box-display-text.ts:48-54`） | 外部传 `props.value` 与内部提交的路径不同 |
| `TiDroplist` 内嵌 `TiInput` | 对外类型 `Omit<InputBoxProps, ... \| 'mustInOptions'>`（`ti-droplist-types.ts:7`） | 对内固定给 `<TiInput>` 传 `:mustInOptions="true"`（同时 `:canInput="false"`、`:trimed="false"`，`TiDroplist.vue:41-46`），提交未命中按 box3 规则清 `null` | `TiDroplist` 固定按「必须来自选项」提交 |
| `TiInputCombo` / `TiLabel` | Props 均**不含** `mustInOptions`（`input-combo-types.ts`、`ti-label-types.ts`） | 无 `mustInOptions` 校验；combo 靠 `loadOptions` 建议与用户选择回写，`TiLabel` 查不到字典项显示管道后的原值文本 | 配置里写该字段不属于公开 Props 契约 |
| `TiSwitcher` | `SwitchProps` 类型 Omit 了 `mustInOptions`（`ti-switcher-types.ts:12`） | `use-switcher.ts:39-43` 虽给 `useOptions` 硬编码传 `mustInOptions: true`，但 `useOptions` 根本不读取它 | 硬编码传参对 `useOptions` 不生效 |

选项列表层的 `optionFilter`、`optionFilterVars`、`fixedOptions`、`showCleanOption`、`optionKeepRaw`
**不在 `OptionsProps` 里**，它们属于选项列表层：由部分输入 / 下拉控件（`TiInput`、`TiDroplist`、
`TiInputCode`、`TiInputPicker`、`TiDropTag`、`TiMultiDroplist` 等）通过 `BoxOptionsDataProps` /
`OptionsFilterProps` 声明。其中 `optionKeepRaw` 不是字典模型字段，而是 `BoxOptionsDataProps`
（`src/lib/input/box3/_fea/types-box-options-data.ts`）上的开关：`useBoxOptionsData` 用它决定
是否保留字典原始行——默认 `false` 时原始行先被转成标准项 `{ value, text, icon, tip }`，自定义字段
（如 `type`）会丢失；`true` 时才保留原始行（`use-box-options-data.ts:116-125`）。完整规则与各组件差异见
[use-options-filter](../40.features/options/use-options-filter.md) 与
[options-cascade](../40.features/options/options-cascade.md)。

### box3 的提示烹饪：renderHint、hintVars 与 tipUseHint

box3 加载远程选项前，用 `BoxHintCookingProps`（`src/lib/input/box3/_fea/types-box-hint-cooking.ts:3-25`）
把用户输入的提示串 `hint` 编译成后端查询串：

- **`hintVars?: Vars`** —— 额外上下文变量；**`renderHint?: string | ((vars: Vars) => string)`** —— 模板或渲染函数。
- `useBoxHintCooking(props)`（`use-box-hint-cooking.ts:8-32`）返回 `(hint: string) => string`：未配
  `renderHint` 时原样返回输入 `hint`；配了时深拷贝 `props.hintVars` 后写入 `hvars.hint = hint ?? ''`
  （`hint` 覆盖 `hintVars` 里的同名键），渲染结果用 `?? hint` 回退——渲染器返回 `null/undefined` 时退回
  原始输入 `hint`。
- 在 `useBoxOptionsData.reloadOptioinsData` 里，**只有 `props.tipUseHint && (hint || props.forceCookHint)`**
  成立才调用 `cookHint(hint)` 并执行 `dict.queryData(cooked_hint, ...)`；否则走全量 `dict.getData(false, ...)`
  （`use-box-options-data.ts:102-113`）。所以只写 `renderHint` 而不开 `tipUseHint`，box3 远程选项加载不会按
  hint 调 `queryData`（`forceCookHint: true` 可让空 `hint` 也走 `queryData`）。`TiDroplist` 固定
  `canInput: false`，但仍可依赖面板搜索/过滤入口传入的 `hint`；远程按提示查字典需显式开启 `tipUseHint`。
- **两套 `renderHint` 不要混淆**：`BoxHintCookingProps` 的 `renderHint`/`hintVars` 服务于 box3 的
  `queryData` 提示串；而 [use-value-input](../40.features/value/use-value-input.md) 的 `ValueInputProps`
  用的是 `boxVars`/`renderHint`，在 `tidyValue` 的 dict 段把烹饪结果当作 `getStdItem` 的**查项值**，
  两者字段名不同、消费链也不同。`useBoxHintCooking` 当前也没有独立的 feature 专篇，本节是它的统一说明。

## 关键细节

- **异步与缓存**：字典读取方法均返回 `Promise`；`getData` 只在缓存**非空**时复用，空数组结果会重载，
  `force=true` 强制刷新并返回 `cloneDeep` 副本；`getItem` 缓存命中不触发 `item` loader。
- **取消请求（分链真实边界，勿当作通用承诺）**：
  - box3 选项加载链 `useBoxOptionsData`（同时被 box3、`TiDropTag` `use-drop-tag-api.ts:196`、
    `TiMultiDroplist` `use-multi-droplist-api.ts:172` 使用）：内部 `lastAbort` 初始为 `null`（`use-box-options-data.ts:35`），
    而 `:93-96` 只在 `if (lastAbort)` 里才 `new AbortController()`，`finally`（`:142`）又恒设回 `null`。
    因此 `lastAbort` **永远是 `null`**：传给 `queryData`/`getData` 的 `signal` **恒为 `undefined`**，
    `abortOptonsLoading()` 也是空操作。它自身也不丢弃慢旧响应，最终把转换后的数组 return 给调用方
    （`use-ti-input-box3-api.ts:358` 等赋值给 `_options_data`）。另外其 catch 只把 `err.abort && err.reason === 'abort-value-options-reload'`
    的异常当主动取消处理并返回 `[]`（`:129-139`），正常链不会由本控制器产生该错误。
  - `useValueInput.tidyValue` 的 dict 段（`use-value-input.ts:134-146`）和 `TiLabel` 的 `updateDisplay`
    （`use-label.ts:38-63`）**确实会** abort 上一个 `AbortController` 并传真实 `signal`；但 `tidyValue`
    完成后不清空 `ctrlAbort`，所以下一次执行会把上一次已完成的 signal 也置 `aborted`（下一次传入新 signal）。
    底层 loader 是否响应 `signal` 各不相同（默认 `dft_get_item`、Match item loader 都不检查 `aborted`），
    且这两个 hook 在 `await` 后都不检查 `aborted`、也不丢弃旧结果——`useLabel` 在 `getStdItem` 返回后直接写
    `_state.text`，`tidyValue` 直接继续 `tail` 并 resolve 给调用方。慢旧请求是否覆盖新界面，取决于底层是否
    响应取消以及调用方应用结果的顺序。
  - `useOptionsReloading` 本身不发 `AbortController`、不做跨 hint 版本保护（慢旧 hint 响应可后写覆盖新 hint
    列表），只按原始 hint 字符串做在途 pending 队列去重——完整契约见
    [use-options-reloading](../40.features/options/use-options-reloading.md)。
- **`mustInOptions` 不是统一开关**：开启或关闭后的行为按消费链不同而不同（有的清 `null`、有的得 `undefined`、
  有的回退原值、有的完全不受影响），务必查上文「各链 `mustInOptions` 对照主表」，不要套用「关闭时一律保留原值」。
- **动态字典缺键与缺工厂**：缺上下文键（含空串、`0`、`false`）时 `useOptions` / `useDict` 返回
  `undefined`；动态字典名未注册时 `checkDynamicDict` 抛 `Dynamic Dictionary<...> NOT Exists!!!`。
  动态字典按 `name.key` 缓存，`vars` 不参与缓存；key 基数很大时注意缓存会持续增长。
- **字段名映射**：静态数组项字段名与默认 `value/text/icon/tip` 不一致时，通过
  `getOption*`（仅数组分支）或 `DictSetup` 字段映射解决，不要改动原始数据。
- **`optionFilter` 不自动清值**：过滤只影响候选面板；父字段变化后子字段旧值要清空 / 修正，用容器的
  `linkFields`（它属于 `use-field-change` 的字段变更流水线，不是字典模型的一部分），见上
  「依赖表单上下文的三种做法」。

## 主要代码入口

- `src/core/dict/ti-dict.ts` —— `Dicts` 命名空间导出、静态/动态工厂入口、字典名解析。
- `src/core/dict/dict-types.ts` —— `IDict`、`DictOptions`、`DictSetup`、`DictItem`、`DictName`。
- `src/core/dict/dict-impl.ts` —— `DictImpl` 缓存与加载实现。
- `src/core/dict/dict-abstract.ts` —— 原始项与标准项两套方法的桥接。
- `src/core/dict/dict-options.ts` —— `data/query/item` 加载器生成。
- `src/core/dict/dyn-dict-factory.ts` —— 动态字典工厂注册、按 `name.key` 缓存。
- `src/lib/_features/use-options.ts`、`use-dict.ts` —— 控件侧字典构建 hook。

## 延伸阅读

- 按任务找入口（级联、动态选项、选项过滤等）：[任务索引](../TASK-INDEX.md)。
- 依赖表单上下文的选型与完整示例（动态字典 / `optionFilter` / `linkFields`）：
  [动态选项与级联过滤](../40.features/options/options-cascade.md)。
- 选项列表过滤 hook（含 `optionKeepRaw`、固定项、清除项）：[use-options-filter](../40.features/options/use-options-filter.md)。
- 控件侧字典构建入口：[use-options](../40.features/options/use-options.md)、[use-dict](../40.features/options/use-dict.md)。
- 字段值联动（`linkFields`）：[use-field-change](../40.features/field/use-field-change.md)；
  字段动态解释：[use-field-com](../40.features/field/use-field-com.md)。
- 独立值规整 hook（当前无组件直接消费）：[use-value-input](../40.features/value/use-value-input.md)。
- 共享 Props 中与字典配合的 `getOption*` 字段：[共享 Props](02-common-props.md)。
- 字典工具 API 清单：[Dicts 字典注册表](../20.core-utils/30-dicts.md)。
