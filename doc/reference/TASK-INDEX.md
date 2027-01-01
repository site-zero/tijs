---
title: 按任务找入口
keywords: [任务索引, 想做什么, 级联, 联动, 动态选项, 动态字典, optionFilter, 依赖选项, 二级下拉, 条件选项, linkFields, 清空子字段]
status: done
---

# 按任务找入口（TASK-INDEX）

> 人工策划的任务导航：搜别名定位，详情见目标文档。

## 怎么用

- **边界**：只收高频任务；组件 / Prop 名查 [组件手册](30.components/README.md) 或 [INDEX.md](INDEX.md)，源码查 [SOURCEMAP.md](SOURCEMAP.md)。
- **层级约定**：L1 场景域（6 个）→ L2 任务（读者语言 + 别名）→ L3 落点（首选 / 最小示例 / 机制 / 备选/不要走弯路）。
## 1. 选项与字典
### 1.1 选项来自静态数组（写死几个候选）｜别名：静态选项、本地选项
- **首选**：`options: [{value,text}]`；下拉 [TiDroplist](30.components/input/ti-droplist.md)，平铺 [TiCheckList](30.components/input/ti-check-list.md) / [TiSwitcher](30.components/input/ti-switcher.md)。
- **最小示例**：[TiRadioList 例子](30.components/input/ti-radio-list.md)。
- **机制**：[字典模型](10.concepts/06-dict-model.md)、[use-options](40.features/options/use-options.md)。
- **备选/不要走弯路**：多控件复用 → 1.2；字段名不标准用 `DictSetup`；随父字段变化 → 1.4。
### 1.2 选项来自静态字典（多控件复用同一组选项）｜别名：静态字典、字典名
- **首选**：`Dicts.getOrCreate` 注册，`options: "#名称"`；[Dicts](20.core-utils/30-dicts.md)、[use-dict](40.features/options/use-dict.md)（展示组件）。
- **最小示例**：[TiInput 例子](30.components/input/ti-input.md)（`#Countries`）。
- **机制**：[字典模型](10.concepts/06-dict-model.md)（`DictSetup` / 字典名）。
- **备选/不要走弯路**：一次性数组别全局注册；静态未注册 `checkDict` 抛错，动态缺键 `undefined`；随上下文 → 1.3 / 1.4。
### 1.3 选项来自动态字典（随表单上下文生成选项）｜别名：动态选项、动态字典、依赖选项
- **首选**：`createDynamicDict((vars) => createDict(makeDictOptions({data})), "名称")`；字段 `options: "#名称(=country)"` + `dictVars` + `dynamic: true`；见 [options-cascade 方案 B](40.features/options/options-cascade.md)、[use-options](40.features/options/use-options.md)。
- **最小示例**：[options-cascade 方案 B](40.features/options/options-cascade.md)。
- **机制**：[字典模型 · 动态字典](10.concepts/06-dict-model.md)（`name.key` 缓存、缺键 `undefined`）。
- **备选/不要走弯路**：同字典筛子集用 1.4 更轻；缓存键、缺键、清旧值等边界见 [options-cascade 方案 B](40.features/options/options-cascade.md)。
### 1.4 下拉选项随另一字段动态过滤（级联）｜别名：级联、联动、动态选项、依赖选项、二级下拉、条件选项、选项过滤
- **首选**：字段 `dynamic: true` + `optionKeepRaw: true` + `optionFilter: {type: "=cate0"}`；配置与支持组件见 [options-cascade](40.features/options/options-cascade.md)（方案 A），hook 见 [use-options-filter](40.features/options/use-options-filter.md)。
- **最小示例**：[options-cascade 方案 A](40.features/options/options-cascade.md)。
- **机制**：[use-options-filter](40.features/options/use-options-filter.md)（对象 / 函数 / `lookup`）。
- **备选/不要走弯路**：坑点清单（`optionKeepRaw`、函数式 `evalFunc`、Match 语义、过滤不清值）见 [options-cascade](40.features/options/options-cascade.md) 与 [use-options-filter](40.features/options/use-options-filter.md)；`TiInputCombo` 不支持 `optionFilter` / `fixedOptions`。
### 1.5 按关键字远程查询 / 异步加载选项（自动补全）｜别名：远程查询、自动补全
- **首选**：自由输入 + 建议用 [TiInputCombo](30.components/input/ti-input-combo.md) 的 `loadOptions(query)`；`TiInput`（box3）按关键字查远程字典（`DictSetup.query`）必须开 `tipUseHint: true`（默认 `false`）；“只能选候选”再开 `mustInOptions: true`，按需设 `canInput`（box3 默认 `canInput: true` 可输入检索；只点选可设 `false` 或直接用 [TiDroplist](30.components/input/ti-droplist.md)）。
- **最小示例**：见本条下方 `InputBoxProps` 组件 Props 配置（先 `Dicts.createDict` 注册命名远程字典，`options` 传字典名字符串）；`TiDroplist` 已在组件内固定 `canInput: false`、`mustInOptions: true`（`DroplistProps` 已 Omit 这两项，外部不要传），远程按关键字查询仍需自开 `tipUseHint: true`。
- **机制**：[use-options-reloading](40.features/options/use-options-reloading.md) 只服务 `TiInputCombo` 的 `loadOptions(query)` 回调（其示例用 `dict.queryData(hint ?? '')` 字符串查询，空串回退全量；box3 不走该 hook）；box3 选项加载与 `DictSetup.query` / `queryData` 契约见 [字典模型](10.concepts/06-dict-model.md)。
- **备选/不要走弯路**：只配 `query` 不开 `tipUseHint` 不会按关键字调 `queryData`（`hint` 为空且未开 `forceCookHint` 时也走全量 `getData`）；`InputBoxProps.options` 的 TS 类型是 `DictInput`（`string | DictName | Vars[]`），直传 `DictSetup` 对象字面量会报类型错，改用命名字典字符串；本地字典直接 `options`（1.1 / 1.2）。
最小 Props 配置（组件 Props 层，写进 TiInput 的 Props；字典 query 契约只链接不重复展开）：
```ts
import { Dicts } from '@site0/tijs';
import type { InputBoxProps } from '@site0/tijs';

// 先注册命名远程字典（DictSetup.query 的入参约定与取消边界见 06-dict-model.md）
Dicts.createDict(
  Dicts.makeDictOptions({
    data: [], // 空 hint 且未开 forceCookHint 时的全量兜底数据
    query: async (_dict: any, hint: any) => {
      const q = typeof hint === 'string' ? hint : '';
      return [{ value: 'CN', text: 'China' }].filter((it) => it.value.toLowerCase().includes(q.toLowerCase()) || it.text.toLowerCase().includes(q.toLowerCase()));
    },
    value: 'value',
    text: 'text',
  }),
  'remote-task-dict',
);

// TiInput（box3）远程查询 + 只能选候选的关键 Props：options 用命名字典字符串（符合 DictInput 类型）
export const remoteSelectProps: InputBoxProps = {
  options: 'remote-task-dict',
  tipUseHint: true,    // 默认 false；不开则输入关键字仍走 getData 全量加载
  mustInOptions: true, // 提交不在候选中的值时清成 null
  canInput: true,      // 允许输入关键字检索候选；若只能下拉点选可改 false 或用 TiDroplist
};
```
### 1.6 选项前加清除项 / 固定项｜别名：清除项、固定项、showCleanOption
- **首选**：`showCleanOption` 插清除项（`value: null`）、`fixedOptions` 置顶、`clearOptionItem*` 定制；组件同 1.4；入口 [use-options-filter](40.features/options/use-options-filter.md)。
- **最小示例**：[TiDroplist with_icon 示例](30.components/input/ti-droplist.md)（`showCleanOption` + `prefixIconFor: "clear"`）。
- **机制**：[use-option-item](40.features/options/use-option-item.md)（清除项索引偏移）。
- **备选/不要走弯路**：别往 `options` 里塞假清除项；固定项 / 清除项不参与过滤；`TiInputCombo` 只支持 `showCleanOption`；详见 [use-options-filter](40.features/options/use-options-filter.md)。
## 2. 表单与字段联动
### 2.1 表单录入一条记录（表单 / 字段布局）｜别名：表单、字段录入、TiForm
- **首选**：[TiForm](30.components/shelf/ti-form.md)（`data` + `fields` + `@change`）；精细栅格 / 字段组用 [TiGridFields](30.components/shelf/ti-grid-fields.md)；并排输入用 [TiInputGroup](30.components/input/ti-input-group.md)。
- **最小示例**：[TiForm 例子](30.components/shelf/ti-form.md)。
- **机制**：[field 概述](40.features/field/field-overview.md)、[use-form-field-change](40.features/field/use-form-field-change.md)、[use-field-change](40.features/field/use-field-change.md)。
- **备选/不要走弯路**：分页签 → [TiTabsForm](30.components/shelf/ti-tabs-form.md)；未知对象 → [TiEditPairs](30.components/edit/ti-edit-pairs.md)；多行记录 → [TiEditRecords](30.components/edit/ti-edit-records.md)；`TiForm` 不改 `data`、默认 `diff`，`@change` 回写。
### 2.2 改了父字段清空子字段 / 联动其他字段（linkFields）｜别名：字段联动、联动、清空子字段、linkFields
- **首选**：`TiForm` / `TiGridFields` 传 `linkFields`：键为父字段 `uniqKey`，异步函数返回 `[{name: '子字段', value: null}]`，并入 `change-fields` / `change`；入口 [TiGridFields](30.components/shelf/ti-grid-fields.md)、[TiForm](30.components/shelf/ti-form.md)、[use-field-change](40.features/field/use-field-change.md)。
- **最小示例**：[options-cascade 方案 C](40.features/options/options-cascade.md)（清空 `cate1` 的 Vue / TS 写法）。
- **机制**：[use-form-field-change](40.features/field/use-form-field-change.md)（`FieldRefer` 解析）与 [use-field-change](40.features/field/use-field-change.md)（联动键取 `change.uniqKey` 查 `linkFields`）。
- **备选/不要走弯路**：`linkFields` 只改值、不过滤候选；**联动返回的改动不触发子字段的必选/自定义校验、不走 `serializer`，也不做 `defaultAs/emptyAs` 规整**（见 [use-field-change · 注意事项](40.features/field/use-field-change.md)）；未定义子字段、回填边界见 [use-field-change](40.features/field/use-field-change.md) 与 [options-cascade 方案 C](40.features/options/options-cascade.md)。
### 2.3 按状态切换字段控件 / 自定义字段配置（comType / dynamic）｜别名：字段控件、动态字段、dynamic
- **首选**：字段项三对 `comType` / `comConf`、`readonlyComType` / `readonlyComConf`、`activatedComType` / `activatedComConf`，并开 `dynamic: true` 解释 `=字段`；入口 [use-field-com](40.features/field/use-field-com.md)。
- **最小示例**：[use-field-com 字段项配置示例](40.features/field/use-field-com.md)（含 `dynamic: true` 与 `explainOptions` 的完整字段配置）或 [TiGridFields 例子](30.components/shelf/ti-grid-fields.md)。
- **机制**：[use-field-com](40.features/field/use-field-com.md)（三条配置路径与 `autoGetCom`）与 [field 概述](40.features/field/field-overview.md)。
- **备选/不要走弯路**：`dynamic` 会解释整个 `comConf`——函数值默认被立即求值，保留函数需 `explainOptions: { evalFunc: false }`，但 `evalFunc: false` **只可靠作用于默认 `comConf` 路径**（显式 `readonlyComConf` / `activatedComConf` 路径不透传 `explainOptions`），详见 [use-field-com](40.features/field/use-field-com.md) 与 [options-cascade 方案 D](40.features/options/options-cascade.md)。
### 2.4 字段值提交前转换 / 序列化（serializer）｜别名：序列化、serializer、transformer
- **首选**：按使用位置选——① 配在 `TiForm` / `TiGridFields` / `TiTable` 字段或列上：写 `type`、`defaultAs` / `emptyAs`、`serializer`（写方向）或 `transformer`（读方向，经 `parseFieldConverter` 编译，**自定义 converter 替代内置而非先内置后自定义**），见 [use-field-serializer 字段编译链对照](40.features/field/use-field-serializer.md) 与 [use-field-tranformer 字段链说明](40.features/field/use-field-tranformer.md)；② 自己在代码里逐值转换：才直接调独立低层 hook [use-field-serializer](40.features/field/use-field-serializer.md) / [use-field-tranformer](40.features/field/use-field-tranformer.md)。
- **最小示例**：见本条下方字段配置示例块（`FieldRefer` 字段项配置，供 `TiForm` / `TiGridFields` 的 `fields` 接收，不是独立低层 hook 片段）。
- **机制**：[use-field-change](40.features/field/use-field-change.md)（主字段 `field.serializer` 存在时的规整 → 校验 → 联动 → 通知）与 [parseFieldConverter 编译关系说明](40.features/field/use-field-serializer.md)。
- **备选/不要走弯路**：字段链只在 `field.serializer` 存在时做 `defaultAs/emptyAs` 规整，且 default/empty 替换值不再调 serializer（独立 `useFieldSerializer` 会把非 nil 兜底值继续过内置 `serialize`，且受 `_.isEmpty` 把 `false`/`0` 当空的规则影响）；字段链自定义 `serializer`/`transformer` 替代内置转换；联动字段不走序列化与默认值规整（见 2.2）；字段属性名是 `transformer` / `serializer`，只有 `use-field-tranformer` 的**文件名/文档名**拼写为 `tranformer`（少一个 `r`）。
字段项最小配置（自定义 `serializer` 替代内置序列化）：
```ts
import type { FieldRefer } from '@site0/tijs';

// 字段配置层（TiForm / TiGridFields 字段项）：自定义 serializer 替代内置序列化器
export const amountFields: FieldRefer[] = [
  {
    name: 'amount',
    type: 'Integer',
    serializer: (val: any) => Math.round(Number(val)),
  },
];
```
### 2.5 批量修改 / 多行记录 / 表格行编辑｜别名：批量修改、记录编辑、行编辑
- **首选**：批量勾选字段 → [TiBatchForm](30.components/edit/ti-batch-form.md)；对象数组增删行、行 open 弹出编辑表单（`form.fields` 或按表格列推断）、表头 `JSON` 查看当前副本 → [TiEditRecords](30.components/edit/ti-edit-records.md)；未知对象 → [TiEditPairs](30.components/edit/ti-edit-pairs.md)；表格内联编辑 → [TiTable](30.components/view/ti-table.md)（`activatedComType` + `row-change` / `cell-change`）。
- **最小示例**：[TiBatchForm 例子](30.components/edit/ti-batch-form.md)。
- **机制**：[use-field-com](40.features/field/use-field-com.md)。
- **备选/不要走弯路**：单条录入 → 2.1；`TiTable` 默认 `editable: true`，纯展示关掉；`TiEditRecords` 无 `newItem` 无新增按钮；`TiBatchForm` 未勾选不进回传。
## 3. 输入与校验
### 3.1 文本输入与值规整（去空格 / 大小写 / 格式化）｜别名：文本框、密码、去空格、大小写
- **首选**：密码 → [TiInputPassword](30.components/input/ti-input-password.md)；基础输入 → [TiInput](30.components/input/ti-input.md)；纯文本见最小示例；值管道规整 / 展示加工首选 [use-value-pipe](40.features/value/use-value-pipe.md)（管道清单见 [dft-val-pipes](40.features/value/dft-val-pipes.md)）；[use-value-input](40.features/value/use-value-input.md) 为独立异步规整 hook（当前无组件消费）。
- **最小示例**：[TiInputText 例子](30.components/input/ti-input-text.md)。
- **机制**：[use-display-text](40.features/value/use-display-text.md)（`text|value` 优先级）。
- **备选/不要走弯路**：组件输入去空格走 `valuePiping` 默认 `$TRIM`（其 `trimed` 开关未接线，`$TRIM` 总执行；不去空白时在 `valuePiping` 中去掉 `$TRIM`）；不要用 `use-value-input` 当组件去空格方案（当前无组件消费，其 `trimed` 只在独立调用 `tidyValue` 时生效）；标签集合用 [TiInputMultiLines](30.components/input/ti-input-multi-lines.md)、编码 + 描述用 [TiInputCode](30.components/input/ti-input-code.md)。
### 3.2 数字、金额、单位与区间、评分｜别名：数字输入、金额、区间、评分
- **首选**：数值 + 单位 [TiInputNumUnit](30.components/input/ti-input-num-unit.md)（`optionFilter` 写在 `units`）；区间 [TiInputNumRange](30.components/input/ti-input-num-range.md)；评分 [TiScore](30.components/input/ti-score.md)；数字 / 格式化见最小示例。
- **最小示例**：[TiInputNum 例子](30.components/input/ti-input-num.md)（`precision` 基数、`partTo` 分段；`mode` 支持普通输入 `input` / 步进 `spin`（`stepPlacement` 左 `left`、右 `right` 或首尾加减 `ends`，配 `step`）/ 滑杆 `slider`（`sliderOrientation` 聚焦浮动纵滑杆 `vertical` 或内嵌横滑杆 `horizontal`，配 `minValue`、`maxValue`、`sliderHeight`））。
- **机制**：[use-input-range-api](40.features/range/use-input-range-api.md)、[range 概述](40.features/range/range-overview.md)、[Num](20.core-utils/80-num.md)。
- **备选/不要走弯路**：`precision` 不是小数位数；别用文本 + 正则拼金额；图标 / 经纬度见 [TiInputIcon](30.components/input/ti-input-icon.md)（占位）、[TiInputLngLat](30.components/input/ti-input-lnglat.md)；颜色录入见 3.6。
### 3.3 日期、时间与日期范围｜别名：日期、时间、日期范围、日历
- **首选**：日期 + 时刻 [TiInputDatetime](30.components/input/ti-input-datetime.md)、时刻 [TiInputTime](30.components/input/ti-input-time.md)、区间 [TiInputDateRange](30.components/input/ti-input-date-range.md)、月历 [TiCalendar](30.components/shelf/ti-calendar.md)；选一天见最小示例。
- **最小示例**：[TiInputDate 例子](30.components/input/ti-input-date.md)。
- **机制**：[use-input-range-api](40.features/range/use-input-range-api.md)、[DateTime](20.core-utils/110-datetime.md)（占位符非 moment / dayjs）。
- **Calendar 严格返回值（可选）**：默认 change 保持 legacy（字符串月日不强制补零）；需严格按 valueType 返回 str/date/ms 与标准补零时给 [TiCalendar](30.components/shelf/ti-calendar.md) 传 valueTypeStrict: true（关键词：valueTypeStrict、Calendar 补零、valueType 严格返回）。
- **日内时间段拖拽编排（排班时段、预约占用段、连续吸附顺延、重叠时段缩进）**：用 [TiTimeSlots 日时间槽](30.components/shelf/ti-time-slots.md)（`step` 吸附、`overlap` 重叠控制、拖上部/中间/下沿三种手势；受控 `value` 配 `change` 回写）。
- **周日程与周排程视图（一周从任意天开始、全天事项拖拽/删除、按日时间槽、多行拼月历）**：用 [TiWeeks 周视图](30.components/shelf/ti-weeks.md)（`weekBegin` 0–6 默认周日、`#all-day`/`allDayCom` 覆盖上半区、`timeSlotsProps`/`dayTimeSlots` 供给下半区 `TiTimeSlots`、`showTimeSlots: false` 多行拼月历；受控 `items`/`value`/`dayTimeSlots` 需监听事件回写）。
- **备选/不要走弯路**：区间不是两个日期框；解析按 `timezone` / `valueTimezone`；清空发 `null`；跨天时间块或选单个时刻不要用 `TiTimeSlots`（单时刻用 `TiInputTime`）；单周排程用 `TiWeeks` 而非多行月历 `TiCalendar`。
### 3.4 单选、多选、开关与穿梭（选项组）｜别名：单选、多选、开关、穿梭框
- **首选**：竖排多选 [TiCheckList](30.components/input/ti-check-list.md)；横排 [TiSwitcher](30.components/input/ti-switcher.md)；布尔 [TiToggle](30.components/input/ti-toggle.md) / [TiCheck](30.components/input/ti-check.md)；多选下拉 [TiMultiDroplist](30.components/input/ti-multi-droplist.md)；左右对照 [TiTransfer](30.components/input/ti-transfer.md)；紧凑切换 [TiDropTag](30.components/action/ti-drop-tag.md)；候选多需弹窗检索/分页/表格列判断用 [TiInputPicker](30.components/input/ti-input-picker.md)；竖排单选见最小示例。
- **最小示例**：[TiRadioList 例子](30.components/input/ti-radio-list.md)。
- **机制**：[use-boolean-input](40.features/value/use-boolean-input.md)。
- **备选/不要走弯路**：`TiCheck` / `TiToggle` 的 `values` = `[假值, 真值]`；`TiMultiDroplist` 遮罩提交暂存、清除在值非 `null` 时发 `null`、取消只回滚不 `change`；`TiTransfer` 非只读立即 `change`（只读已全入口防守）；`TiInputPicker` 是「TiInput + 模态框（搜索 + List/Table + 可选 Pager）」：本地 `options` 无分页器、`query` 模式有分页器，`str` 多选用半角逗号拼合、`array` 输出数组，确认才提交（手输另按文本规则编码），区别于轻量下拉 `TiDroplist`。
### 3.5 表单校验、必填与错误提示｜别名：表单校验、必填、校验规则
**按校验时机选链**：字段值变更时校验与提交前数据校验是两条不同执行链，`minLen/maxLen` 只在 `useDataValidate` 链执行。

#### 字段变更时校验（TiForm / TiGridFields 字段链）
- **首选**：字段项写 `required`（布尔或 `Match` 条件）与 `validation`（`#字典名`、`@全局规则`、正则/字符串、`{test, not, message}` 或自定义函数规则），由 [use-field-validate](40.features/validate/use-field-validate.md) 编译后在 [use-field-change](40.features/field/use-field-change.md) 校验中执行。
- **最小示例**：[use-form-field-change 典型调用片段](40.features/field/use-form-field-change.md)（含 `setField` 注册前置与 `['*name', ['age', { required: true }]]` 完整示例）或 [TiGridFields 例子](30.components/shelf/ti-grid-fields.md)。字段项行内最小形态：`{ name: 'name', title: '姓名', required: true, validation: { test: /^[^@]+$/, message: '格式不符' } }`（`FieldRefer` 字段项，须先经 `setField` 注册或作为完整字段项放入）。
- **机制**：[use-form-field-change](40.features/field/use-form-field-change.md)（`FieldRefer` 编译与监控字段）与 [use-field-change](40.features/field/use-field-change.md)（`blockInvalid` 与 `change-validate`）。
- **备选/不要走弯路**：**字段项不支持 `minLen` / `maxLen` 属性**（`GridFieldsInput` 未声明、`buildGridFields` 不编译、`useFieldChange` 不读取），写进 `TiForm` 字段项不会生效，也不会改变旧表单默认可提交性。确需变更时查长度可 opt-in 写在 `validation` 自定义函数里返回 `{ type: 'OK' }` 或 `{ type: 'VALUE_INVALID', message }`；否则走下方提交前/独立数据校验链。`blockInvalid` 决定是否阻断 `change`（失败仍发 `change-validate`，`TiTable` 行编辑链另见 [use-field-change](40.features/field/use-field-change.md)）。

#### 提交前整行 / 增量数据校验（useDataValidate 独立链）
- **首选**：[useDataValidate](40.features/validate/use-data-validate.md) 的 `validateData`（提交前整行）/ `validateChange`（增量键）支持 `required`、`minLen` / `maxLen`、`validation` 与 `okAs`；需按行存错误并用 `hasVarifyError` 判错时配合 [useValidateResults](40.features/validate/use-validate-results.md)（推荐显式写回第 4 参 `writeBack: true`）。
- **最小示例**：见本条下方 `ts` 配置块（含默认集 `setField` 注册前置与元组 `minLen/maxLen`；固定返回值断言见 [use-data-validate](40.features/validate/use-data-validate.md) 与 [use-validate-results](40.features/validate/use-validate-results.md)）。
- **机制**：[validate 概述](40.features/validate/validate-overview.md)（三种 `FieldRefer` 形态对 `minLen/maxLen` 的保留差异、`uniqKey` 键映射与状态类型）与 [use-validate-results](40.features/validate/use-validate-results.md)（legacy 默认不写回 vs opt-in 写回）。
- **备选/不要走弯路**：`useDataValidate` 字符串/元组引用固定查**默认字段集** `useObjFields()`，须先 `setField` 注册（或用完整 `ValidatableField` 对象，自带必填 `name`/`type`/`title`）；字符串引用会丢注册字段上的 `minLen/maxLen`，元组需在覆盖对象里显式给；仅长度通过且无 `validation` 时不产 `okAs` 条目；`validateDelta` 默认 `legacy` 只清旧行、返回结果但不写回存储。
提交前/增量独立数据校验最小配置（先注册默认集，元组显式带长度约束）：
```ts
import { useObjFields, useDataValidate } from '@site0/tijs';

// useDataValidate 提交前/独立整行或增量校验才消费 minLen / maxLen。
// 前置：useDataValidate 固定取默认字段集 useObjFields()，字符串/元组引用前必须先 setField。
const ofs = useObjFields();
ofs.setField('task_name', { name: 'task_name', title: '姓名', type: 'String' });

export const dataValidator = useDataValidate({
  // 元组显式带长度约束；字符串引用 'task_name' 不会保留注册字段上的 minLen/maxLen
  fields: [['task_name', { minLen: 2, maxLen: 20 }]],
});
void dataValidator;
```
### 3.6 颜色录入与取值格式（valueType / auto）｜别名：颜色选择、取色器、色板、RGB、RGBA、透明度、Hex
- **首选**：颜色输入框 [TiInputColor](30.components/input/ti-input-color.md)：用 `valueType` 指定输出（`rgb` / `rgba` / `rgb-tuple` / `rgba-tuple` / `alpha` / `gray` / `hex3` / `hex6`），默认 `'auto'` 保持输入形态（空值回退 `hex6`）。
- **最小示例**：[TiInputColor 例子](30.components/input/ti-input-color.md)（顶部色相条 + 下方二维 HSV 饱和度/明度色板、悬停显示实时 HEX6 而不改值、R/G/B/透明度复用 `TiInputNum`；含 8 种输出格式对照表与 `auto` 边界）。
- **机制**：组件内 `support/color-value.ts` 纯函数转换（不改核心 `TiColor`）；浮层复用 `TiInput` 后缀图标 + `useDocking` 与遮罩模式。
- **备选/不要走弯路**：`auto` 下数字 `0` 与 `1` 是灰度不是透明度，精确 alpha `0`/`1` 要显式 `valueType="alpha"`；纯 `alpha` 模式下色板/RGB/Hex 均 disabled；清空统一 emit `null`，删空输入框文字不会发 `null`。
## 4. 展示与布局
### 4.1 页面分块与栅格布局｜别名：页面布局、栅格布局、分栏、工作台
- **首选**：整页 [TiLayoutGrid](30.components/shelf/ti-layout-grid.md)（`schema` + `blocks`）；多视图 [TiLayoutTabs](30.components/shelf/ti-layout-tabs.md)；单块 [TiBlock](30.components/shelf/ti-block.md)；纯页签条用 TiTabs（4.2）。
- **最小示例**：[TiLayoutGrid 例子](30.components/shelf/ti-layout-grid.md)。
- **机制**：[use-grid-layout](40.features/interaction/use-grid-layout.md)、[use-keep](40.features/shared/use-keep.md)（列宽 / 激活标签）、[组件模型](10.concepts/01-component-model.md)。
- **备选/不要走弯路**：`TiLayoutTabs`（独立区块）≠ `TiTabsForm`（字段分页签）；`TiBlock` 单独用给宽高；`blocks[].name` 对齐 schema；拖拽条需 `bar`。
### 4.2 按钮、动作条与导航｜别名：按钮、动作条、页签、侧边栏
- **首选**：[TiActionBar](30.components/action/ti-action-bar.md)、[TiTabs](30.components/action/ti-tabs.md)、[TiSidebar](30.components/action/ti-sidebar.md)、[TiCrumb](30.components/tile/ti-crumb.md)；按钮见最小示例。
- **最小示例**：[TiButton 例子](30.components/action/ti-button.md)。
- **机制**：[事件绑定](10.concepts/03-event-binding.md)、[use-visibility](40.features/shared/use-visibility.md)。
- **备选/不要走弯路**：`TiButton` 配 `action` 后不再 emit；`TiTabs` / `TiSidebar` 不持有选中态、由调用方回写；`TiActionBar` 汇总到 `fire`；`TiSidebar` 的 `path` 路由 / `href` 外链。
### 4.3 文本、图标、图片与标签展示（含上传）｜别名：标签、图标、图片、上传
- **首选**：[TiLabelTags](30.components/tile/ti-label-tags.md) 多值翻译、[TiTags](30.components/tile/ti-tags.md) 标签组、[TiIcon](30.components/tile/ti-icon.md) / [TiImage](30.components/tile/ti-image.md) / [TiThumb](30.components/tile/ti-thumb.md)、[TiTextSnippet](30.components/tile/ti-text-snippet.md)、[TiUploadBar](30.components/tile/ti-upload-bar.md) / [TiUploadTile](30.components/tile/ti-upload-tile.md)；单值见最小示例。
- **最小示例**：[TiLabel 例子](30.components/tile/ti-label.md)。
- **机制**：[use-dict](40.features/options/use-dict.md)、[use-value-translator](40.features/value/use-value-translator.md)、[use-icon-text](40.features/shared/use-icon-text.md)。
- **备选/不要走弯路**：`TiTags` 吃 `TagItem[]` / `Vars`；`TiImage` / `TiUpload*` 不发起 HTTP 上传；`TiImage.canDropFile` 默认 `false`；富文本 / HTML / 代码见 [TiEditRich](30.components/edit/ti-edit-rich.md)、[TiHtmlSnippet](30.components/tile/ti-html-snippet.md)、[TiHtmlFrame](30.components/tile/ti-html-frame.md)、[TiHtmlPage](30.components/view/ti-html-page.md)、[TiCodeEditor](30.components/edit/ti-code-editor.md)。
### 4.4 表格展示与分页｜别名：表格、数据表、虚拟滚动、分页
- **首选**：[TiTable](30.components/view/ti-table.md)（`columns` + `data`）；[TiPager](30.components/action/ti-pager.md)（`jumper` / `button` / `dotted`，只发事件）。
- **最小示例**：[TiTable 例子](30.components/view/ti-table.md)。
- **机制**：[use-selectable](40.features/interaction/use-selectable.md)、[use-large-scrolling](40.features/interaction/use-large-scrolling.md)。
- **备选/不要走弯路**：层级 → 4.5；排序条件用 [TiSorter](30.components/edit/ti-sorter.md)；分页由调用方持有；`editable` 默认 `true`，纯展示关掉；编辑事件 `row-change` / `cell-change`。
### 4.5 列表、树与树表｜别名：列表、树、树形列表、层级
- **首选**：[TiTree](30.components/view/ti-tree.md)、[TiTreeTable](30.components/view/ti-tree-table.md)（扁平 `id` + `pid`）；普通列表见最小示例。
- **最小示例**：[TiList 例子](30.components/view/ti-list.md)。
- **机制**：[use-tree-data](40.features/interaction/use-tree-data.md)、[use-row-indent](40.features/interaction/use-row-indent.md)。
- **备选/不要走弯路**：`useTreeData` 也支持 `childrenKey` 树；自动加虚拟根；`TiTreeTable` 列编辑 / 拖拽以 `TiTable` 为准（`ing`）；卡片墙 / 瀑布流见 4.7（固定网格用 [TiWall](30.components/view/ti-wall.md)，不等高最短列用 [TiFalls](30.components/view/ti-falls.md)），地图 [TiLbsMap](30.components/view/ti-lbs-map.md)。
### 4.6 加载、空态、进度与流程反馈｜别名：加载中、空态、进度条、流程
- **首选**：[TiRoadblock](30.components/view/ti-roadblock.md) 占位牌、[TiProgressBar](30.components/tile/ti-progress-bar.md) 进度条、[TiProcess](30.components/view/ti-process.md) 流程 + 日志；加载见最小示例。
- **最小示例**：[TiLoading 例子](30.components/view/ti-loading.md)。
- **机制**：[use-icon-text](40.features/shared/use-icon-text.md)。
- **备选/不要走弯路**：`TiLoading` 无独立 Props，透传 `TiRoadblock`（`mode: "cover"` 等）；`TiProgressBar.value` 按 `range`（默认 `[0,1]`）；列表 / 表格空态默认 `TiRoadblock`，用 `emptyRoadblock` 覆盖。
### 4.7 卡片墙与不等高瀑布流｜别名：卡片墙、墙贴、瀑布流、瀑布贴、不等高卡片、图文卡片流
- **首选**：规则行列网格 / 纵向列表墙贴用 [TiWall](30.components/view/ti-wall.md)；不等高卡片最短列瀑布流用 [TiFalls](30.components/view/ti-falls.md)。
- **最小示例**：[TiFalls 例子](30.components/view/ti-falls.md#例子)（`columns` / `minColumnWidth` / `gap` 调布局，`wallItem` 定制卡片）；[TiWall 例子](30.components/view/ti-wall.md)。
- **机制**：[use-selectable](40.features/interaction/use-selectable.md)（两者共用 `data`/`vars`/`wallItem` 与 `select`/`open` 契约）。
- **备选/不要走弯路**：`TiFalls` 无内置无限滚动（滚动到底自行追加 `data`），也不支持 `TiWall` 的 `layoutHint` / `mode`；要触发点选需传 `canSelect: true`。
## 5. 事件与样式
### 5.1 监听值变化与事件回写（@change / fire / 事件适配）｜别名：事件、监听、值变化、回写
- **首选**：输入类「受控 `value` + `@change`」；容器用 `events`；入口 [事件绑定](10.concepts/03-event-binding.md)、[共享 Props](10.concepts/02-common-props.md)。
- **最小示例**：[TiInput 例子](30.components/input/ti-input.md)（`@change`）。
- **机制**：[use-emit-adaptor](40.features/shared/use-emit-adaptor.md)（拦截 / 改名 / 自定义）。
- **备选/不要走弯路**：`value` 不会自动回写，必须监听 `change`；用 `value` + `@change` 不是 `v-model`；容器用 `events` 而不是逐个硬监听。
### 5.2 自定义样式、主题与暗色模式｜别名：样式、主题、暗色模式、换肤
- **首选**：单组件用 `className` / `style`、`type` 等 Props；整站换肤 / 密度用 `<html>` 的 `dark` / `tight` / `auto-color-mode`；入口 [样式体系](10.concepts/05-style-system.md)。
- **最小示例**：[TiButton 控件参数](30.components/action/ti-button.md)（`type` / 分级属性）。
- **机制**：[use-class-style](40.features/shared/use-class-style.md)（`CssUtils`）。
- **备选/不要走弯路**：别硬编码十六进制色值；`html.tight` 现为空覆盖。
### 5.3 只读、显隐、禁用与输入装饰（共享 Props）｜别名：只读、禁用、显隐、前后缀
- **首选**：`readonly`；`visible` / `hidden` / `disabled` / `enabled`（`Match` 配对）；`placeholder`；`prefixIcon / Text`、`suffixIcon / Text`、`prefixIconFor` / `suffixIconFor`；入口 [共享 Props](10.concepts/02-common-props.md)、[use-readonly](40.features/shared/use-readonly.md)、[use-visibility](40.features/shared/use-visibility.md)。
- **最小示例**：[TiInput 更多例子](30.components/input/ti-input.md)（`prefixIconFor` / `suffixIconFor`）。
- **机制**：[use-placeholder](40.features/shared/use-placeholder.md)、[use-prefix-suffix](40.features/shared/use-prefix-suffix.md)。
- **备选/不要走弯路**：`readonly` 与 `disabled` 独立；配对条件先判「是」再判「否」；字段级条件直接写 `readonly` / `visible` / `required`。
### 5.4 悬浮提示与弹层定位｜别名：悬浮提示、tooltip、弹层
- **首选**：[use-tipable](40.features/shared/use-tipable.md)（`registerTip` + `data-tip`）、[use-docking](40.features/shared/use-docking.md)（`genDockingStyle`）；控件 `tip` 等见共享提示字段。
- **最小示例**：[TiToggle 控件参数 tip](30.components/input/ti-toggle.md)。
- **机制**：[共享 Props](10.concepts/02-common-props.md)（`TipableProps` / `DockingProps`）。
- **备选/不要走弯路**：`useTipable()` 无参，配置走 `registerTip(content, config)`；`useDocking.space` 未接线；`genDockingStyle()` 一次性计算。
### 5.5 替换默认图标、换图标库风格与自定义逻辑图标｜别名：换图标、自定义图标、逻辑图标、SVG 图标、图标主题、逻辑图标注册
- **首选**：[Icons 图标系统](20.core-utils/15-icons.md)（`Icons.registerIcons` 在 `main.ts` 启动时覆盖逻辑键，如 `close`、`user`、`@com-table`；支持文件类型 `registerFileTypeIcon` 与 `registerMimeIcon`）；单个图标渲染用 [TiIcon](30.components/tile/ti-icon.md)（`value` 传 `"@逻辑键"`、`"file:pdf"`、`IconObj` 等五种输入）。
- **备选/不要走弯路**：不要逐个模板改 `<i class>`；内联 SVG 需要跟随颜色变色时用 `type:"svg"` 配 `link:false`（或 `.svg` URL 默认走 `<img>` 不变色）。

## 6. 工程与开发
### 6.1 接入项目并跑通第一个组件｜别名：安装、快速开始、main.ts、引导
- **首选**：按 [快速上手](00.start-here/01-getting-started.md) 三步：安装 → `main.ts` 五步引导（`installTiCoreI18n` → `init_ti_std_*` → `createApp` → `installTiComponents` → `updateInstalledComponentsLangs`）→ 引入 `_all.scss` + `app.scss`；入口 [入门](00.start-here/README.md)。
- **最小示例**：[快速上手 · 最小 main.ts 与 TiLabel](00.start-here/01-getting-started.md)。
- **机制**：[组件模型](10.concepts/01-component-model.md)、[国际化 i18n](10.concepts/04-i18n.md)、[样式体系](10.concepts/05-style-system.md)。
- **备选/不要走弯路**：`tiPutComponents` 在 `installTiComponents` 之前；`updateInstalledComponentsLangs` 在其后。
### 6.2 新增一个组件｜别名：新增组件、写组件、TiComInfo
- **首选**：[新增一个组件](101.dev/02-add-component.md)（建目录 → 类型 → `-meta.ts` 纯元数据与 `group` → `-index.ts` 组装 → 视图与注册 → 跑同步脚本）；布局 / 风格 / `init-vue` / 自检见 [write-tijs-com](../skill/write-tijs-com.skill.md)。
- **最小示例**：[新增一个组件](101.dev/02-add-component.md)（第 2~6 步代码）。
- **机制**：[源码布局](101.dev/01-source-layout.md)。
- **备选/不要走弯路**：先定 race 与类型字符串、别改 `TiComRace`；范本 `action/button`、`input/text`、`view/table`；文档同步 `INDEX` / `SOURCEMAP` / 分区 README / `TASK-INDEX`。
### 6.3 跑测试、构建与发布｜别名：测试、vitest、构建、发布
- **首选**：测试 [Vitest 测试约定](101.dev/03-testing.md)；构建发布 [构建与发布](101.dev/04-build-and-release.md)（本地构建统一跑 `npm run build`）。
- **最小示例**：[Vitest · 现有用例写法与怎么跑](101.dev/03-testing.md)。
- **机制**：[write-tijs-com · 版本号维护 / 自检](../skill/write-tijs-com.skill.md)。
- **备选/不要走弯路**：测试按领域放 `src/test/<领域>/`（如 `core/`、`input/`、`action/`、`validate/`、`features/`、`tile/`），组件交互回归可参照 `src/test/input/combo.input-race.test.ts`；非 watch 跑全量用 `./node_modules/.bin/vitest run`（`npm test` 为 watch）；包入口与 Sass 子路径以 [构建与发布](101.dev/04-build-and-release.md) 当前构建脚本为准。
### 6.4 写文档 / 新增篇目与同步索引｜别名：写文档、front-matter、INDEX
- **首选**：[文档与弃用规则](101.dev/05-doc-and-deprecation.md)；全量清单 [INDEX.md](INDEX.md)、源码映射 [SOURCEMAP.md](SOURCEMAP.md)。
- **最小示例**：[文档与弃用规则 · 同步清单](101.dev/05-doc-and-deprecation.md)。
- **机制**：[write-tijs-doc](../skill/write-tijs-doc.skill.md)（第 0 / 3 / 4 / 8 节）。
- **备选/不要走弯路**：源码为准、冲突改文档；同步 `INDEX` / `SOURCEMAP` / 分区 README / `TASK-INDEX`；keywords 照抄 front-matter；`doc/note/`、`_old/` 不发布；弃用组件不写教程。
### 6.5 减小首屏体积 / 按场景按需加载组件｜别名：摇树、按需加载、tree-shake、加载模式、加载分组、首屏体积大
- **首选**：老项目不改代码默认 `full` 全量即可；新工程想精简首屏组件代码时从 `@site0/tijs/runtime` 引入 `tiInitComponents(app, { mode })`（内置 `full` / `site` / `admin` 三种模式或 `tiRegisterMode` 自定义），`main.ts` 在 `app.mount` 前 `await` 完成首屏分组加载；完整示例与「勿混引包根组件值」边界见 [快速上手](00.start-here/01-getting-started.md)。
- **机制**：`COM_GROUPS`/`ComGroup` 分组与 `mode_map`/`ComMode` 模式映射、`tiInitComponents` 两波加载与原地升级见 [组件模型](10.concepts/01-component-model.md)；多入口构建分包与 `sideEffects` 白名单见 [构建与发布](101.dev/04-build-and-release.md)。
- **物料面板元数据**：交互式 JSON 装配编辑器只读组件列表/图标/示例时用纯元数据子路径 `@site0/tijs/meta`（`tiGetComMeta` / `COM_TYPE_METAS`，零 `.vue` 实现）。
- **备选/不要走弯路**：不要为了摇树删包根 `*Info` 或改 `comType` 写法；走 `./runtime` 时不要再从包根静态 import 组件或 `*Info`（会把全量链重新拉回）；依赖 `ti-walnut` 静态包根引用的混合工程保留默认 `full`。
## 延伸阅读
- **源码入口**：本页不对应单个源码文件；反查用 [SOURCEMAP.md](SOURCEMAP.md)。
- **相关入口**：[参考手册首页](README.md)；维护见 [write-tijs-doc](../skill/write-tijs-doc.skill.md)。
