---
title: 动态选项与级联过滤
keywords: [级联, 联动, 动态选项, 依赖选项, 二级下拉, 条件选项, 选项过滤, optionFilter, optionFilterVars, optionKeepRaw, linkFields, 动态字典]
status: done
---

# 动态选项与级联过滤

## 先分清三件事

选了「大类」，下面的「明细」候选项跟着变；换了「国家」，「省/州」的候选和已选值也要跟着变。
听起来都是「联动」，在 TiJS 里其实由三件独立的事组成：

- **选项从哪来**：一份字典，还是随父字段值换一份字典（动态字典）。
- **从已有字典里筛子集**：`optionFilter`。
- **父字段变了之后，改掉子字段的旧值**：`linkFields`（最常见是清空）。

**`optionFilter` 只改变下拉面板里能看到的候选，不会改当前值；`linkFields` 只改字段值，不会生成或过滤候选。**
只做过滤，用户从「FRUIT」切到「VEG」后，`cate1` 里可能还留着不属于 VEG 的旧值；只清旧值，子字段的
候选列表还是全量。真正的级联通常要把两层组合起来。

### 三者分工

```text
  comConf: { options: "#ProduceItems", optionKeepRaw: true,
             optionFilter: { type: "=cate0" } }
        │
        │  父字段 data.cate0 = "FRUIT"；字段 dynamic: true 解释整份 comConf
        ▼
  ① 选项从哪来：options 指向字典
     ├─ 静态字典：options: "#ProduceItems"
     └─ 动态字典：options: "#Provinces(=country)" + dictVars
        │  （决定“用哪一份字典”；不同父值可以是不同数据集）
        ▼
  字典数据（原始行 / 标准项；由 optionKeepRaw 决定）
        │
        │  ② optionFilter + optionFilterVars 过滤候选
        │     只作用在面板候选上；当前值 data.cate1 不会因此改变
        ▼
  下拉面板里可见的候选
        │
        │  ③ 父字段变化时，linkFields 返回字段改动
        │     [{ name: "cate1", value: null }]
        ▼
  子字段旧值被清空 / 修正（外层把 change 回填给 data 后生效）
```

| 层 | 负责 | 不负责 | 主要入口 |
| --- | --- | --- | --- |
| 字典 / 动态字典 | 选项数据集从哪来 | 按父字段筛子集（除非工厂内部自己筛） | `options`、`dictVars`、`createDynamicDict` |
| `optionFilter` | 从已加载的字典项里筛出候选 | 清空或修改当前值 | `optionFilter`、`optionFilterVars`、`optionKeepRaw` |
| `linkFields` | 父字段变化时改子字段的值 | 过滤或生成候选 | `TiForm` / `TiGridFields` 的 `linkFields` |

## 怎么选

| 你想做什么 | 首选 | 备选 / 注意 |
| --- | --- | --- |
| 同一份字典，按父字段值筛子集（二级分类、省市区、科目） | **方案 A**：`optionFilter` + `optionKeepRaw` + 字段 `dynamic: true`；要清旧值再叠加方案 C | 数据量很小、只用一处的静态数组可写计算属性；不要一上来套 `comConf` 函数 |
| 父字段不同取值对应不同数据集 | **方案 B**：动态字典 `createDynamicDict` + `options: "#名称(=key)"` + `dictVars` | 数据集差异实在无法在工厂里表达时，才考虑 `comConf` 函数（见方案 D 末尾） |
| 需要远程 / 异步查询，或按键搜索 | 在 TS 里注册字典时给 `data` / `query` 异步函数（控件 `options: "#名称"`，按关键字查询配合 `tipUseHint`），或动态字典工厂里返回异步 `data`；可自由输入加建议用 `TiInputCombo` 的 `loadOptions` | 不要用 `comConf` 函数做异步加载：`getComConf` 是同步调用，不会 `await` |
| 复杂跨字段计算（多字段组合、权限、排除已选项） | **方案 D**：函数式 `optionFilter` + `optionFilterVars` | 只有候选不是某份字典的子集、需要拼装 / 合并多份数据时，才用 `comConf` 函数兜底 |
| 父字段变了要清子字段旧值 | **方案 C**：容器 `linkFields` 返回 `{ name, value: null }` | 不能只靠 `optionFilter` 自动清值；两件事通常都要做 |

**为什么不要一上来手写 `comConf` 读字典再过滤？**

- 字段 `comConf` 函数是同步调用：`getComConf` 直接取返回值当配置，写成 `async` 会返回 Promise，而不是可用的配置对象。
- **过滤候选**和**构造选项集**不是一回事：`optionFilter` 保留字典的完整数据，已选值即使不在当前候选里，仍能按完整字典翻译成文字（`reloadItem` 查的是未过滤的选项数据，必要时回退字典 `getItem`）。把过滤结果直接当 `options` 数组，旧值可能查不到显示文本。
- `comConf` 函数不能写进纯 JSON 字段配置，也无法复用字典的异步加载、查询与缓存；`optionFilter` 这些能力都已经接好了。

## 方案 A：同一份字典，按父字段过滤

**适用**：所有父级共用一份字典，每一行用某个分组字段（例如 `type`）标记它属于哪个父级。二级分类、省市区、科目、仓库类型都属于这一类。

假设「大类 / 明细」两个字段（`cate0`、`cate1`）：明细都在 `#ProduceItems` 里，用自定义字段 `type` 标记属于哪个大类。

### 准备字典

字典只需要注册一次（通常放在字段定义模块顶层或应用初始化处）；`Dicts.createDict` 会在同名时替换旧实例。

```ts
import { Dicts } from "@site0/tijs";

// 大类字典：给父字段用
Dicts.createDict(
  Dicts.makeDictOptions({
    data: [
      { value: "FRUIT", text: "Fruit" },
      { value: "VEG", text: "Vegetable" },
    ],
  }),
  "ProduceCates"
);

// 明细字典：所有大类共用一份；原始行带自定义字段 type
Dicts.createDict(
  Dicts.makeDictOptions({
    data: [
      { value: "APPLE", text: "Apple", type: "FRUIT" },
      { value: "BANANA", text: "Banana", type: "FRUIT" },
      { value: "CARROT", text: "Carrot", type: "VEG" },
      { value: "TOMATO", text: "Tomato", type: "VEG" },
    ],
  }),
  "ProduceItems"
);
```

### 字段配置

在 `TiForm` / `TiGridFields` 的 `fields` 里，父字段正常用字典，子字段加 `dynamic: true`、`optionKeepRaw: true` 和 `optionFilter`：

```json
{
  "data": { "cate0": "FRUIT", "cate1": null },
  "fields": [
    {
      "title": "大类",
      "name": "cate0",
      "comType": "TiDroplist",
      "comConf": { "options": "#ProduceCates" }
    },
    {
      "title": "明细",
      "name": "cate1",
      "dynamic": true,
      "comType": "TiDroplist",
      "comConf": {
        "options": "#ProduceItems",
        "optionKeepRaw": true,
        "optionFilter": { "type": "=cate0" }
      }
    }
  ]
}
```

运行过程分四步，和源码一一对应：

1. 用户改了 `cate0`，外层把新数据回填给 `data`。
2. 明细字段的 `dynamic: true` 让 `useFieldCom` 对**整份 `comConf`** 调用 `Util.explainObj(context, comConf)`；
   上下文是 `{...data, $vars, $field}`，所以 `"=cate0"` 被换成 `data.cate0` 的值，`optionFilter`
   变成 `{ type: "VEG" }`。
3. `TiDroplist` 用 `options: "#ProduceItems"` 取出完整字典；因为 `optionKeepRaw: true`，每个原始行被
   保留下来（`type` 还在），没有先被转成标准项。
4. `useOptionsFilter` 把 `{ type: "VEG" }` 编译成 `Match`，逐行测试原始行，面板只剩 `CARROT` / `TOMATO`。

`optionFilter` 的对象语法是 `Match` 映射匹配：**同一个对象里的多个键是 AND**；写成数组是 OR（任一子条件
命中即可）；值支持 `Match` 的字符串规则（`"^A"` 正则、`"!X"` 取反、`"[BLANK]"` 等，见 [Match](../../20.core-utils/60-match.md)）。
字段配置是 JSON 时，值只能写 JSON 能表达的字面量或字符串：正则用 `^` 前缀（`{ "value": "^A" }`），取反用键
前缀 `!`（`{ "!value": "^A" }` 表示排除匹配 `^A` 的行）或值前缀 `!`（`{ "type": "!FRUIT" }`）。

**`RegExp` 对象不要直接写进开了 `dynamic: true` 的 `comConf`**：`explainObj` 没有 RegExp 解释器，会按普通
对象走 `MapExplainer`，结果变成 `{}`，过滤行为会失真。需要正则时，用上面的字符串 Match 写法，或把 RegExp
放进函数式 `optionFilter` 的闭包里（方案 D）；确实要直接传 `RegExp`，只能放在没有 `dynamic` 的静态配置或
直接写的组件属性里。

### 为什么必须 `optionKeepRaw: true`

`optionKeepRaw` 默认 `false`。此时 `useBoxOptionsData` 在过滤之前会调用
`dict.toStdItem(it).toOptionItem()`，把每个原始行转成标准项 `{ value, text, icon, tip }`——自定义字段
`type` 当场丢掉，`optionFilter: { type: "=cate0" }` 什么都匹配不到，下拉永远是空的。

打开 `optionKeepRaw: true` 后，过滤器的 `item` 就是原始行。列表展示仍按 `value/text/icon/tip` 或
`getValue/getText/getIcon/getTip` 取值；如果原始行字段名不同（例如 `{ id, name }`），保留原始行时
还要配 `getValue: "id"`、`getText: "name"`，否则显示和取值会不对。

`TiInput` 注册表里的 `filter` 示例就是同一写法（`options: "#Quantities"`、`optionFilter: { type: "VOLUME" }`、
`optionKeepRaw: true`，见 `src/lib/input/box3/ti-input-box3-index.ts`），可直接对照。

### `=cate0` 靠字段 `dynamic: true` 解释

`=cate0` 属于 `Util.explainObj` 的 `=path` 语法，不是组件 prop 自身的能力：

- 在字段配置（`TiForm` / `TiGridFields` 的 field 项，或任何走 `useFieldCom` 的字段定义）里，`dynamic: true`
  会把整份 `comConf` 交给 `explainObj`，`"=cate0"` 才会被求值；不写 `dynamic: true` 时它只是普通字符串
  `"=cate0"`，过滤条件会去找 `type` 等于 `"=cate0"` 的行，结果为空。
- 直接写组件（Vue 模板或手动写 `comConf`）时没有字段解释层，要传真实响应式值；或者把上下文放进
  `optionFilterVars`，让 `useOptionsFilter` 自己用 `explainObj` 解释 `=key`（见
  [use-options-filter](./use-options-filter.md)）：

```xml
<TiDroplist
  options="#ProduceItems"
  :option-keep-raw="true"
  :option-filter="{ type: formData.cate0 }"
  :value="formData.cate1"
  @change="onCate1Change"
/>
```

字段动态上下文除了 `data`，还可读 `$vars`（表单 `vars`）和 `$field`（当前字段的 `uniqKey/name/value`）；
需要模板串时用 `->` 前缀，如 `"->${cate0}"`；缺失默认值可写 `=cate0?dft`。语法详见
[Util 通用工具集](../../20.core-utils/130-util.md)。

### 旧值不会自己消失

过滤只影响「下拉里能看到什么」。父字段从 `FRUIT` 切到 `VEG` 后，`cate1` 当前值仍是 `"APPLE"`；
即使 `APPLE` 已不在当前候选面板里，只要它还在完整字典里，控件仍能显示 `Apple`——数据里留着一个与当前
父级不匹配的值。要清掉它，继续看方案 C。

## 方案 B：动态字典（按父值换一份字典）

**适用**：

- 父字段的不同取值对应**不同的数据集**（不是同一份字典的子集）；
- 需要把父值作为参数**向后端查询**候选；
- 希望每个父值一份独立的字典缓存。

如果只是同一份字典按字段筛子集，用方案 A 的 `optionFilter` 更轻，不要为每个父值复制一份字典。

### 注册动态字典

```ts
import { Dicts } from "@site0/tijs";

// 原始数据（实际项目里通常来自接口）
const PROVINCES = [
  { value: "NSW", text: "New South Wales", country: "AU" },
  { value: "VIC", text: "Victoria", country: "AU" },
  { value: "AUK", text: "Auckland", country: "NZ" },
];

// 注册一个动态字典：工厂参数 vars 就是字段/组件传来的 dictVars
Dicts.createDynamicDict((vars) => {
  const country = vars.country;
  return Dicts.createDict(
    Dicts.makeDictOptions({
      data: PROVINCES.filter((it) => it.country === country),
    })
  );
}, "Provinces");
```

注册只需一次，要放在字段渲染之前。工厂里也可以把 `data` 写成异步函数，拿到字典传来的 `AbortSignal`
按父值查询后端：

```ts
Dicts.createDynamicDict((vars) => {
  const country = vars.country;
  return Dicts.createDict(
    Dicts.makeDictOptions({
      data: async (signal?: AbortSignal) => {
        const res = await fetch(`/api/provinces?country=${country}`, { signal });
        return res.json();
      },
    })
  );
}, "Provinces");
```

### 字段配置

```json
{
  "data": { "country": "AU", "state": null },
  "fields": [
    {
      "title": "国家",
      "name": "country",
      "comType": "TiDroplist",
      "comConf": {
        "options": [
          { "value": "AU", "text": "Australia" },
          { "value": "NZ", "text": "New Zealand" }
        ]
      }
    },
    {
      "title": "省/州",
      "name": "state",
      "dynamic": true,
      "comType": "TiDroplist",
      "comConf": {
        "options": "#Provinces(=country)",
        "dictVars": { "country": "=country" }
      }
    }
  ]
}
```

运行过程：

1. `options: "#Provinces(=country)"` 被 `explainDictName` 解析成
   `{ name: "Provinces", dynamic: true, dictKey: "country" }`（恰好一个以 `=` 开头的参数才判定为动态字典）。
2. 字段的 `dynamic: true` 先把 `dictVars: { country: "=country" }` 解释成 `{ country: "AU" }`。
3. `useDict` 用 `_.get(dictVars, "country")` 取到 key `"AU"`，调用 `checkDynamicDict("Provinces", "AU", dictVars)`；
   工厂收到 `{ country: "AU" }`，返回该份字典；缓存键是 `Provinces.AU`。
4. 候选就是 `NSW` / `VIC`；切换国家后 `dictVars.country` 变了，key 变成 `"NZ"`，于是取到（或创建）
   `Provinces.NZ` 那份字典。

**为什么 `dynamic: true` 不能省**：不解释时 `dictVars.country` 是字面量 `"=country"`，取出的 key 也是
`"=country"`（真值），工厂收到的是 `vars.country === "=country"`，得到错误或空的数据集；而且 key 永远
不变，切换国家也不会换字典。

`dictVars` 的值按字段动态上下文解释（与方案 A 相同：`=country` 取 `data.country`，`=$vars.x` 取表单
`vars`）；`options` 里的 `(=country)` 本身只是解析用的键名，不会去解释。

直接写组件时没有字段的 `dynamic` 层，`dictVars` 传当前响应式值即可：

```xml
<TiDroplist
  options="#Provinces(=country)"
  :dict-vars="{ country: formData.country }"
  :value="formData.state"
  @change="onStateChange"
/>
```

`options` 字符串本身始终是字面量，动态键只从 `dictVars` 里取。

### 缺上下文键与缓存

- **缺上下文键不抛错**：`useOptions` / `useDict` 取到 `key` 后先判断 `if (!key) return`——字典为
  `undefined`；对 `TiDroplist` 等 box3 控件表现为没有候选（空列表）。注意空串 `""`、`0`、`false`、
  `null`、`undefined` 都算缺键；不要把合法的数字 `0` 直接当动态字典 key，或者改成字符串键。
- **动态字典名没注册会抛错**：与缺 key 不同，`checkDynamicDict` 找不到工厂会抛
  `Dynamic Dictionary<Name.key> NOT Exists!!!`。
- **按 `name.key` 缓存**：`vars` 只作为工厂入参，不参与缓存比较。**只要 key 相同，即使 `dictVars` 里
  其他变量变了，也会复用第一次创建的实例**；不同 key 各自缓存，当前没有淘汰机制。所以：
  - 工厂依赖的所有变量都要体现在 key 里。要么它们本身就是 key 变量；要么把 key 做成组合值，例如
    `dictVars: { provinceKey: "->${country}:${state}" }` 配合 `options: "#Provinces(=provinceKey)"`，
    或者让 key 是数组（数组 key 会用 `.` 拼成多级键，如 `Provinces.AU.NSW`）。
  - 不要在工厂里读取 key 之外、还会变化的 `vars` 字段，还指望它自动刷新。
  - key 基数很大（例如每条记录一个 id）会让缓存持续增长，这种场景更适合 `optionFilter` 或
    `TiInputCombo.loadOptions`。

动态字典同样**只换候选、不清旧值**：从 `AU` 切到 `NZ` 后，`state` 里可能还留着 `NSW`，通常还要配方案 C。

## 方案 C：父字段变化后清空子字段（`linkFields`）

**`linkFields` 是 `TiForm` / `TiGridFields` 容器的 prop**，不是字段项里的字段；它定义在
`FieldChangeProps` 里，由 [use-field-change](../field/use-field-change.md) 在字段变更流水线中调用。
它是**函数**，不能写进纯 JSON 配置，要在 Vue / TS 里传。

- 键是触发字段的 `uniqKey`（顶层普通字段一般就是 `name`，示例里是 `"cate0"`）。
- 取值是异步函数 `(value, data, field) => Promise<LinkFieldChange[] | undefined>`：
  - `value` 是这次改动后的新值（父字段的新值）；
  - `data` 是改动前的当前行数据（通常还带着子字段的旧值）；
  - 返回非空数组表示还要修改的字段，例如 `[{ name: "cate1", value: null }]`；
    返回 `undefined` 表示不需要额外修改。
- 返回的改动会并入本次 `change-fields`，也会并入 `change` 的载荷（`changeMode: "all"` 时是整行，
  `diff` 时是包含联动字段的差异对象）。

### 最小示例：父字段变了就清空 `cate1`

字典注册同方案 A；下面给出完整的 `fields` 与 `linkFields`。容器 `data` 是受控的：`TiForm` /
`TiGridFields` 不直接改传入的 `data`，要把 `change` 载荷合并回 `data`，子字段才真正清空。

```ts
import type { FormProps, LinkFieldChange } from "@site0/tijs";

const fields: NonNullable<FormProps["fields"]> = [
  {
    title: "大类",
    name: "cate0",
    comType: "TiDroplist",
    comConf: { options: "#ProduceCates" },
  },
  {
    title: "明细",
    name: "cate1",
    dynamic: true,
    comType: "TiDroplist",
    comConf: {
      options: "#ProduceItems",
      optionKeepRaw: true,
      optionFilter: { type: "=cate0" },
    },
  },
];

const linkFields: NonNullable<FormProps["linkFields"]> = {
  // 键是父字段的 uniqKey；顶层字段就是 name
  cate0: async (val, data): Promise<LinkFieldChange[] | undefined> => {
    // 父字段变了，子字段还有旧值 → 清空
    if (!data?.cate1) return;
    return [{ name: "cate1", value: null }];
  },
};
```

```ts
import type { Vars } from "@site0/tijs";

// 外层回写数据（受控表单）；formData 是当前表单数据的 ref
function onFormChange(next: Vars) {
  formData.value = next; // 例如 next = { cate0: "VEG", cate1: null }
}
```

```xml
<TiForm
  :data="formData"
  :fields="fields"
  :link-fields="linkFields"
  change-mode="all"
  @change="onFormChange"
/>
```

点击「VEG」后，`change` 的载荷已经是 `{ cate0: "VEG", cate1: null }`，`change-fields` 里同时有
`cate0` 和 `cate1` 两条；外层把 `change` 回填给 `data` 后，明细字段的 `=cate0` 也重新解释成 `"VEG"`，
候选同步切换。

### 结合 `optionFilter`：先判断旧值在新父级下是否仍合法

如果新旧父级可能共用同一个子值，可以不无条件清空，而是按新父级校验后再决定。`linkFields` 支持
`async`，可以直接 `await` 字典数据：

```ts
import type { FormProps } from "@site0/tijs";
import { Dicts } from "@site0/tijs";

async function isCate1Valid(cate0: any, cate1: any): Promise<boolean> {
  if (!cate0 || !cate1) return false;
  const rows = await Dicts.checkDict("ProduceItems").getData();
  return rows.some((it) => it.value == cate1 && it.type == cate0);
}

const linkFields: NonNullable<FormProps["linkFields"]> = {
  cate0: async (val, data) => {
    const cate1 = data?.cate1;
    // 子值为空，或仍属于新父级：不动它
    if (!cate1 || (await isCate1Valid(val, cate1))) {
      return;
    }
    // 否则清空
    return [{ name: "cate1", value: null }];
  },
};
```

这正是两者的分工：`optionFilter` 负责让 `cate1` 只看到当前 `cate0` 的候选，`linkFields` 负责在
切换父级时保留合法旧值、清掉不合法旧值。

> `linkFields` 只在字段变更时触发；初始加载的脏数据不会自动清理，必要时在提交前再做一次兜底校验。
> 联动返回的改动不做必选 / 自定义校验，详见 [use-field-change](../field/use-field-change.md)。

## 方案 D：复杂过滤（函数式 `optionFilter`）

**适用**：数据仍来自一份字典，但过滤规则无法用一个 `Match` 对象 / 数组表达——例如多个字段组合判断、
权限白名单、排除已选项、按区间或外部数据计算。

### 函数必须是「生成过滤器」的工厂

`optionFilter` 的函数形态是 `BoxOptionFilterMaker`：**接收 `optionFilterVars`，返回 `(item) => boolean`**，
不是直接写 `(item) => boolean`。直接写谓词会被当成工厂调用，返回布尔值，随后在过滤列表时被当作函数
调用而报错。

字段配置里函数不能写进纯 JSON，下面用 TS 字段定义；关键是 `dynamic: true` 与
`explainOptions: { evalFunc: false }` 要一起出现。

```ts
import type { FormField, Vars } from "@site0/tijs";

const cate1Field: FormField = {
  title: "明细",
  name: "cate1",
  dynamic: true,
  // explainObj 默认 evalFunc: true，会把 comConf 里的函数立即调用；
  // 关掉才能把“生成过滤器”的工厂原样交给控件
  explainOptions: { evalFunc: false },
  comType: "TiDroplist",
  comConf: {
    options: "#ProduceItems",
    optionKeepRaw: true,
    // 先被字段动态解释成真实值，再作为参数传给工厂
    optionFilterVars: {
      cate0: "=cate0",
    },
    optionFilter: (vars: Vars) => {
      // 可以在这里做任意计算；返回真正的判定函数
      const allowed =
        vars.cate0 === "FRUIT"
          ? ["APPLE", "BANANA"]
          : vars.cate0 === "VEG"
          ? ["CARROT", "TOMATO"]
          : [];
      return (item: Vars) => allowed.includes(item.value);
    },
  },
};
```

运行过程：

1. 字段 `dynamic: true` + `evalFunc: false`：`optionFilterVars.cate0` 被解释成 `"FRUIT"`，而
   `optionFilter` 保持为工厂函数。
2. 控件内的 `useOptionsFilter` 发现 `optionFilter` 是函数，调用 `maker(optionFilterVars)`，得到
   `(item) => boolean`。
3. 原始行（因为 `optionKeepRaw: true`）逐个进入判定函数，返回 `true` 的留下。

**为什么一定要 `evalFunc: false`**：`Util.explainObj` 默认 `evalFunc: true`，会把 `comConf` 里的函数
当成「按上下文求值」立即调用一次并用返回值替换。缺失这个开关时，`optionFilter` 会从工厂变成工厂返回值
（内层判定函数）；`useOptionsFilter` 仍把它当工厂，再用 `optionFilterVars` 调用一次，拿到布尔值，最终在
拼装列表时按函数调用布尔值而报错。

注意 `evalFunc: false` 作用于整份 `comConf`，不只是 `optionFilter`：同一字段 `comConf` 里的其它函数值也
不会被 `explainObj` 自动调用。另外 `explainOptions` 目前只在默认 `comConf` 路径透传，只读 / 激活态路径
未传（见 [use-field-com](../field/use-field-com.md)）。

`dynamic` 与 `explainOptions` 也可以写在 `TiForm` / `TiGridFields` 顶层作为默认值，字段项上的声明会覆盖
它（`build-grid-field.ts` 里按 `field.xxx ?? dft.xxx` 取值）；示例写在字段项上，范围更清楚。

直接写组件时，不需要 `dynamic` / `explainOptions`，传工厂和响应式的 `optionFilterVars` 即可：

（`cate1FilterMaker` 就是一个 `(vars) => (item) => boolean` 工厂，例如
`(vars: Vars) => (item: Vars) => item.type === vars.cate0`。）

```xml
<TiDroplist
  options="#ProduceItems"
  :option-keep-raw="true"
  :option-filter="cate1FilterMaker"
  :option-filter-vars="{ cate0: formData.cate0 }"
  :value="formData.cate1"
  @change="onCate1Change"
/>
```

### 什么时候才用 `comConf` 函数兜底

如果候选**不是某份字典的子集**，而是运行时拼装出来的新列表（例如合并两份字典、按当前表单值排序、
从多个数据源拼候选），才考虑把字段的 `comConf` 写成 `(context) => Vars` 的函数：

```ts
// ALL_ITEMS：提前加载好的原始行数组（如 await Dicts.checkDict("ProduceItems").getData()）
const cate1Field: FormField = {
  title: "明细",
  name: "cate1",
  dynamic: true,
  comType: "TiDroplist",
  comConf: (ctx) => {
    // getComConf 同步取返回值：这里只能读已经就绪的数据，不能 await 网络
    const rows = ALL_ITEMS.filter((it) => it.type === ctx.cate0);
    return { options: rows };
  },
};
```

它的代价与注意点：

- **必须同步**：`comConf` 函数不能被 `await`；写 `async` 会让 `useFieldCom` 拿到 Promise 而不是配置。
- **每次取 `comConf` 都会重新执行**，字段重算时都要算一遍；重逻辑记得自己缓存或提前算好。
- **不能写进 JSON 字段配置**，只能在 TS 字段定义 / 字段集里用。
- **绕过了完整字典**：把过滤后的数组直接当 `options` 后，已选值若不在该数组里，控件可能查不到它的
  显示文本；`optionFilter` 则保留完整字典，旧值仍可翻译。
- 如果返回的配置里还有函数或 `=字段` 表达式，`dynamic: true` 仍会解释它们（`evalFunc` 默认执行函数）。

**优先级**：同一份字典能表达 → 方案 A；不同数据集 → 方案 B；复杂谓词 → 方案 D 的函数式 `optionFilter`；
以上都不合适才用 `comConf` 函数。

## 坑点清单

- **`optionKeepRaw` 不设，原始自定义字段在过滤前就被转成标准项**：`useBoxOptionsData` 默认走
  `dict.toStdItem(it).toOptionItem()`，只剩 `{ value, text, icon, tip }`；`optionFilter` 再按 `type`
  这类自定义字段过滤时匹配不到任何行。按自定义字段过滤就设 `optionKeepRaw: true`，字段名不是
  `value/text` 时再配 `getValue/getText`。
- **`optionFilter` 对象最终是 `Match`，等值比较是宽松相等 `==`**：源码 `gen_by_stict_eq` 用的是
  `src == input`，不是 `===`。父字段值与字典字段类型尽量保持一致（都字符串或都数字），不要依赖隐式转换；
  另外字符串值会按 `Match` 语法解释——以 `^`、`!`、`[`、`(`、`*` 开头或含 `*` 的父值可能被当成正则、
  取反、区间、通配；`"[BLANK]"`、`"[EXISTS]"` 等也是保留写法。父值可能长这样时，改用函数式 `optionFilter`
  或避开这些前缀。
- **父字段为空时，`{ type: "=cate0" }` 不保证“什么都不命中”**：`=cate0` 会解释成 `undefined`（或 `null`），
  `Match` 对 `undefined` 走空值匹配，只命中 `type` 也是 `null/undefined` 的行。只要字典行都带 `type`
  （如方案 A 的数据），结果就是空候选；若某些行缺 `type`，它们反而会被命中。父字段可能是空串时同理，
  空串命中 `type` 为空 / 缺失的行。不要依赖“空父值必然零候选”来兜业务语义，必要时用函数式过滤显式判断。
- **`optionFilter: "lookup"` 未配 `lookup` 时恒真**：`useOptionsFilter` 在 `"lookup"` 分支发现
  `props.lookup` 为空会直接返回 `() => true`，一项都不过滤。排查时先看 `lookup` 是否真的声明；`TiDropTag`
  未继承 `lookup`（`DropTagProps` 没带 `ItemLookupProps`），该形态不可用；`TiMultiDroplist` 加载时不给
  过滤 hook 传 hint（候选始终按空串匹配，其默认 `*~value` / `*~text` 是 contains，空串会全部命中、等于
  不过滤），按关键字筛候选请用它的 `showOptionKeyword` 或函数过滤。
- **`fixedOptions` 与 `showCleanOption` 是列表拼装，不参与过滤**：`filterOptionsData` 先把「清除项」
  （`showCleanOption`）和固定项（`fixedOptions`）推进结果，再逐项测试字典数据；`optionFilter` 从来不会
  看到它们。清除项 `value` 固定为 `null`；`clearOptionItemIcon` **无默认值**（源码注释与实现不一致：注释写
  缺省 `zmdi-delete`，实现直接取 `props.clearOptionItemIcon`、没有回填；实际需显式传入，`null` 表示不显示图标）。
- **`dynamic: true` 会解释整个 `comConf`，不只是 `optionFilter`**：`optionFilter`、`optionFilterVars`、
  `dictVars`、`placeholder` 等任意字符串里的 `=` / `->` / `==` / `!=` / `=>` 前缀都会被求值；函数值默认也会
  被调用。只把需要动态求值的东西写成这种前缀；需要保留函数时配 `explainOptions: { evalFunc: false }`。
- **函数式 `optionFilter` 两件事缺一不可**：函数必须是 `(vars) => (item) => boolean` 工厂；字段配置里必须
  配 `explainOptions: { evalFunc: false }`。否则要么立即被 `explainObj` 调用，要么把布尔值当函数调用报错。
- **`RegExp` 会被 `explainObj` 当普通对象吃掉**：字段 `dynamic: true` 的对象过滤、以及带非空
  `optionFilterVars` 的对象过滤都会经过 `explainObj`；`{ "!value": /^A/ }` 里的 RegExp 会变成 `{}`，过滤
  结果失真。改用字符串 Match（`{ "!value": "^A" }`）或函数式 `optionFilter`（把 RegExp 放进闭包）。
- **过滤候选不会自动清空旧值**：`optionFilter`、动态字典、`mustInOptions` 都不会因为父字段变化而清掉子字段
  旧值；清旧值交给 `linkFields`。反过来，`linkFields` 也不过滤候选。
- **`linkFields` 的边界**：函数不能写进 JSON；键是父字段 `uniqKey`；返回的改动要经 `change` 由外层回填
  `data` 才生效；联动改动不做必选 / 自定义校验；只在字段变更时触发，初始脏数据需另行兜底。

## 谁支持 `optionFilter`

按当前源码的 `XxxProps` 声明核对：

**直接支持（声明或继承了选项过滤 Props）**

- **`TiInput`**：`InputBoxProps` 继承 `BoxOptionsDataProps`（含 `OptionsFilterProps`）与 `BoxDropListProps`；
  支持 `optionFilter`、`optionFilterVars`、`fixedOptions`、`showCleanOption`、`clearOptionItem*`、`optionKeepRaw`。
  单控件参数见 [TiInput](../../30.components/input/ti-input.md)。
- **`TiDroplist`**：`DroplistProps = CommonProps & Omit<InputBoxProps, "canInput" | "trimed" | "mustInOptions">`，
  过滤字段全部保留；内部就是 `TiInput`（`canInput=false`、`mustInOptions=true`），`lookup` 默认
  `["=text", "=value"]`。见 [TiDroplist](../../30.components/input/ti-droplist.md)。
- **`TiInputCode`**：`InputCodeProps = InputBoxProps & {...}`，过滤字段随 `InputConfig` 透传给内部 `TiInput`。
  见 [TiInputCode](../../30.components/input/ti-input-code.md)。
- **`TiInputPicker`**：`InputPickerProps = Omit<InputBoxProps, "valueType"> & {...}`。对话框本地候选直接在
  数组 `options` 原始行上用 `useOptionsFilter` 的 `optionFilter`/`optionFilterVars`/`fixedOptions` 预过滤，
  自定义字段不会因字典转标准项丢失（对话框不插入 `value:null` 清除行，清空用底部「清除选择」按钮）；
  `options` 与过滤属性同时按优先级传给内部 `TiInput`。见 [TiInputPicker](../../30.components/input/ti-input-picker.md)。
- **`TiDropTag`**：`DropTagProps` 显式 `Pick` 了 `BoxOptionsDataProps` 的 8 个字段（`fixedOptions`、
  `optionFilter`、`optionFilterVars`、`optionKeepRaw`、`showCleanOption`、`clearOptionItemIcon/Text/Style`）。
  未继承 `lookup`，所以 `optionFilter: "lookup"` 不可用；按自定义字段过滤要 `optionKeepRaw: true`。
  见 [TiDropTag](../../30.components/action/ti-drop-tag.md)。
- **`TiMultiDroplist`**：`MultiDroplistProps` 含 `BoxOptionsDataProps`；支持过滤字段。默认
  `lookup: ["*~value", "*~text"]`，但内部加载选项时没有向过滤 hook 提供 hint，`"lookup"` 拿到的 hint 恒为
  空串；按关键字筛候选请用 `showOptionKeyword` 或函数式 `optionFilter`。见
  [TiMultiDroplist](../../30.components/input/ti-multi-droplist.md)。

**通过嵌套配置传入（组件顶层不声明）**

- **`TiInputNumUnit`**：`units?: Omit<InputBoxProps, "value">` 会 `v-bind` 给内部 `TiInput`，可在 `units`
  里传 `optionFilter` 等给单位下拉；组件顶层未声明 `optionFilter`。见
  [TiInputNumUnit](../../30.components/input/ti-input-num-unit.md)。

**未接线，不要依赖**

- **`TiInputMultiLines`**：`inputConfig` 的类型是 `Omit<InputBoxProps, "value">`，但当前视图渲染的是原生
  `<input>`，`InputConfig` 计算属性没有绑定到模板，`props.inputConfig` 也不会被读取，所以写
  `optionFilter` 等不会生效。见 [TiInputMultiLines](../../30.components/input/ti-input-multi-lines.md)。

**不要列为支持**

- **`TiInputCombo`**：`use-input-combo-api.ts` 内部确实调用了 `useOptionsFilter`，但 `InputComboProps`
  只声明了 `lookup`、`showCleanOption`（经 `OptionItemProps`）和 `optionKeepRaw`（经 `BoxDropListProps`），
  **没有声明 `optionFilter`、`optionFilterVars`、`fixedOptions` 与 `clearOptionItemIcon/Text/Style`**。
  在配置里写这些不会进入 `props`，过滤器恒为不过滤；`showCleanOption` 实际生效（只插入清除项，清除项文字 /
  图标 / 样式不可定制），`optionKeepRaw` 只影响 `useBoxDropList` 从原始项取字段、不参与过滤。需要按字段
  过滤候选请改用 `TiInput` / `TiDroplist`，或在 `loadOptions` 里自行处理。见
  [TiInputCombo](../../30.components/input/ti-input-combo.md)。
- **其它选项型控件（列表 / 开关 / 排序 / 展示）**：`TiRadioList`、`TiCheckList`、`TiTransfer`、
  `TiSwitcher`、`TiSorter`、`TiLabel`、`TiLabelTags` 只用 `useOptions` / `useDict` 消费 `options`，没有
  `optionFilter`；选项要随上下文变化时用动态字典（方案 B）或预先算好的数组。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-options-filter.ts` —— `optionFilter`、固定项、清除项拼装。
  - `src/lib/input/box3/_fea/use-box-options-data.ts` —— `optionKeepRaw` 与过滤前的原始行 / 标准项转换。
  - `src/lib/input/box3/_fea/types-box-options-data.ts` —— `BoxOptionFilter`、`BoxOptionFilterMaker`、`BoxOptionsDataProps`。
  - `src/lib/_features/field/use-field-com.ts` —— 字段 `dynamic: true` 对整份 `comConf` 的 `explainObj`。
  - `src/core/util/util-explain.ts`、`src/core/util/explain/str-explainer.ts` —— `=field` / `->` 语法与 `evalFunc`。
  - `src/core/dict/ti-dict.ts`、`src/core/dict/dyn-dict-factory.ts` —— 字典名解析、动态字典缓存。
  - `src/lib/_features/field/use-field-change.ts`、`src/lib/shelf/grid-fields/GFItField.vue`、`src/lib/shelf/grid-fields/build-grid-field.ts` —— `linkFields` 与字段动态上下文。
- **相关文档**
  - 过滤 hook API 与组件清单：[use-options-filter](./use-options-filter.md)。
  - 字典模型与动态字典注册表：[字典模型](../../10.concepts/06-dict-model.md)、[Dicts 字典注册表](../../20.core-utils/30-dicts.md)。
  - 字典构建 hook：[use-options](./use-options.md)、[use-dict](./use-dict.md)。
  - 字段值联动：[use-field-change](../field/use-field-change.md)。
  - 字段控件选择与动态解释：[use-field-com](../field/use-field-com.md)。
  - 表单容器：[TiGridFields](../../30.components/shelf/ti-grid-fields.md)、[TiForm](../../30.components/shelf/ti-form.md)。
  - 匹配语法：[Match](../../20.core-utils/60-match.md)；表达式语法：[Util](../../20.core-utils/130-util.md)。
  - 按任务找入口：[任务索引](../../TASK-INDEX.md)。
