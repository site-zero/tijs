---
title: TiInputNumUnit 带单位数字
keywords: [数字单位, 金额, 重量, 体积, TiInputNumUnit, 单位选择, 货币单位, 选项过滤, optionFilter, optionKeepRaw, 级联, 联动]
status: done
---

# TiInputNumUnit 带单位数字

## 介绍

`TiInputNumUnit` 把「数字输入 + 单位选择/输入」拼在一个组件里：左侧是 `TiInputNum`，右侧是一个 `TiInput`（box3 输入框，不是 `TiDroplist`）。适合金额（CNY/USD）、重量（KG/G）、体积（L/ML）录入。
**字符串数字不会由 `numAsStr` 自动转换（该 Prop 只声明未实现）；精度字段叫 `precision`（倍率，如 `100` 表两位小数），写错成 `precise` 只会落到外层 DOM 属性上。**
- 组件 `race` 为 `INPUT`，源码目录为 `src/lib/input/num-unit/`。
- 数字部分与单位部分底层都是 box3 `TiInput`，只读拦截共享底座 `tryNotifyChange` 守卫。

## 例子

先给一份最小可用配置，同时给出 schema / `comConf` 的 JSON 形态与 Vue 模板形态（两者配置项等价，Vue 片段附 `@change` 监听入口）：

### JSON 配置

```json
{
  "value": {
    "number": 12.5,
    "unit": "CNY"
  },
  "units": {
    "options": [
      {
        "value": "CNY",
        "text": "人民币"
      },
      {
        "value": "USD",
        "text": "美元"
      }
    ]
  }
}
```

最小示例使用内联 `units.options` 数组（CNY/USD），不依赖任何外部命名字典，复制即可看到 `12.5` 与 `CNY`；初值 `unit: 'CNY'` 在单位候选内。

### Vue 标签调用

```xml
<TiInputNumUnit
  :value="{number: 12.5, unit: 'CNY'}"
  :units="{options: [{value: 'CNY', text: '人民币'}, {value: 'USD', text: '美元'}]}"
  @change="onChange"
/>
```

（Vue 标签片段的 props 绑定与上面的 JSON `comConf` 一一对应；`@change` 为可选事件监听示例。）

## 控件参数

> 机械共享 Props（尺寸、颜色、样式、提示、禁用等横切字段）不在此逐一复制，见 [共享 Props](../../10.concepts/02-common-props.md)。`readonly` 因涉及本组只读契约在本篇「行为」单列。

### 数据

- **`value`（`Vars`（如 `{number, unit}`），默认 `undefined`（内部按 `props.value ?? {}` 处理））**：组件 `withDefaults` 未给 `value` 设默认对象，不是默认 `{number:0, unit:''}`：未传 `value` 时内部取 `{}`，数字回退 `defaultNumber`（未设时默认显示 `'0'`），单位回退空串 `''`。字段名由 `getNumber`（默认 `'number'`）与 `getUnit`（默认 `'unit'`）决定。
- **`defaultNumber` / `defaultUnit`（`number` / `string`，默认 无（数字缺省回退 `0`））**：输入或变更时若数值为 `null`/`undefined` 回退 `defaultNumber ?? 0`；单位缺失且配置了 `defaultUnit` 时补默认单位。
- **`getNumber` / `getUnit`（`string`，默认 `"number"` / `"unit"`）**：从 `props.value` 对象中取数字和单位值的字段名。
- **`setNumber` / `setUnit`（`string | ((vars, val) => void)`，默认 `undefined`（走内置默认 setter））**：自定义值回写字段路径或函数。默认 `setUnit` 把空单位写成 `unit || null`；默认 `setNumber` 直接把传入的 `num` 写回（`use-num-unit.ts:56-62`）。要持久化字符串数字，写自定义 `setNumber: (vars, num) => { vars.number = String(num); }`（已实测发出 `{number: '7.5', unit: 'KG'}`）。
- **`numAsStr`（`boolean`（声明未实现），默认 无（运行时不读取））**：`ti-input-num-unit-types.ts:24` 声明了该字段，但全组件运行链未读取它：传 `numAsStr: true` 默认 setter 依然发数值（实测 `{number: 2.5678, unit: 'KG'}`）。需要字符串数字请改用自定义 `setNumber`，或给内层 `TiInputNum` 传顶层 `valueType: 'str'`（实测 `valueType: 'str'` 发 `{number: '2.5678', unit: 'KG'}`）。
- **`precision` / `decimalPlaces`（`number`，默认 `0` / `0`）**：透传给左侧 `TiInputNum` 的精度倍率与显示小数位（`precision` 语义同 `TiInputNum`：默认 `0` 不取整，`100` 保留两位小数）。**注意不存在 `precise` 这个 Prop**：传 `precise: 100` 只会作为普通 HTML 属性 `precise="100"` 落到根节点 `.ti-input-num-unit` 上，内层 `precision` 仍是默认 `0` 不取整。
- **`valueType`（`string`（`TiInputNum` 的值类型），默认 `'auto'`（由内层决定））**：顶层 `valueType` 透传给内层数字控件（如 `'str'` 让 `number` 字段发字符串），不改变单位字段的类型。
- **`decimalPlaces`（`number`，默认 `0`）**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`maxValue`（`number`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`minValue`（`number`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`options`（`DictInput`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`padChar`（`string`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`padStart`（`number`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。

### 行为

- **`readonly`（`boolean | Match`，默认 无（假值））**：两侧输入都受 box3 只读链约束：只读时输入框只读、清除与下拉不触发，改值提交不发 `change`。
- **`unitSelectOnly`（`boolean`，默认 `false`）**：为 `true` 时在 `units` 合并后再强制单位框 `canInput = false`：单位输入框 `readOnly`（只能选候选单位，不能手输新单位）；为 `false` 时单位框默认允许手输（`readOnly === false`）。
- **units（单位子配置）**：合并顺序是：先 `UnitConfig` 默认值（含 `mustInOptions: true`、`tipFormat` 等默认项），再用 `units` 做 `_.assign` 覆盖，最后若 `unitSelectOnly` 为真再强制 `canInput = false`。因此 `units` 里可以覆盖 `mustInOptions`（例如改为 `false` 允许手输任意单位字符串）、`tipFormat`、`optionFilter` 等 box3 选项字段；`units` 内 `canInput` 也会受上述顺序影响。
- **emitNumberChange 的值比较**：数字或单位变化时组件构造克隆的新 `vars` 对象，与 `props.value` 深比较不相等才发 `change`（回写新对象而非原地改 `props.value`）。
- **`autoFocus`（`boolean`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`autoI18n`（`boolean`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`autoSelect`（`boolean`，默认 `true`）**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`units`（`Omit<InputBoxProps, "value">`，默认 未设默认（`undefined`））**：由本组件 `NumConfig` 专门逻辑接管或被 `_.omit` 排除（单位配置请走 `units` 内字段），不作为普通透传字段直接下发。

### 外观

- **`unitWidth`（`string`，默认 `"4em"`）**：右侧单位框宽度（作用在 `.part-unit` 的 `style.width`）。
- **`valueInputAlign`（`string`，默认 `"right"`）**：数字输入框文本对齐方向。
- **`partSep` / `partWidth`（`string` / `number`，默认 `","` / `3`）**：透传给数字输入框的千分位格式化参数。
- **`align`（`CssAlignment`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`boxFontSize`（`AspectSize`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`boxPadding`（`AspectSize`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`boxRadius`（`AspectSize | "none"`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`flexAuto`（`boolean`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`gap`（`AspectSize`，默认 未设默认（`undefined`））**：由本组件 `NumConfig` 专门逻辑接管或被 `_.omit` 排除（单位配置请走 `units` 内字段），不作为普通透传字段直接下发。
- **`hideBorder`（`boolean`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`inputStyle`（`Vars`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`mainBodyStyle`（`Vars`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`partMainStyle`（`Vars`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`partSep`（`string`，默认 `,`）**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`partTo`（`HDirecton`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`partWidth`（`number`，默认 `3`）**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`placeholder`（`string`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`prefixHoverIcon`（`IconInput | null`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`prefixIcon`（`IconInput | null`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`prefixIconFor`（`BoxIconFor<any>`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`suffixHoverIcon`（`IconInput | null`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`suffixIcon`（`IconInput | null`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`suffixIconFor`（`BoxIconFor<any>`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`tipListMinWidth`（`string`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`tipListWidth`（`string`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`type`（`LogicType`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。
- **`width`（`string`，默认 未设默认（`undefined`））**：未被 `NumConfig` 的 `_.omit` 排除，随 `NumConfig` 透传给左侧数字子框 `TiInputNum` 消费（`TiInputNumUnit.vue` `NumConfig`）。

### 回调

- **setNumber（函数形态）**：接管数字写回逻辑；把数字转成字符串保存等 opt-in 转换都在这里做，不要指望 `numAsStr`。
- **setUnit（函数形态）**：接管单位写回逻辑。

### 嵌套

本组件未提供外部插槽；左侧数字框与右侧单位框（内部 `TiInput`）位置与结构由模板固定。

### 事件

- **`change`**（载荷 `Vars`，典型为 `{number: number | string, unit: string | null}`）：数字或单位变化且新对象与 `props.value` 深比较不等时发出。数字部分遵循 `TiInputNum` 提交规则（空数字回退 `defaultNumber ?? 0`），单位部分空值默认写 `null`（`setUnit` 的 `unit || null`）。

## 更多例子

下面逐个对应 `ti-xxx-index.ts` 中的 `exampleProps`（示例名与注册表 `name` 保持一致，JSON 为 `comConf` 原文，Vue 为等价标签写法）。

下面三例与注册表 `ti-input-num-unit-index.ts:43` 的 `exampleProps` 顺序一致：**`amount` → `volume` → `weight`**，且全部使用修正后的 `precision: 100`（源 `example/ex-input-num-unit-*.ts` 中的旧字段 `precise` 已在本任务源码补丁中同步改为 `precision`）。三例分别引用外部命名字典 `#Currencies`、`#VolumeUnits`、`#WeightUnits`：**TiJS 仓库未内置这些字典数据，使用前须先按 [字典模型](../../10.concepts/06-dict-model.md) 注册对应单位字典**，否则单位候选为空（初值单位文本会回退显示原始 code）。

### i18n:ti-input-num-unit-example-amount（`amount`）

**JSON 配置**

```json
{
  "value": {
    "number": 500.32,
    "unit": "CNY"
  },
  "precision": 100,
  "units": {
    "options": "#Currencies"
  }
}
```

**Vue 标签**

```xml
<TiInputNumUnit
  :value="{number: 500.32, unit: 'CNY'}"
  :precision="100"
  :units="{options: '#Currencies'}"
  @change="onChange"
/>
```

引用 `#Currencies` 字典与 `unit: 'CNY'`，`precision: 100`（两位小数倍率）。

### i18n:ti-input-num-unit-example-volume（`volume`）

**JSON 配置**

```json
{
  "value": {
    "number": "78.382",
    "unit": "CU"
  },
  "precision": 100,
  "units": {
    "options": "#VolumeUnits",
    "useRawValue": false,
    "tipList": {}
  }
}
```

**Vue 标签**

```xml
<TiInputNumUnit
  :value="{number: '78.382', unit: 'CU'}"
  :precision="100"
  :units="{options: '#VolumeUnits', useRawValue: false, tipList: {}}"
  @change="onChange"
/>
```

引用 `#VolumeUnits` 字典，`value.number` 初态为字符串 `'78.382'`，`precision: 100`。

### i18n:ti-input-num-unit-example-weight（`weight`）

**JSON 配置**

```json
{
  "value": {
    "number": "9.75",
    "unit": "KG"
  },
  "precision": 100,
  "units": {
    "options": "#WeightUnits"
  }
}
```

**Vue 标签**

```xml
<TiInputNumUnit
  :value="{number: '9.75', unit: 'KG'}"
  :precision="100"
  :units="{options: '#WeightUnits'}"
  @change="onChange"
/>
```

引用 `#WeightUnits` 字典，`value.number` 初态为字符串 `'9.75'`，`precision: 100`。

## 总结

需要数字和单位成对录入选 `TiInputNumUnit`。牢记 `numAsStr` 未实现（转字符串用 `setNumber` 或 `valueType: 'str'`）、精度名是 `precision` 不是 `precise`、最小可用配置用内联 `units.options` 最稳妥；单位框本体是 `TiInput` 而非 `TiDroplist`。

## 延伸阅读

- **源码入口**
  - `src/lib/input/num-unit/ti-input-num-unit-index.ts` —— 注册表信息与示例配置。
  - `src/lib/input/num-unit/ti-input-num-unit-types.ts` —— `InputNumUnitProps`、`InputNumUnitEmitter`。
  - `src/lib/input/num-unit/TiInputNumUnit.vue` —— 数值区与单位区组合接线。
  - `src/lib/input/num-unit/use-num-unit.ts` —— 值对象读写与单位切换。
- **相关文档**
  - 数字部分精度、分段与 `valueType` 规则：[ti-input-num](ti-input-num.md)。
  - 右侧单位输入框本体（box3 行为与选项能力）：[ti-input](ti-input.md)。
  - 单位候选过滤与联动配置说明：[options-cascade](../../40.features/options/options-cascade.md)。
  - 命名字典注册与主机制：[字典模型](../../10.concepts/06-dict-model.md)。
  - 共享 Props：[02-common-props.md](../../10.concepts/02-common-props.md)。
