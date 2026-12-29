---
title: dft-val-pipes 默认值管道集
keywords: [getDefaultValPipes, dft-val-pipes, 默认管道, ValueProcesser, $TRIM, $F2, $DT, $DESENS, $ELLIPSIS, $MOD_OCT, valuePiping]
status: draft
---

# `dft-val-pipes` 默认值管道集

## 解决什么问题

[use-value-pipe](./use-value-pipe.md) 用一段 `"$TRIM | $F2"` 式的声明驱动值加工，但它自己
不直接写死所有处理器实现——处理器表的初始部分来自 `dft-val-pipes.ts` 这份命名处理器清单：
去空白、银行数字格式、日期格式化、字节尺寸、敏感信息打码、超长省略、权限模式转换……
`useValuePipe` 在构建处理器表时先并入这份默认表，再按条件注入 `$CASE` 与用户的 `pipeProcessers`。

## 对外导出

- **`getDefaultValPipes(): Record<string, ValueProcesser>`** —— 模块文件导出，位于
  `src/lib/_features/val-pipes/dft-val-pipes.ts:5`。每次调用返回一份新的对象字面量。
  **重要**：`src/lib/_features/index.ts` **没有**再导出 `getDefaultValPipes`，它也**不在
  `@site0/tijs` 包根导出名单里**——业务代码不能 `import { getDefaultValPipes } from '@site0/tijs'`；
  外部正常用法是通过包根导出的 `useValuePipe` 间接使用这份默认表（仓库内部模块用相对路径导入它）。
- 处理器类型 `ValueProcesser`（`src/_type/core-types.ts:745`）声明为
  `(input: any, context: Vars) => string`——第二个参数 `context` 在类型签名里是**必填形参声明**
  （调用处 `useValuePipe` 总会传 `pipeContext`），具体处理器内部按各自逻辑读取其中的键。

内置处理器清单（与 [use-value-pipe](./use-value-pipe.md) 的处理器表同一份实现）：

| 名字 | 作用 |
| --- | --- |
| `$TRIM` | `_.trim(v)` 去前后空白 |
| `$I3` | 银行数字格式，0 位小数 |
| `$F1` ~ `$F6` | 银行数字格式，1~6 位小数（`Bank.toBankText`） |
| `$DT` | 日期时间格式化，读 `pipeContext.dateFormat`（缺省环境变量 `DFT_DATETIME_FORMAT`）与 `timezone` |
| `$DATE` | 日期格式化，缺省格式读环境变量 `DFT_DATE_FORMAT` |
| `$SIZE_TEXT` | 字节数转人类可读尺寸（`Str.sizeText`） |
| `$TIME_TEXT` | 时长转文本（`DateTime.timeText`） |
| `$DESENS` | 敏感信息打码：按值长度夹取 3~6 个 `*` |
| `$ELLIPSIS` | 超长截断省略号；读 `pipeContext.maxLen`（默认 10）、`ellipsis`（默认 `...`）、`at`（`head`/`center`/其他值，默认尾部） |
| `$MOD_OCT` | 对象权限模式数 → 八进制文本（`Alg.parseObjMode`） |
| `$MOD_STR` | 对象权限模式数 → 模式文本 |

> `$CASE` **不在本模块**：它由 `useValuePipe` 仅在 `props.valueCase` 存在时动态注入。

## 模块职责分组

```text
getDefaultValPipes() ──返回默认处理器表──▶ useValuePipe 构建 _pp_map
                                              │ 仅当 valueCase 存在时叠加 $CASE
                                              │ 最后叠加 pipeProcessers（用户自定义，同名覆盖）
                                              ▼
                                          按 valuePiping 顺序同步执行
```

## 配合使用

- **被 [use-value-pipe](./use-value-pipe.md) 调用**：`useValuePipe` 内部先 `_.forEach(getDefaultValPipes(), ...)`
  并入默认表（`use-value-pipe.ts:58-61`）。
- **被字段/列配置引用**：标准字段的 `comConf.valuePiping`（如 `"$DT"`、`"$F2"`、`"$SIZE_TEXT"`）与
  `pipeProcessers` 依赖默认表与 `useValuePipe` 合成后的名字，见 [field 概述](../field/field-overview.md)。

`useValuePipe` 内部处理器表合并顺序示意（非独立业务调用片段，仅说明顺序）：

```text
const map = new Map<string, ValueProcesser>();
Object.entries(getDefaultValPipes()).forEach(([k, fn]) => map.set(k, fn));
if (props.valueCase) {
  map.set('$CASE', Str.getCaseFunc(props.valueCase));
}
Object.entries(props.pipeProcessers ?? {}).forEach(([k, fn]) => map.set(k, fn));
// 注意：props.pipeProcessers 在最后合并，若含同名 $CASE 会覆盖上面 valueCase 生成的函数
```

外部业务代码请从 `@site0/tijs` 导入 `useValuePipe` 使用默认管道集，完整可编译示例如下：

```ts
import { useValuePipe } from "@site0/tijs";

// 默认 valuePiping 为 ["$TRIM", "$CASE"]，但没传 valueCase 时 $CASE 不在处理器表里，会被跳过
const onlyTrim = useValuePipe({});
const a = onlyTrim("  hi  "); // "hi"

// 声明 valueCase 后才注入 $CASE
const upper = useValuePipe({ valueCase: "upperAll" });
const b = upper("ab"); // "AB"

// 默认 $F2 / $ELLIPSIS 等处理器可用（无需自己 import 默认表）
const money = useValuePipe({ valuePiping: "$TRIM | $F2" });
const c = money(" 3.14159 "); // "3.14"

const ellip = useValuePipe({
  valuePiping: "$ELLIPSIS",
  pipeContext: { maxLen: 3, at: "tail" },
});
const d = ellip("abcdefgh"); // "abc..."

if (a !== "hi" || b !== "AB" || c !== "3.14" || d !== "abc...") {
  throw new Error("default value pipes example assertion failed");
}
```

## 注意事项

- **同名自定义处理器覆盖默认**：`pipeProcessers` 最后注入，可整体替换 `$TRIM`、`$F2` 等默认实现。
- **`$ELLIPSIS` 的 `at` 取值**：源码判断为 `if ("head" == at) ... else if ("center" == at) ... else ...`，
  所以只有 `"head"` 和 `"center"` 有特殊分支，传 `"end"` 或其他任何字符串都走 `else`（尾部 `s.substring(0, maxLen) + ellipsis`）。
- **`$ELLIPSIS` / `$DESENS` 的选项走 `pipeContext`**：默认 `pipeContext` 为 `{}`，不传 `maxLen` 时 `$ELLIPSIS`
  用默认 `maxLen = 10`。
- **`$DT` / `$DATE` 的缺省格式来自环境配置**（`getEnv(ENV_KEYS.DFT_DATETIME_FORMAT / DFT_DATE_FORMAT)`），
  业务可通过环境配置统一调整。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/val-pipes/dft-val-pipes.ts` —— 默认处理器清单实现。
  - `src/lib/_features/use-value-pipe.ts` —— 合并并执行处理器管道的 hook。
- **相关文档**
  - 管道驱动 hook（包根公开导出）：[use-value-pipe](./use-value-pipe.md)。
  - 标准字段如何引用管道名：[field 概述](../field/field-overview.md)。
