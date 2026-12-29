import {
  AspectSizeInput,
  CommonProps,
  LogicColorSuffix,
  LogicType,
  Vars,
} from "../../../_type";

export type ScoreEmitter = {
  (event: "change", value: number): void;
};

export type ScoreProps = CommonProps & {
  /**
   * 分数的当前值: 默认为 0
   * legacy 展示比例只封顶 1、不按 minValue 截断；rangeLinear 开启后按区间截断展示。
   */
  value?: number;

  /**
   * 分数的最小值: 默认为 0
   */
  minValue?: number;

  /**
   * 分数的最大值: 默认为 10
   */
  maxValue?: number;

  /**
   * 用几颗星表示满分: 默认为 5
   */
  stars?: number;

  /**
   * 展示值时是否允许半星: 默认为 true
   */
  allowHalf?: boolean;

  /**
   * 是否按 `[minValue, maxValue]` 区间线性映射并 clamp 展示与点击分值（默认 false，
   * 缺省保持 legacy `Math.max(minValue, p*maxValue)` 公式与清零条件）。
   */
  rangeLinear?: boolean;

  //-----------------------------------------------------
  // Aspect
  //-----------------------------------------------------
  starFontSize?: AspectSizeInput;
  starGap?: AspectSizeInput;
  starItemPadding?: AspectSizeInput;
  starColorType?: LogicType;
  starColorSuffix?: LogicColorSuffix | null;

  starBorderColorType?: LogicType;
  starBorderColorSuffix?: LogicColorSuffix | null;

  starStyle?: Vars;
  starIconStyle?: Vars;
};

export type ScoreStarType = "full" | "half" | "empty";

export type ScoreStars = {
  /**
   * 被 props.stars 放大后的数量
   */
  startValue: number;
  /**
   * 有几颗满星
   */
  full: number;

  /**
   * 第几颗是半星
   */
  half: number;

  /**
   * 星星的展示列表
   */
  list: ScoreStarType[];
};
