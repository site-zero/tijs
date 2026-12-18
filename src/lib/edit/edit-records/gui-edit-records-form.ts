import {
  ColumnRefer,
  FormField,
  FormProps,
  TableInputColumn,
  useObjColumns,
  Vars,
} from "@site0/tijs";
import _ from "lodash";
import { EditRecordsProps } from "./edit-records-types";
import { getEditRecordsDefaultColumns } from "./gui-edit-records-table";

/**
 * 把表格列转成表单字段。
 *
 * 表格列用 `activatedComType` / `activatedComConf` 描述内联编辑时的控件；表单字段
 * 始终处于可编辑态，所以把它提升为 `comType` / `comConf`。
 */
function build_form_field(col: TableInputColumn): FormField {
  let use_activated = !!col.activatedComType;
  let com_type = use_activated ? col.activatedComType : col.comType;
  let com_conf = use_activated ? col.activatedComConf : col.comConf;
  // 表格内联输入默认是无边框小字号；表单里去掉这些表格外观，恢复通用输入框样式
  if (_.isPlainObject(com_conf)) {
    com_conf = _.omit(com_conf, [
      "boxFontSize",
      "boxPadding",
      "boxRadius",
      "hideBorder",
    ]);
  }
  let field: FormField = {
    name: col.name,
    title: col.title ?? (_.isString(col.name) ? col.name : undefined),
    tip: col.tip,
    type: col.type ?? "String",
    comType: com_type || "TiInput",
    comConf: com_conf,
  };
  if (!_.isUndefined(col.readonly)) field.readonly = col.readonly;
  if (!_.isUndefined(col.disabled)) field.disabled = col.disabled;
  if (!_.isUndefined(col.dynamic)) field.dynamic = col.dynamic;
  if (!_.isUndefined(col.explainOptions)) {
    field.explainOptions = col.explainOptions;
  }
  if (!_.isUndefined(col.autoValue)) field.autoValue = col.autoValue;
  if (!_.isUndefined(col.vars)) field.vars = col.vars;
  if (!_.isUndefined(col.changeEventName)) {
    field.changeEventName = col.changeEventName;
  }
  return field;
}

/**
 * 从生效的表格列推断行编辑表单字段；candidate 列也进入表单。
 */
export function buildEditRecordsFormFields(
  columns: ColumnRefer[]
): FormField[] {
  let _ocs = useObjColumns();
  let fields: FormField[] = [];
  for (let ref of columns) {
    let col = _ocs.getColumnBy(ref, true);
    fields.push(build_form_field(col));
  }
  return fields;
}

/**
 * 行编辑表单配置。
 *
 * `form.fields` 给定时直接采用；否则从 `table.columns`（没有则用默认三列）推断。
 * `data` 由打开表单时的行数据提供，这里始终覆盖传入值。
 */
export function useTiEditRecordsFormConfig(
  props: EditRecordsProps,
  data?: Vars
): FormProps {
  let columns = props.table?.columns ?? getEditRecordsDefaultColumns();
  let fields = props.form?.fields ?? buildEditRecordsFormFields(columns);
  return _.assign(
    {
      layoutHint: 1,
      maxFieldNameWidth: 100,
      bodyPartGap: "s",
    } as FormProps,
    props.form,
    { fields, data }
  );
}
