import type { Vars } from "../../../../_type/core-types";
import type { InputPickerQuery, InputPickerQueryResult } from "../ti-input-picker-types";

export const FRUIT_OPTIONS: Vars[] = [
  { value: "apple", text: "Apple", icon: "zmdi-label", tip: "Crisp fruit" },
  { value: "banana", text: "Banana", icon: "zmdi-label", tip: "Yellow fruit" },
  { value: "cherry", text: "Cherry", icon: "zmdi-label", tip: "Red berry" },
  { value: "grape", text: "Grape", icon: "zmdi-label", tip: "Vine fruit" },
  { value: "mango", text: "Mango", icon: "zmdi-label", tip: "Tropical fruit" },
  { value: "orange", text: "Orange", icon: "zmdi-label", tip: "Citrus fruit" },
  { value: "peach", text: "Peach", icon: "zmdi-label", tip: "Soft fruit" },
  { value: "pear", text: "Pear", icon: "zmdi-label", tip: "Sweet fruit" },
];

/**
 * 为单个示例闭包生成 137 条模拟服务端数据与带延迟的分页查询函数。
 */
export function createMockServer(total = 137, delayMs = 180) {
  const allRows: Vars[] = Array.from({ length: total }, (_, i) => {
    const no = String(i + 1).padStart(3, "0");
    return {
      value: `rec-${no}`,
      text: `Record ${no}`,
      code: `NO-${no}`,
      category: `Group ${(i % 5) + 1}`,
    };
  });

  return {
    allRows,
    query(q: InputPickerQuery): Promise<InputPickerQueryResult> {
      return new Promise((resolve) => {
        setTimeout(() => {
          const kw = (q.keyword ?? "").trim().toLowerCase();
          const filtered = kw
            ? allRows.filter(
                (it) =>
                  String(it.text).toLowerCase().includes(kw) ||
                  String(it.code).toLowerCase().includes(kw) ||
                  String(it.value).toLowerCase().includes(kw)
              )
            : allRows;
          const start = (q.pageNumber - 1) * q.pageSize;
          const data = filtered.slice(start, start + q.pageSize);
          resolve({
            data,
            totalCount: filtered.length,
            pageCount: Math.ceil(filtered.length / q.pageSize),
            count: data.length,
          });
        }, delayMs);
      });
    },
  };
}
