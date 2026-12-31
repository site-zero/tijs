import type { IconInput, Vars } from "../../../../_type/core-types";
import type { TableProps } from "../../../view/table/ti-table-types";
import { getPickerValueKey } from "./picker-value";

/**
 * 对话框内部使用的已归一化选项项，同时保留原始行引用供 `select` 载荷使用。
 */
export type PickerOptionEntry = {
  /** 类型敏感查找键。 */
  key: string;
  /** 传给列表/表格的行 ID（字符串或数字）。 */
  rowKey: string | number;
  /** 经 `getValue` 解析出的选项值。 */
  value: any;
  /** 经 `getText` 解析出的显示文本。 */
  text: string;
  icon?: IconInput;
  tip?: string;
  /** 原始行数据引用。 */
  raw: Vars;
};

export function toPickerRowKey(value: any): string | number {
  if (typeof value === "string" || typeof value === "number") {
    return value;
  }
  return getPickerValueKey(value);
}

/**
 * 本地关键词过滤：大小写不敏感，匹配显示文本或字符串值；trim 后为空显示全部。
 */
export function filterPickerEntries(
  entries: PickerOptionEntry[],
  keyword: string
): PickerOptionEntry[] {
  const kw = (keyword ?? "").trim().toLowerCase();
  if (!kw) {
    return entries.slice();
  }
  return entries.filter((it) => {
    const text = String(it.text ?? "").toLowerCase();
    const value = String(it.value ?? "").toLowerCase();
    return text.includes(kw) || value.includes(kw);
  });
}

/**
 * 表格模式未提供 `columns` 时的兜底列定义。
 */
export function buildDefaultPickerColumns(rows: Vars[]): TableProps["columns"] {
  const first = rows.find((r) => r && typeof r === "object");
  if (first) {
    const keys = Object.keys(first)
      .filter((k) => {
        const v = first[k];
        return (
          k !== "__val_hint" &&
          (typeof v === "string" ||
            typeof v === "number" ||
            typeof v === "boolean")
        );
      })
      .slice(0, 4);
    if (keys.length > 0) {
      return keys.map((k) => ({ name: k, title: k }));
    }
  }
  return [{ name: "text", title: "Name" }];
}
