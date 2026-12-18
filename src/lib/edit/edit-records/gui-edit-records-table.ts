import { colInput, ColumnRefer, TableProps } from "@site0/tijs";
import { EditRecordsProps } from "./edit-records-types";
import { EditRecordsApi } from "./use-edit-records-api";

/**
 * 默认三列。行编辑表单没有指定 `form.fields` 时，也从这里推断字段。
 */
export function getEditRecordsDefaultColumns(): ColumnRefer[] {
  return [
    colInput("value", "Value"),
    colInput("text", "Text"),
    colInput("tip", "Tip"),
  ];
}

export function useTiEditRecordsTableConfig(
  props: EditRecordsProps,
  api: EditRecordsApi
): TableProps {
  return {
    className: "as-zebra",
    columns: getEditRecordsDefaultColumns(),
    mainFontSize: "s",
    mainScrollMode: "stretch",
    ...props.table,
    getId: api.getItemId,
    data: api.ListData.value,
    currentId: api.CurrentId.value,
    checkedIds: api.CheckedIds.value,
    keepColumns: "local: GUI-EditRecords-Table-Columns",
  };
}
