---
title: use-value-translator 值翻译器
keywords: [hook, useValueTranslator, use-value-translator, 翻译, translator, valueTranslators, 字典翻译, Match, explainText]
status: draft
---

# `use-value-translator` 值翻译器

## 解决什么问题

标签云、过滤器这类**展示型**组件常常要把一组内部值变成人类可读文本：一组多选值拼成
"A or B"、布尔匹配描述展开成"状态=启用"、或按业务自定义规则拼接文本。

`useValueTranslator` 提供一个**按名字查表的翻译器入口**：在 `valueTranslators` 里为每类值
登记翻译方式（自定义函数、`"#字典名"` 静态字典、或内置翻译器名），调用 `translator(name, val)`
时按名字解析并异步返回展示文本。

## 适用组件

- **`TiTags`** —— `use-tags.ts:29-32` 调用本 hook。注意 `TiTags` 层的 `valueIsMatcher` 默认推断与
  hook 单独使用时的默认不同：组件未显式传 `valueIsMatcher` 时，`use-tags.ts` 会先按 `props.value`
  形态推断（数组值推断为 `false`，对象形态推断为 `true`）再传给 hook；而**单独调用本 hook 时**
  `valueIsMatcher` 缺省就是 `undefined`（按 falsy 处理）。另外 `use-tags.ts` 对对象形态 `props.value`
  先做了 `_.cloneDeep`，而数组项 `it.value` 分支会把 `it.value` 原引用传给本 hook（`use-tags.ts:47`）——
  组件内部是否克隆取决于走哪条分支，不能当成通用不变量。组件文档见
  [ti-tags](../../30.components/tile/ti-tags.md)。
- **历史代码路径（非现行推荐入口）**：`src/lib/view/filter/_old/use-filter.ts:48` 的旧过滤器实现里
  也调用过本 hook；它位于 `_old` 目录，不作为现行组件使用推荐。

## 输入 Props

`ValueTranslatorProps`（声明于 `use-value-translator.ts`）：

- **`valueTranslators?: Record<string, string | ((val: any) => Promise<string>)>`** —— 翻译注册表：
  键是传给 `translate(name, val)` 的 `name`，值可以是 `(val) => Promise<string>` 函数、以 `#` 开头的
  静态字典名（如 `"#userStatus"`），或其他字符串（去内置表查）。
- **`valueIsMatcher?: boolean`** —— 当 `name` 未在 `valueTranslators` 登记时，是否把 `val` 当作
  `Match` 匹配描述展开为自然语言。

## 返回值 API

返回 **`ValueTranslator = (name: string, val: any) => Promise<string>`**（`use-value-translator.ts:72-80`）：
每次调用 `translate(name, val)` 时才执行 `getTranslator` 解析（不是 hook 创建时一次解析完），规则如下：

- **未登记（`!trans`）**：
  - `valueIsMatcher` 为真 → `Match.parse(val).explainText(Match.createExplainI18n())`。
  - 否则 → `` `${val ?? I18n.get("nil")}` ``，空值走 i18n 的 `nil` 文案。
- **登记为函数**：原样调用该函数。
- **登记为 `"#字典名"`**：`Dicts.checkDict(name)` 取静态字典——**注意这行在每次 `translate` 调用时执行**：
  字典未注册会当场抛 `Error`（外层 async 函数使其表现为 Promise reject，错误信息形如
  `Dictionay<userStatus> NOT Exists!!!`），而不是 hook 创建时报错。
  - 单值：走 `dict.getText(val)` 返回 `Promise<string>`。
  - `val` 是数组：执行 `let vs = val.sort()`——**直接对传入数组原地调用 JS 默认 `.sort()`**
    （无比较器，按 UTF-16 字典序，会修改调用方数组元素顺序！），再对排序后的每个元素调 `dict.getText(v)`，
    结果以固定英文 `" or "` 拼接。本 hook **没有**提供不可变排序的可选参数。
- **登记为其他字符串**：去模块级内置注册表 `_BUILTIN_TRANS` 查表；该 Map 在仓库内没有任何写入点、恒为空，
  所以查不到时 `throw "Fail to found built-in translator '...'"`——抛出的是**字符串**而非 `Error` 实例，
  外层 async 函数使其表现为 **reject 该字符串**。

## 配合使用

- **与静态字典**：`"#userStatus"` 复用 `Dicts` 已注册的静态字典，使用前必须确保字典已注册（动态字典名
  不支持 `#动态(=key)` 形式），字典机制见 [字典模型](../../10.concepts/06-dict-model.md)。
- **与 `useDict`**：需要持有完整字典实例时用 [use-dict](../options/use-dict.md)。

完整可编译示例（自带字典注册前置，避免未注册直接抛错）：

```ts
import { Dicts, useValueTranslator } from "@site0/tijs";

// 前置：注册示例静态字典（业务里通常在应用初始化阶段完成）
Dicts.createDict(
  Dicts.makeDictOptions({
    data: [
      { value: "a", text: "Alpha" },
      { value: "b", text: "Beta" },
    ],
  }),
  "userStatus",
);

async function main() {
  const translate = useValueTranslator({
    valueTranslators: {
      userStatus: "#userStatus",
      level: async (v) => `Lv.${v}`,
    },
    valueIsMatcher: true,
  });

  // 单值翻译
  const text = await translate("userStatus", "a"); // "Alpha"

  // 数组值会原地 sort 入参数组：传副本 [...tags] 避免改变原数组顺序
  const tags = ["b", "a"];
  const multi = await translate("userStatus", [...tags]); // "Alpha or Beta"（按排序后字典序拼接）
  // 若不传副本，直接传 tags，调用后 tags 会变成 ["a", "b"]

  const custom = await translate("level", 3); // "Lv.3"

  if (text !== "Alpha" || multi !== "Alpha or Beta" || custom !== "Lv.3") {
    throw new Error("useValueTranslator example assertion failed");
  }
  if (tags[0] !== "b" || tags[1] !== "a") {
    throw new Error("copy spread must not mutate original array");
  }
}

void main();
```

## 注意事项

- **内置翻译器注册表当前为空**：可用的 `valueTranslators` 值形态只有**函数**与 **`"#字典名"`** 两种；
  其他字符串会在调用翻译时 reject 字符串 `"Fail to found built-in translator '...'"`。
- **字典必须事先注册**：`checkDict` 在每次 `translate` 时检查；若需避免跨用例/跨字典干扰，测试里可使用
  独立字典名。
- **数组排序的可变副作用是 legacy 默认**：默认 `.sort()` 原地修改入参数组，且先按字典值 `value` 排序再查
  `text` 拼接——所以拼接顺序按原始值字典序（如 `'a'`、`'b'` 排在前）而不是翻译后文本排序。不想改原数组
  时，请由调用方传 `[...val]` 或 `_.cloneDeep(val)` 副本。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-value-translator.ts` —— 本 hook 实现。
  - `src/lib/tile/tags/use-tags.ts` —— 消费方 `TiTags` 标签云。
- **相关文档**
  - 消费方 `TiTags` 组件：[ti-tags](../../30.components/tile/ti-tags.md)。
  - 字典数据模型与静态字典注册：[字典模型](../../10.concepts/06-dict-model.md)。
  - 控件侧字典实例构建：[use-dict](../options/use-dict.md)。
