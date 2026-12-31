import type { CommonProps, IconInput } from "../../../_type/core-types";
import type { useInputColorApi } from "./use-input-color-api";

/**
 * 颜色输出形态；`auto` 表示按输入值形态推断，推断不到时回退为 `hex6`。
 */
export type InputColorValueType =
  | "auto"
  | "rgb"
  | "rgba"
  | "rgb-tuple"
  | "rgba-tuple"
  | "alpha"
  | "gray"
  | "hex3"
  | "hex6";

/**
 * 非 `auto` 的具体颜色输出类型。
 */
export type InputColorResolvedType = Exclude<InputColorValueType, "auto">;

/**
 * 颜色值载荷：字符串、灰度/透明度数字，或 RGB / RGBA 元组。
 */
export type InputColorValue =
  | string
  | number
  | [number, number, number]
  | [number, number, number, number];

export type InputColorEmitter = {
  /**
   * 颜色提交事件；清空颜色时统一发送 `null`。
   */
  (event: "change", payload: InputColorValue | null): void;
};

export type InputColorProps = CommonProps & {
  /**
   * 当前颜色值。`valueType="auto"` 时支持 `#RGB`、`#RRGGBB`、`rgb(...)`、`rgba(...)`、
   * `[r,g,b]`、`[r,g,b,a]` 与数字：数字 `0 < n < 1` 视为透明度（`alpha`），整数 `0` 与 `1`
   * 视为灰度（`gray`），因此精确表达 alpha 0 或 1 需显式指定 `valueType="alpha"`。
   */
  value?: InputColorValue | null;

  /**
   * 指定输出格式；`auto` 保持输入什么形态输出什么形态（空值回退 `hex6`）。
   * @default "auto"
   */
  valueType?: InputColorValueType;

  /**
   * 是否允许在输入框中直接键入颜色字符串。
   * @default true
   */
  canInput?: boolean;

  /**
   * 是否只读；只读时不可打开面板、不可手输、不可改色。
   * @default false
   */
  readonly?: boolean;

  /**
   * 面板中是否启用「清除颜色」按钮。
   * @default true
   */
  clearable?: boolean;

  /**
   * 空值时的占位提示文本。
   */
  placeholder?: string;

  /**
   * 后缀图标，点击切换色板浮层。
   * @default "fas-palette"
   */
  suffixIcon?: IconInput | null;

  /**
   * 输入框宽度，如 `"240px"` 或 `"100%"`。
   */
  width?: string;
};

export type TiInputColorProps = InputColorProps;

export type InputColorApi = ReturnType<typeof useInputColorApi>;
