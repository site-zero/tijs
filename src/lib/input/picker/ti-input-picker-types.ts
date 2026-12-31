import type { AppModalProps, Vars } from "../../../_type/core-types";
import type { InputBoxProps } from "../box3/ti-input-box3-types";
import type { ListProps } from "../../view/list/ti-list-types";
import type { TableProps } from "../../view/table/ti-table-types";
import type { PagerProps } from "../../action/pager/ti-pager-types";

/**
 * 远程分页查询入参。
 */
export type InputPickerQuery = {
  /** 搜索关键词（未搜索时为 `""`）。 */
  keyword: string;
  /** 页码，从 1 开始。 */
  pageNumber: number;
  /** 每页条数。 */
  pageSize: number;
  /** 额外的查询上下文，来自 `queryVars`。 */
  vars?: Vars;
};

/**
 * 远程分页查询返回结果。
 */
export type InputPickerQueryResult = {
  /** 当前页原始行数据。 */
  data: Vars[];
  /** 符合条件的总记录数。 */
  totalCount: number;
  /** 总页数，缺省按 `Math.ceil(totalCount / pageSize)` 计算。 */
  pageCount?: number;
  /** 当前页条数，缺省取 `data.length`。 */
  count?: number;
};

/**
 * `TiInputPicker` 事件。
 */
export type InputPickerEmitter = {
  /**
   * 确认选择、点击「清除选择」或手输提交时发出编码后的值：
   * `valueType='str'` 为字符串（多选用半角逗号连接），`valueType='array'` 为数组。
   * 仅当编码值与当前 `props.value` 不 deep-equal 时发出，先于 `select`。
   */
  (event: "change", payload: string | any[]): void;

  /**
   * 对话框确认（含单选双击确认）且有选中行时发出原始行数据：
   * 单选为原始行对象，多选为原始行数组。清空与手输不发出本事件。
   */
  (event: "select", payload: Vars | Vars[] | null): void;
};

/**
 * 挑选输入框参数。
 *
 * 继承 `InputBoxProps`（将 box3 的 `valueType` 替换为本组件的 `"str" | "array"`），
 * `value` 为编码后的字符串或数组；输入框默认允许手打，点击默认后缀图标打开模态挑选对话框。
 */
export type InputPickerProps = Omit<InputBoxProps, "valueType" | "options"> & {
  /**
   * 是否多选；传给内部 `TiList` / `TiTable`，并决定确认时 `select` 载荷是数组还是单个对象。
   * @default false
   */
  multi?: boolean;

  /**
   * 输出值编码格式：
   * - `'str'`：单选为 `String(value)`（空选为 `''`），多选用半角逗号 `,` 无空格拼合；
   * - `'array'`：始终为选中值数组副本（空选为 `[]`）。
   * 注意 `'str'` 以逗号分隔，选项值本身含英文逗号时请使用 `'array'`。
   * @default "str"
   */
  valueType?: "str" | "array";

  /**
   * 是否显示对话框左下角的「清除选择」按钮（`readonly` 时不显示）。
   * @default true
   */
  clearable?: boolean;

  /**
   * 中部视图模式。未显式指定时，若 `table.columns` 非空则为 `'table'`，否则为 `'list'`。
   */
  viewMode?: "list" | "table";

  /**
   * 本地候选选项数组；提供数组 `options` 且不传 `query` 时在对话框内做本地关键词过滤，且不渲染翻页器。
   * 注意：对话框本地候选不支持字符串字典名 / `DictName`（本类型已收窄为数组）；
   * 若通过运行时或 `input.options` 传入字符串字典名，对话框候选为空、输入框回显回退为原始值字符串。
   * 字符串字典场景请改传 `query` 异步查询回调。
   * @default undefined
   */
  options?: Vars[];

  /**
   * 远程分页查询回调；传入后启用远程模式并渲染 `TiPager`。
   * @default undefined
   */
  query?: (query: InputPickerQuery) => Promise<InputPickerQueryResult>;

  /**
   * 远程模式初始每页条数（非有限数或向下取整后小于 1 时回退为 20，小数向下取整）。
   * @default 20
   */
  pageSize?: number;

  /**
   * 远程查询的额外上下文参数，作为 `query({ ..., vars: queryVars })` 的 `vars` 传入。
   * @default undefined
   */
  queryVars?: Vars;

  /**
   * 内部 `TiInput` 定制配置。
   * 合并顺序：内置默认（`suffixIcon: 'zmdi-more'`、`suffixIconFor: 'click'`）<
   * 顶层 `InputBoxProps` 继承属性 < `input` < 组件受控 `value`/`readonly`；
   * `input.value` 不覆盖当前值，`input.suffixIconFor` 为函数时不覆盖也不自动弹窗。
   * `input.options` 若要作为对话框本地候选，同样仅支持数组形态（字符串字典名请改用 `query`）。
   */
  input?: InputBoxProps;

  /**
   * 内部 `TiList` 定制配置。合并顺序：内置默认 < `list` < 组件受控 `data`/`multi`/`getId`/`currentId`/`checkedIds`。
   */
  list?: Partial<ListProps>;

  /**
   * 内部 `TiTable` 定制配置。`table.columns` 非空且未指定 `viewMode` 时自动使用表格模式。
   * 合并顺序：内置默认 < `table` < 组件受控 `data`/`multi`/`columns`/`getId`/`currentId`/`checkedIds`。
   */
  table?: Partial<TableProps>;

  /**
   * 底部 `TiPager` 定制配置（仅 `query` 模式渲染）。动态分页字段
   * `pageNumber`/`pageSize`/`pageCount`/`totalCount`/`count` 由组件内部状态覆盖。
   */
  pager?: Partial<PagerProps>;

  /**
   * 对话框外观与行为配置。内部草稿状态、主体渲染与确认/取消/Esc 关闭逻辑由组件控制；
   * `clickMaskToClose` 默认 `false`。
   * @default undefined
   */
  dialog?: AppModalProps;
};

/** `InputPickerProps` 的 `Ti` 前缀别名。 */
export type TiInputPickerProps = InputPickerProps;
