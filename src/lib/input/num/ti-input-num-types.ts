import {
  BoxAspectProps,
  InputBoxProps,
  PlaceholderProps,
  ReadonlyProps,
} from "@site0/tijs";
import { CommonProps, HDirecton, Vars } from "../../../_type";

export type InputNumValueType = "num" | "str" | "fixed";

export type InputNumMode = "input" | "spin" | "slider";

export type InputNumStepPlacement = "left" | "right" | "ends";

export type InputNumSliderOrientation = "vertical" | "horizontal";

export type InputNumProps = CommonProps &
  PlaceholderProps &
  ReadonlyProps &
  BoxAspectProps &
  Pick<
    InputBoxProps,
    | "prefixIcon"
    | "prefixHoverIcon"
    | "prefixIconFor"
    | "suffixIcon"
    | "suffixHoverIcon"
    | "suffixIconFor"
    | "options"
  > & {
    value?: number | string | boolean | null;
    valueType?: InputNumValueType | "auto";
    style?: Vars;
    autoSelect?: boolean;
    autoFocus?: boolean;
    /**
     * 整数，精确度：
     * - 100 : 精确到小数点后两位
     * - 10  : 精确到小数点后一位
     * - 1   : 精确到个位
     * - 0   : 不确定精度
     * - 0.1 : 精确到十位
     * - 0.01 : 精确到百位
     */
    precision?: number;

    /**
     * 显示到小数点后几位，默认的则是自动不补零
     * 如果指定了这个位数，后面需要补零
     */
    decimalPlaces?: number;

    /**
     * 显示数字分段，一段有多长
     */
    partWidth?: number;

    /**
     * 显示数字分段，段与段之间的分隔符
     */
    partSep?: string;

    /**
     * 左填充值的宽度
     */
    padStart?: number;
    /**
     * 左填充值的占位符，默认为 '0'
     */
    padChar?: string;

    /**
     * 分隔的方向：
     *
     * - `left` 从右向左分隔，通常用来格式化金额【默认】
     * - `right` 从左至右分隔，通常用来格式化银行账号，或者软件激活码
     */
    partTo?: HDirecton;

    /**
     * 最小值（包含）
     */
    minValue?: number;

    /**
     * 最大值（包含）
     */
    maxValue?: number;

    /**
     * 录入模式：`input` 普通输入（默认），`spin` 右侧上下步进按钮，`slider` 纵向滑杆
     * @default "input"
     */
    mode?: InputNumMode;

    /**
     * `spin` 与 `slider` 模式下的步长
     * @default 1
     */
    step?: number;

    /**
     * `spin` 模式下步进按钮的位置：`right` 在输入框右侧上下排列（左侧带分隔竖线），
     * `left` 在输入框左侧上下排列（右侧带分隔竖线），`ends` 放在输入框首尾（左侧 `-` 减少、右侧 `+` 增加）
     * @default "right"
     */
    stepPlacement?: InputNumStepPlacement;

    /**
     * `slider` 模式下滑杆方向：`vertical` 纵向、`horizontal` 横向
     * @default "vertical"
     */
    sliderOrientation?: InputNumSliderOrientation;

    /**
     * `slider` 且 `sliderOrientation="vertical"` 时纵向滑杆的高度；数字按 px 处理，也可传 CSS 长度字符串
     * @default 120
     */
    sliderHeight?: number | string;
  };
