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
- **首选**：自由输入 + 建议用 [TiInputCombo](30.components/input/ti-input-combo.md) 的 `loadOptions(query)`；只能选候选用 `TiInput` 配远程字典（`DictSetup.query`）。
- **最小示例**：[use-options-reloading 典型调用片段](40.features/options/use-options-reloading.md)。
- **机制**：[use-options-reloading](40.features/options/use-options-reloading.md)（hint 去重、loading / ready）。
- **备选/不要走弯路**：本地字典直接 `options`（1.1 / 1.2）；远程候选可放动态字典异步 `data`（1.3）；组件细节见 [TiInputCombo](30.components/input/ti-input-combo.md)。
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
- **机制**：[use-form-field-change](40.features/field/use-form-field-change.md)（`FieldRefer` 解析）。
- **备选/不要走弯路**：`linkFields` 只改值、不过滤候选；未定义子字段、回填、校验等边界见 [use-field-change](40.features/field/use-field-change.md) 与 [options-cascade 方案 C](40.features/options/options-cascade.md)。
### 2.3 按状态切换字段控件 / 自定义字段配置（comType / dynamic）｜别名：字段控件、动态字段、dynamic
- **首选**：字段项 `comType` + `comConf`、`readonlyComType / Conf`、`activatedComType / Conf`；`dynamic: true` 解释 `=字段`；入口 [use-field-com](40.features/field/use-field-com.md)。
- **最小示例**：[TiGridFields 例子](30.components/shelf/ti-grid-fields.md)（`comType` / `comConf` 字段项）。
- **机制**：[field 概述](40.features/field/field-overview.md)。
- **备选/不要走弯路**：`dynamic` 解释整个 `comConf` 的坑（函数值、只读 / 激活态差异）见 [use-field-com](40.features/field/use-field-com.md) 与 [options-cascade 方案 D](40.features/options/options-cascade.md)。
### 2.4 字段值提交前转换 / 序列化（serializer）｜别名：序列化、serializer、transformer
- **首选**：字段定义 `type`、`defaultAs` / `emptyAs`、`serializer`（写）、`transformer`（读）；见 [use-field-serializer](40.features/field/use-field-serializer.md)、[use-field-tranformer](40.features/field/use-field-tranformer.md)。
- **最小示例**：[use-field-serializer 典型调用片段](40.features/field/use-field-serializer.md)。
- **机制**：[use-field-change](40.features/field/use-field-change.md)（规整 → 校验 → 联动 → 通知，`serializer` 在校验前）。
- **备选/不要走弯路**：`emptyAs` 管空值、`defaultAs` 管 `null / undefined`；哨兵 `'~~undefined~~'`；`tranformer` 拼写照源码。
### 2.5 批量修改 / 多行记录 / 表格行编辑｜别名：批量修改、记录编辑、行编辑
- **首选**：批量勾选字段 → [TiBatchForm](30.components/edit/ti-batch-form.md)；对象数组增删行、行 open 弹出编辑表单（`form.fields` 或按表格列推断）、表头 `JSON` 查看当前副本 → [TiEditRecords](30.components/edit/ti-edit-records.md)；未知对象 → [TiEditPairs](30.components/edit/ti-edit-pairs.md)；表格内联编辑 → [TiTable](30.components/view/ti-table.md)（`activatedComType` + `row-change` / `cell-change`）。
- **最小示例**：[TiBatchForm 例子](30.components/edit/ti-batch-form.md)。
- **机制**：[use-field-com](40.features/field/use-field-com.md)。
- **备选/不要走弯路**：单条录入 → 2.1；`TiTable` 默认 `editable: true`，纯展示关掉；`TiEditRecords` 无 `newItem` 无新增按钮；`TiBatchForm` 未勾选不进回传。
## 3. 输入与校验
### 3.1 文本输入与值规整（去空格 / 大小写 / 格式化）｜别名：文本框、密码、去空格、大小写
- **首选**：密码 → [TiInputPassword](30.components/input/ti-input-password.md)；基础输入 → [TiInput](30.components/input/ti-input.md)；纯文本见最小示例；规整 / 展示加工见 [use-value-input](40.features/value/use-value-input.md)、[use-value-pipe](40.features/value/use-value-pipe.md)、[dft-val-pipes](40.features/value/dft-val-pipes.md)。
- **最小示例**：[TiInputText 例子](30.components/input/ti-input-text.md)。
- **机制**：[use-display-text](40.features/value/use-display-text.md)（`text|value` 优先级）。
- **备选/不要走弯路**：`use-value-pipe` 的 `trimed` 未接线，输入去空格用 `use-value-input`；标签集合用 [TiInputMultiLines](30.components/input/ti-input-multi-lines.md)、编码 + 描述用 [TiInputCode](30.components/input/ti-input-code.md)。
### 3.2 数字、金额、单位与区间、评分｜别名：数字输入、金额、区间、评分
- **首选**：数值 + 单位 [TiInputNumUnit](30.components/input/ti-input-num-unit.md)（`optionFilter` 写在 `units`）；区间 [TiInputNumRange](30.components/input/ti-input-num-range.md)；评分 [TiScore](30.components/input/ti-score.md)；数字 / 格式化见最小示例。
- **最小示例**：[TiInputNum 例子](30.components/input/ti-input-num.md)（`precision` 基数、`partTo` 分段）。
- **机制**：[use-input-range-api](40.features/range/use-input-range-api.md)、[range 概述](40.features/range/range-overview.md)、[Num](20.core-utils/80-num.md)。
- **备选/不要走弯路**：`precision` 不是小数位数；别用文本 + 正则拼金额；颜色 / 图标 / 经纬度见 [TiInputColor](30.components/input/ti-input-color.md) / [TiInputIcon](30.components/input/ti-input-icon.md)（占位）、[TiInputLngLat](30.components/input/ti-input-lnglat.md)。
### 3.3 日期、时间与日期范围｜别名：日期、时间、日期范围、日历
- **首选**：日期 + 时刻 [TiInputDatetime](30.components/input/ti-input-datetime.md)、时刻 [TiInputTime](30.components/input/ti-input-time.md)、区间 [TiInputDateRange](30.components/input/ti-input-date-range.md)、月历 [TiCalendar](30.components/shelf/ti-calendar.md)；选一天见最小示例。
- **最小示例**：[TiInputDate 例子](30.components/input/ti-input-date.md)。
- **机制**：[use-input-range-api](40.features/range/use-input-range-api.md)、[DateTime](20.core-utils/110-datetime.md)（占位符非 moment / dayjs）。
- **备选/不要走弯路**：区间不是两个日期框；解析按 `timezone` / `valueTimezone`；清空发 `null`；[TiWeeks](30.components/shelf/ti-weeks.md) / [TiTimeSlots](30.components/shelf/ti-time-slots.md) 为 scaffold 占位。
### 3.4 单选、多选、开关与穿梭（选项组）｜别名：单选、多选、开关、穿梭框
- **首选**：竖排多选 [TiCheckList](30.components/input/ti-check-list.md)；横排 [TiSwitcher](30.components/input/ti-switcher.md)；布尔 [TiToggle](30.components/input/ti-toggle.md) / [TiCheck](30.components/input/ti-check.md)；多选下拉 [TiMultiDroplist](30.components/input/ti-multi-droplist.md)；左右对照 [TiTransfer](30.components/input/ti-transfer.md)；紧凑切换 [TiDropTag](30.components/action/ti-drop-tag.md)；竖排单选见最小示例。
- **最小示例**：[TiRadioList 例子](30.components/input/ti-radio-list.md)。
- **机制**：[use-boolean-input](40.features/value/use-boolean-input.md)。
- **备选/不要走弯路**：`TiCheck` / `TiToggle` 的 `values` = `[假值, 真值]`；`TiMultiDroplist` 收起 / 清除时才 `change`；`TiTransfer` 立即 `change`；[TiInputPicker](30.components/input/ti-input-picker.md) 为薄包装 / scaffold。
### 3.5 表单校验、必填与错误提示｜别名：表单校验、必填、校验规则
- **首选**：字段写 `required`、`validation`（`#字典名`、`@全局规则`、`{test,not,message}`、函数）、`minLen` / `maxLen`；入口 [use-field-validate](40.features/validate/use-field-validate.md)、[use-data-validate](40.features/validate/use-data-validate.md)。
- **最小示例**：[TiGridFields 例子](30.components/shelf/ti-grid-fields.md)（`required: true`）。
- **机制**：[validate 概述](40.features/validate/validate-overview.md)、[use-validate-results](40.features/validate/use-validate-results.md)、[use-form-field-change](40.features/field/use-form-field-change.md)。
- **备选/不要走弯路**：`required` 只判空；`blockInvalid` 决定校验失败是否阻断 `change`（仍发 `change-validate`）；`useDataValidate` 默认不校验隐藏 / 禁用。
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
- **备选/不要走弯路**：`useTreeData` 也支持 `childrenKey` 树；自动加虚拟根；`TiTreeTable` 列编辑 / 拖拽以 `TiTable` 为准（`ing`）；卡片墙 / 瀑布用 [TiWall](30.components/view/ti-wall.md) / [TiFalls](30.components/view/ti-falls.md)（占位），地图 [TiLbsMap](30.components/view/ti-lbs-map.md)。
### 4.6 加载、空态、进度与流程反馈｜别名：加载中、空态、进度条、流程
- **首选**：[TiRoadblock](30.components/view/ti-roadblock.md) 占位牌、[TiProgressBar](30.components/tile/ti-progress-bar.md) 进度条、[TiProcess](30.components/view/ti-process.md) 流程 + 日志；加载见最小示例。
- **最小示例**：[TiLoading 例子](30.components/view/ti-loading.md)。
- **机制**：[use-icon-text](40.features/shared/use-icon-text.md)。
- **备选/不要走弯路**：`TiLoading` 无独立 Props，透传 `TiRoadblock`（`mode: "cover"` 等）；`TiProgressBar.value` 按 `range`（默认 `[0,1]`）；列表 / 表格空态默认 `TiRoadblock`，用 `emptyRoadblock` 覆盖。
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
## 6. 工程与开发
### 6.1 接入项目并跑通第一个组件｜别名：安装、快速开始、main.ts、引导
- **首选**：按 [快速上手](00.start-here/01-getting-started.md) 三步：安装 → `main.ts` 五步引导（`installTiCoreI18n` → `init_ti_std_*` → `createApp` → `installTiComponents` → `updateInstalledComponentsLangs`）→ 引入 `_all.scss` + `app.scss`；入口 [入门](00.start-here/README.md)。
- **最小示例**：[快速上手 · 最小 main.ts 与 TiLabel](00.start-here/01-getting-started.md)。
- **机制**：[组件模型](10.concepts/01-component-model.md)、[国际化 i18n](10.concepts/04-i18n.md)、[样式体系](10.concepts/05-style-system.md)。
- **备选/不要走弯路**：`tiPutComponents` 在 `installTiComponents` 之前；`updateInstalledComponentsLangs` 在其后。
### 6.2 新增一个组件｜别名：新增组件、写组件、TiComInfo
- **首选**：[新增一个组件](101.dev/02-add-component.md)（建目录 → 类型 → `TiComInfo` → 视图 → 注册）；布局 / 风格 / `init-vue` / 自检见 [write-tijs-com](../skill/write-tijs-com.skill.md)。
- **最小示例**：[新增一个组件](101.dev/02-add-component.md)（第 2~6 步代码）。
- **机制**：[源码布局](101.dev/01-source-layout.md)。
- **备选/不要走弯路**：先定 race 与类型字符串、别改 `TiComRace`；范本 `action/button`、`input/text`、`view/table`；文档同步 `INDEX` / `SOURCEMAP` / 分区 README / `TASK-INDEX`。
### 6.3 跑测试、构建与发布｜别名：测试、vitest、构建、发布
- **首选**：测试 [Vitest 测试约定](101.dev/03-testing.md)；构建发布 [构建与发布](101.dev/04-build-and-release.md)（`yarn build` = `vue-tsc && vite build && tsc --emitDeclarationOnly`）。
- **最小示例**：[Vitest · 现有用例写法与怎么跑](101.dev/03-testing.md)。
- **机制**：[write-tijs-com · 版本号维护 / 自检](../skill/write-tijs-com.skill.md)。
- **备选/不要走弯路**：组件层无单测，别新建 `src/test/lib/`；测试放 `src/test/core/`；`exports` 的 `./style.scss` 拼写 / `main` 文件名不一致（发版前实测）。
### 6.4 写文档 / 新增篇目与同步索引｜别名：写文档、front-matter、INDEX
- **首选**：[文档与弃用规则](101.dev/05-doc-and-deprecation.md)；全量清单 [INDEX.md](INDEX.md)、源码映射 [SOURCEMAP.md](SOURCEMAP.md)。
- **最小示例**：[文档与弃用规则 · 同步清单](101.dev/05-doc-and-deprecation.md)。
- **机制**：[write-tijs-doc](../skill/write-tijs-doc.skill.md)（第 0 / 3 / 4 / 8 节）。
- **备选/不要走弯路**：源码为准、冲突改文档；同步 `INDEX` / `SOURCEMAP` / 分区 README / `TASK-INDEX`；keywords 照抄 front-matter；`doc/note/`、`_old/` 不发布；弃用组件不写教程。
## 延伸阅读
- **源码入口**：本页不对应单个源码文件；反查用 [SOURCEMAP.md](SOURCEMAP.md)。
- **相关入口**：[参考手册首页](README.md)；维护见 [write-tijs-doc](../skill/write-tijs-doc.skill.md)。
