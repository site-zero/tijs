import {
  CommonProps,
  IconInput,
  LogicType,
  TiColor,
  Vars,
} from "@site0/tijs";

export type IconEmitter = {
  (event: "click", vars: Vars): void;
};

export interface IconProps extends CommonProps {
  //
  // Data
  //
  /** 图标输入：支持逻辑图标（"@user"）、文件图标、字体、emoji、image / svg 五种用法 */
  value?: IconInput;
  /** value 为空或逻辑图标未注册时的回退图标；再缺省回退内置逻辑键 @default */
  defaultValue?: IconInput;
  tip?: string;
  /** click 事件携带的载荷；缺省抛出归一化后的 IconObj */
  vars?: Vars;
  //
  // Aspect
  //
  width?: number | string;
  height?: number | string;
  opacity?: number;
  canHover?: boolean;

  // font / emoji / 内联 svg
  fontSize?: number | string;
  color?: string | TiColor;
  logicType?: LogicType;

  // image only
  objectFit?: "contain" | "cover" | "fill" | "scale-down";

  // Free Style
  style?: Vars;
  imgStyle?: Vars;
  fontStyle?: Vars;
}
