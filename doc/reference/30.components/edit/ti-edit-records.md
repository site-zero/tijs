---
title: TiEditRecords 记录对象编辑
keywords: [记录编辑, EditRecords, TiEditRecords, 表格编辑, 行编辑, 行编辑表单, JSON查看, 字段推断, form.fields, 增删行, 批量记录, EDIT]
status: done
---

# TiEditRecords 记录对象编辑

## 介绍

`TiEditRecords` 是编辑类（`EDIT`）控件，用来编辑一组「记录」：它把一个对象数组渲染成一张
可编辑的表格，默认三列 `value` / `text` / `tip`，每格直接内联编辑；表头带一条动作栏，
支持新增记录、保存改动、上下移动选中行、丢弃改动、删除选中行，并可用 `JSON` 按钮查看
当前数据的只读 JSON 面板。行头的 `open`（双击行头，或点击当前行行号旁 ↗ 图标）会弹出
这一行的 `TiForm` 编辑表单，确定后写回工作副本。它是做「键值对字典维护、小列表增删改」
的现成组合件。

它适合记录数量不大、列结构简单、需要一行行增删移动的场景；列复杂、需要分页与远程数据时，
直接用 `TiTable` + 自己的操作栏更合适。

使用时需要注意：

- 默认没有新增按钮——必须声明 `newItem`，新增入口才会出现。
- 改动不会立即抛出：默认 500 毫秒反弹跳，或点击动作栏的「保存」立即抛出 `change`。
- 保存时只抛与原始 `value` 不相等的整份数组。
- 表头 `JSON` 看到的是**当前工作副本**（包含尚未保存的修改），只读展示。
- 行编辑表单打开的是行数据的副本：**点「确定」才写回**并触发 `change`，取消或点遮罩关闭
  不改动记录。
- 表单字段优先用 `form.fields`；未指定时从生效的表格列推导（`candidate` 列也包含在内）。
- `table` 里想覆盖 `className` / `mainScrollMode` 时必须放进 `table` 对象（见 `simple` 例修正），
  写到组件顶层的 `className` / `mainScrollMode` 不会进入表格配置。

源码目录：`src/lib/edit/edit-records/`。

## 例子

### JSON 配置

```json
{
  "value": [
    {
      "value": "name",
      "text": "姓名",
      "tip": "用户姓名"
    }
  ],
  "newItem": {
    "value": "->item-${N}",
    "text": "->New Item ${N}"
  }
}
```

上面 JSON 是动态渲染 / schema 场景使用的 `comConf`（纯 Props 对象）。

### Vue 标签调用

```xml
<TiEditRecords
  :value="[
  {
    value: 'name',
    text: '姓名',
    tip: '用户姓名',
  },
]"
  :new-item="{
  value: '->item-${N}',
  text: '->New Item ${N}',
}"
  @change="onChange"
/>
```

两组写法中的 Props 名称与取值一一对应；Vue 标签上的 `@` 事件监听是外层宿主绑定，不属于 `comConf` Props（事件回写规则见[事件绑定](../../10.concepts/03-event-binding.md)）。

## 控件参数

### 数据

- **`value`（`Vars[]`，无默认值）**：要编辑的记录数组；组件内部克隆一份作为工作副本，
  改动先落在副本上。
- **`getId`（`string | (it: Vars, index: number) => TableRowID`，默认 `"id|value"`）**：
  如何取每条记录的唯一标识；来自 `SelectableProps`，缺省按 `id` 字段、没有则退到 `value`。
- **`table`（`Partial<TableProps>`，无默认值）**：底层 `TiTable` 的补充配置，会覆盖默认的
  表格属性。默认列固定为 `value` / `text` / `tip` 三列内联输入；默认
  `className: "as-zebra"`、`mainFontSize: "s"`、`mainScrollMode: "stretch"`，合并顺序为
  `{ 默认值..., ...props.table, getId, data, currentId, checkedIds, keepColumns }`
  （`gui-edit-records-table.ts:22-36`）——末尾硬编码覆盖项包括
  **`keepColumns: "local: GUI-EditRecords-Table-Columns"` 固定不可被 `table.keepColumns` 覆盖**，
  以及 `getId` / `data` / `currentId` / `checkedIds` 由组件内部状态接管。行编辑表单未指定 `form.fields` 时，
  也按这里的 `table.columns` 推导字段；`candidate` 列同样进入表单。
- **`newIdSetup`（`{ n?: number; prefix?: string }`，无默认值）**：生成新项目 ID 时的雪花
  串配置，`n` 为位数（默认 4）、`prefix` 为前缀。
- **`newItem`（`Vars | (api) => Vars | undefined | Promise<...>`，无默认值）**：如何创建新
  记录。传模板对象时按上下文 `{ id, N }`（`N` 为当前记录总数）做模板渲染；传函数则自定义
  返回新记录对象（可异步）。不声明此属性时不允许新增。

### 行为

- **`emitDelay`（`number`，默认 `500`）**：内容改动后多久抛出一次 `change`（毫秒）；传 `0`
  则不做防抖，每次改动立即走一次判断。
- **`keepName`（`string`，无默认值）**：本地持久化键名前缀；当前版本内部虽计算相关状态，
  但表格列持久化实际由上方固定的 `keepColumns`（`local: GUI-EditRecords-Table-Columns`）承担，
  顶层 `keepName` 未接入表格配置，传入不会改变存储键。
- **`form`（`Omit<FormProps, "data">`，无默认值）**：行编辑表单的配置（`TiForm`），
  `data` 由当前行提供。`form.fields` 给定时直接使用；没给时从生效的 `table.columns`
  （没有则默认 `value` / `text` / `tip`）逐列推断：取列 `name`、`title`、`tip`、`type`，
  并把 `activatedComType` / `activatedComConf`（表格内联编辑控件）提升为表单的
  `comType` / `comConf`；没有 `activatedComType` 时用 `comType`，两者都没有则退回
  `TiInput`。表格列里的
  `boxFontSize` / `boxPadding` / `boxRadius` / `hideBorder` 是内联样式，推断时不会带进表单。

### 外观

- **`actionBar`（`ActionBarProps`，无默认值）**：表头动作栏的补充配置，会覆盖 / 合并内置
  动作项（`NEW` / `SAVE` / `MOVE_UP` / `MOVE_DOWN` / `DROP_CHANGE` / `DELETE` / `JSON`）。

### 回调

本组件无此组参数（新建记录的定制逻辑通过 `newItem` 函数注入）。

### 嵌套

本组件内部渲染 `TiTable`，动作栏放在表格的 `#head` 区；行编辑表单用 `openAppModal`
弹出 `TiForm`，`JSON` 面板用 `openAppModal` 弹出只读 `TiCodeEditor`（宿主页面需加载全局
`ace`；未加载时回退为 `TiHtmlSnippet` 的等宽文本视图）。不对外暴露用户可填充的插槽，
列与操作项由 `table`、`actionBar`、`newItem`、`form` 等数据属性决定。

### 事件

- **`change`**：载荷为编辑后的记录数组（`Vars[]`）；改动与原始 `value` 不一致时，按
  `emitDelay` 防抖抛出，或点击动作栏「保存」立即抛出。内联编辑、行编辑表单点「确定」、
  增删 / 移动行都落到同一份工作副本，再经由这个事件回传。

> 本组件同时继承 `CommonProps`，字段含义见
> [共享 Props](../../10.concepts/02-common-props.md)，本篇不再罗列。

## 更多例子

以下 JSON 配置与注册表 `exampleProps` 一一对应（源例未改的 `comConf` 原样保留）；下方 Vue 标签已把 JSON 字段内联展开为字面量 Props，与 JSON 逐项相等（`@` 事件监听为外层宿主绑定除外）。

### 简单记录编辑（`simple`）

**JSON 配置**

```json
{
  "table": {
    "className": "fit-parent",
    "mainScrollMode": "cover"
  },
  "newItem": {
    "value": "->item-${N}",
    "text": "->New Item ${N}"
  }
}
```

**Vue 标签**

```xml
<TiEditRecords
  class-name="fit-parent"
  main-scroll-mode="cover"
  :new-item="{ value: '->item-${N}', text: '->New Item ${N}' }"
  @change="onRecordsChange"
/>
```

### 行编辑表单（`form`）

表格的 `age` 列是 `candidate`（默认不显示在表格里），但仍是可推导的表单字段；这里再用
`form.fields` 覆盖成包含 Name / Age / Role 三个字段的自定义表单。

**JSON 配置**

```json
{
  "table": {
    "className": "fit-parent",
    "mainScrollMode": "cover",
    "columns": [
      { "name": "value", "title": "Key", "activatedComType": "TiInput" },
      { "name": "text", "title": "Name", "activatedComType": "TiInput" },
      { "name": "tip", "title": "Role", "activatedComType": "TiInput" },
      {
        "name": "age",
        "title": "Age",
        "type": "Integer",
        "activatedComType": "TiInput",
        "candidate": true
      }
    ]
  },
  "value": [
    { "value": "alice", "text": "Alice", "tip": "Admin", "age": 28 },
    { "value": "bob", "text": "Bob", "tip": "Guest", "age": 35 }
  ],
  "form": {
    "fields": [
      { "name": "text", "title": "Name", "comType": "TiInput" },
      { "name": "age", "title": "Age", "type": "Integer", "comType": "TiInput" },
      {
        "name": "tip",
        "title": "Role",
        "comType": "TiDroplist",
        "comConf": {
          "options": [
            { "value": "Admin", "text": "Admin" },
            { "value": "Guest", "text": "Guest" }
          ]
        }
      }
    ]
  }
}
```

**Vue 标签**

```xml
<TiEditRecords
  :value="members"
  :table="{ columns: memberColumns }"
  :form="{ fields: memberFields }"
  @change="onMembersChange"
/>
```

## 总结

`TiEditRecords` 适合小体量记录的增删改：默认三列内联编辑 + 内置动作栏，开箱即用。需要
多列复杂编辑、分页或远程加载时，直接用 `TiTable` 自己组合；需要编辑单个对象（数组里的
一条）时，用 `TiEditPairs` 或 `TiForm`。行编辑表单由 `form` 配置（`form.fields` 或从
表格列推断）；`JSON` 按钮用于查看当前工作副本。注意 `keepName` 目前未接入表格配置（列持久化键固定为 `keepColumns`）。

## 延伸阅读

- **源码入口**
  - `src/lib/edit/edit-records/ti-edit-records-index.ts` —— 注册表信息与示例配置。
  - `src/lib/edit/edit-records/edit-records-types.ts` —— `EditRecordsProps`、
    `EditRecordsEmitter`、`EditRecordNewItem`。
  - `src/lib/edit/edit-records/TiEditRecords.vue` —— 视图，组合 `TiTable` 与动作栏。
  - `src/lib/edit/edit-records/use-edit-records-api.ts` —— 工作副本、选中态与防抖回写。
  - `src/lib/edit/edit-records/gui-edit-records-table.ts` —— 默认列与表格配置。
  - `src/lib/edit/edit-records/gui-edit-records-form.ts` —— 行编辑表单配置与列到字段的推断。
  - `src/lib/edit/edit-records/use-edit-records-actions.ts` —— 内置动作项定义（含 `JSON`）。
  - `src/lib/edit/edit-records/support/add-new-item.ts` —— 新记录模板渲染与 ID 生成。
  - `src/lib/edit/edit-records/support/show-records-json.ts` —— 只读 JSON 面板。
- **相关文档**
  - 展示型表格：[TiTable 表格](../view/ti-table.md)。
  - 行编辑表单：[TiForm 表单](../shelf/ti-form.md)。
  - 单对象编辑：[ti-edit-pairs](ti-edit-pairs.md)。
  - 事件回写规则：[事件绑定](../../10.concepts/03-event-binding.md)。
