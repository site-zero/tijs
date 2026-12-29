---
title: TiInputPassword 密码输入框
keywords: [密码, password, TiInputPassword, 密码强度, 遮蔽输入, 显示隐藏密码]
status: done
---

# TiInputPassword 密码输入框

## 介绍

`TiInputPassword` 是带遮蔽切换与强度指示条的密码输入框，适合登录、改密表单。
**两个最影响表单接线的默认事实：`change` 在每次原生 `input` 输入时即时发出（不是失焦才提交），且空字符串载荷会转成 `null`；强度条不是只按长度粗分。**
- 组件 `race` 为 `INPUT`，源码目录为 `src/lib/input/passwd/`。
- **只读契约**：只读时原生 `<input>` 同时带 `readonly` 与 `disabled`（`TiInputPassword.vue:104-105`）、隐藏明文切换按钮，并在 `tryNotifyChange` 拦截程序化 `input` 事件改值，不发 `change`。
- 强度条只是本地视觉辅助提示，**高安全场景请在服务端/业务校验里自行设定复杂度与最小长度策略**，不要拿指示条档位代替安全校验。

## 例子

先给一份最小可用配置，同时给出 schema / `comConf` 的 JSON 形态与 Vue 模板形态（两者配置项等价，Vue 片段附 `@change` 监听入口）：

### JSON 配置

```json
{
  "value": null
}
```

`value: null` 初始为空密码（组件 `value` 默认也是 `null`）；输入任意字符立即触发 `change`，删光后收到 `change(null)`。

### Vue 标签调用

```xml
<TiInputPassword
  :value="null"
  @change="onChange"
/>
```

（Vue 标签片段的 props 绑定与上面的 JSON `comConf` 一一对应；`@change` 为可选事件监听示例。）

## 控件参数

> 机械共享 Props（尺寸、颜色、样式、提示、禁用等横切字段）不在此逐一复制，见 [共享 Props](../../10.concepts/02-common-props.md)。`readonly` 因涉及本组只读契约在本篇「行为」单列。

### 数据

- **`value`（`string | null`，默认 `null`）**：当前密码（`TiInputPassword.vue` `withDefaults` 默认 `null`）。输入过程中每次 `input` 都会比较新值与 `props.value`：非受控固定 `value` 不更新时，只要与固定值不等每次都会重复发；请用 `v-model` / 受控回写。空串 `''` 被转为 `null` 再比较与发出。

### 行为

- **`readonly`（`boolean | Match`，默认 无（假值））**：为真时输入框 `readOnly` + `disabled`、隐藏 `.part-toggle` 明文切换按钮，`setFocused` / `toggleVisible` 内部有只读守卫，`tryNotifyChange`（`use-ti-input-password-api.ts:106`）首行拦截任何改值 emit。
- **`allowToggleVisible`（`boolean`，默认 `true`）**：非只读时是否显示右侧「显示/隐藏明文」切换按钮（`.part-toggle`）。
- **`autoSelect`（`boolean`，默认 `true`）**：聚焦时是否自动全选已有密码文本（`withDefaults` 默认 `true`）。
- **`weakSize`（`number`，默认 `8`）**：强度评估的**短路长度阈值**（不是密码框 `maxlength`）：`weakSize > 0` 且密码长度 `< weakSize` 时直接判最弱档（level 1）；设为 `0` 可关闭长度短路。长度达到阈值后进入字符复杂度综合评分。
- **disabled（说明）**：`withDefaults` 代码里虽写了 `disabled: false`，但 `InputPasswordProps` 类型未声明它，且模板 `:disabled="api.isReadonly.value"` 只由只读状态决定——不要把它当作公开 Props 使用。
- **`autoI18n`（`boolean`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.autoI18n`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。

### 外观

- **`showIndicator`（`boolean`，默认 `true`）**：是否在输入框下方显示强度指示器（`.part-indicator`）。
- **`width`（`string`，默认 无）**：外层宽度 CSS 值。
- **`placeholder`（`string`，默认 无）**：空值时占位提示（组件 `placeholder` 来自共享占位配置）。
- **`align`（`CssAlignment`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.align`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。
- **`boxFontSize`（`AspectSize`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.boxFontSize`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。
- **`boxPadding`（`AspectSize`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.boxPadding`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。
- **`boxRadius`（`AspectSize | "none"`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.boxRadius`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。
- **`flexAuto`（`boolean`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.flexAuto`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。
- **`hideBorder`（`boolean`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.hideBorder`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。
- **`inputStyle`（`Vars`，默认 未设默认（`undefined`））**：源码运行链读取该字段（消费点证据：`TiInputPassword.vue:68`），参与样式、提示或交互计算；共享机制可对照 [共享 Props](../../10.concepts/02-common-props.md)。
- **`mainBodyStyle`（`Vars`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.mainBodyStyle`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。
- **`partMainStyle`（`Vars`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.partMainStyle`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。
- **`tipListMinWidth`（`string`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.tipListMinWidth`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。
- **`tipListWidth`（`string`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.tipListWidth`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。
- **`type`（`LogicType`，默认 未设默认（`undefined`））**：类型链继承声明字段，但本组件 SFC 模板与主 hook 未直接读取 `props.type`（多为底座/共享类型继承的剩余声明键），在本组件当前视图下不保证生效。

### 回调

本组件无此组专属回调参数（行为通过事件与 `v-model` 完成）。

### 嵌套

本组件未提供插槽，输入框、切换按钮与强度条由模板固定渲染。

### 事件

- **`change`**（载荷 `string | null`）：在原生 `<input>` 的 `@input`（`TiInputPassword.vue:110`）**每次输入即时触发**，不是失焦或回车才提交。空串统一转为 `null`；仅当转换后的值 `v2 !== props.value` 时发出（受控 `'abc'` 依次输入 `'ab'`、`'abcd'`、`''` 收到 `['ab', 'abcd', null]`）。
- **强度档位算法**（辅助视觉提示，`src/lib/input/passwd/support/eval-passwd-strength.ts:25` 起，已实测核对）：
  - 空值 / 空串返回 `0`（`level 0` 表示无密码）；`weakSize > 0 && 密码.length < weakSize` 直接短路返回 `1`（`:38`）。
  - 长度分：长度 `>= 6` 加 1、`>= 10` 再加 1、`>= 16` 再加 1（满分 3 分）；四类字符各加 1：小写字母、大写字母、数字、特殊字符（`/[^a-zA-Z0-9]/`）。
  - 组合奖励：包含的字符类别数 `>= 3` 加 1，`>= 4` 再加 1（最多加 2 分）。
  - 总分映射（`:74-78`）：`score <= 2` → `1`；`score <= 4` → `2`；`score <= 5` → `3`；`score <= 7` → `4`；其余（`>= 8`）→ `5`。
  - 实测样例（`weakSize: 8`）：`'abcdefgh'` 为 `1`（长度 8 < 短路阈值 8 不短路，长度分 1 + 小写 1 = 2 → 1 档；`'aaaa'` 短于 8 短路也是 1）；`'abcdefghij'` 为 `2`（长度分 2 + 小写 1 = 3）；`'ABCDEFGHIJKLMN12'`（长 16，大写+数字）总分 5 为 `3`；`'a1!Abcdef'`（四类齐全且长 9）总分 7 为 `4`；`'a1!Abcdef1234567'`（长 16 四类）总分 9 为 `5`。`'a1!'` 在 `weakSize: 8` 下为 `1`，`weakSize: 0` 下为 `2`（长度分 0 + 三类 3 + 组合 1 = 4 → 2 档）。

## 更多例子

下面逐个对应 `ti-xxx-index.ts` 中的 `exampleProps`（示例名与注册表 `name` 保持一致，JSON 为 `comConf` 原文，Vue 为等价标签写法）。

### i18n:simple（`simple`）

**JSON 配置**

```json
{
  "value": "",
  "placeholder": "Please input password"
}
```

**Vue 标签**

```xml
<TiInputPassword
  value=""
  placeholder="Please input password"
  @change="onChange"
/>
```

示例 `value: ''` 只是初始挂载显示空输入框的初态，组件自身默认 `value` 是 `null`；用户一旦清空输入，`change` 载荷发 `null` 而非 `''`。

## 总结

需要密码遮蔽、可见性切换与辅助强度条时选 `TiInputPassword`。接入表单时把校验放在 `@input` 即时流或独立提交按钮上，并兼容 `null` 清空值；强度条按长度阈值 + 四类字符 + 组合奖励综合评分，但不能替代服务端安全策略。

## 延伸阅读

- **源码入口**
  - `src/lib/input/passwd/ti-input-password-index.ts` —— 注册表信息与示例配置。
  - `src/lib/input/passwd/ti-input-password-types.ts` —— `InputPasswordProps`、`InputPasswordEmitter`。
  - `src/lib/input/passwd/TiInputPassword.vue` —— 视图与强度计算。
  - `src/lib/input/passwd/use-ti-input-password-api.ts` —— 明文切换与强度分级。
- **相关文档**
  - 普通单行输入（失焦 `change` 提交）：[ti-input](ti-input.md)。
  - 共享 Props：[02-common-props.md](../../10.concepts/02-common-props.md)。
