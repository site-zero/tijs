export const PICKER_VALUE_SEPARATOR = ",";
export const DEFAULT_PICKER_PAGE_SIZE = 20;
export const PICKER_SEARCH_DEBOUNCE = 300;

/**
 * 内部查找键：带上类型前缀，避免数字 `1` 与字符串 `'1'` 混同。
 */
export function getPickerValueKey(value: unknown): string {
  return `${typeof value}:${String(value)}`;
}

/**
 * 把外部 `value` 解码为选中 option value 数组。
 */
export function decodePickerValue(
  value: unknown,
  valueType: "str" | "array" = "str",
  multi = false
): any[] {
  if (valueType === "array") {
    if (Array.isArray(value)) {
      return value.slice();
    }
    if (value === null || value === undefined || value === "") {
      return [];
    }
    return [value];
  }

  if (value === null || value === undefined || value === "") {
    return [];
  }
  if (multi && typeof value === "string") {
    return value
      .split(PICKER_VALUE_SEPARATOR)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
  }
  return [value];
}

/**
 * 把选中 option value 数组编码为对外 `value` / `change` 载荷。
 * `'str'` 模式多选按数组现有顺序以半角逗号无空格拼合。
 */
export function encodePickerValue(
  selectedValues: any[],
  valueType: "str" | "array" = "str",
  multi = false
): string | any[] {
  const values = (selectedValues ?? []).filter(
    (v) => v !== null && v !== undefined
  );
  if (valueType === "array") {
    return values.slice();
  }
  if (values.length === 0) {
    return "";
  }
  if (multi) {
    return values.map((v) => String(v)).join(PICKER_VALUE_SEPARATOR);
  }
  return String(values[0]);
}

/**
 * 手输文本提交编码：
 * 空串输出空值；与某候选显示文本精确相等时取该项 option value；
 * 其余 `str` 多选按逗号切分规范化，`array` 模式非空文本包成单元素数组。
 */
export function encodeManualPickerInput(
  inputText: string,
  optionTexts: Array<{ text: string; value: any }>,
  valueType: "str" | "array" = "str",
  multi = false
): string | any[] {
  if (inputText === "") {
    return encodePickerValue([], valueType, multi);
  }
  const matched = optionTexts.find((it) => it.text === inputText);
  if (matched) {
    return encodePickerValue([matched.value], valueType, multi);
  }
  if (valueType === "str" && multi) {
    return encodePickerValue(
      decodePickerValue(inputText, "str", true),
      "str",
      true
    );
  }
  return encodePickerValue([inputText], valueType, multi);
}

/**
 * 页大小规整：非正数、非有限数或非数字回退 20。
 */
export function normalizePickerPageSize(size?: number): number {
  if (typeof size !== "number" || !Number.isFinite(size)) {
    return DEFAULT_PICKER_PAGE_SIZE;
  }
  const floored = Math.floor(size);
  if (floored < 1) {
    return DEFAULT_PICKER_PAGE_SIZE;
  }
  return floored;
}
