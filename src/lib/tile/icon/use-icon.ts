import { ComputedRef } from "vue";
import { IconObj, LogicType, Vars, toLogicColor } from "../../../_type";
import { CssUtils, Icons, colorToStr } from "../../../core";
import { IconProps } from "./ti-icon-types";

/** 过滤 undefined/null 后合并样式（避免显式 undefined 覆盖前序值）。 */
function mergeDefinedStyles(...styles: (Vars | undefined)[]): Vars {
  return CssUtils.mergeStyles(styles, {
    filter: (_key, val) => val !== undefined && val !== null,
  });
}

export function getIconLogicType(
  props: IconProps,
  icon: IconObj
): LogicType | undefined {
  return icon.logicType ?? props.logicType;
}

/** 根节点样式：宽高、不透明度、逻辑色/直接色。 */
export function getTiIconRootStyle(
  props: IconProps,
  icon: IconObj
): Vars {
  const logicType = getIconLogicType(props, icon);
  const root = mergeDefinedStyles(
    { width: props.width, height: props.height, opacity: props.opacity },
    props.style
  );
  const color = colorToStr(props.color) || toLogicColor(logicType);
  if (color) {
    root.color = color;
  }
  return CssUtils.toStyle(root);
}

/**
 * 内部图标部分样式。
 * `icon.style` 最后合并，因此图标对象自带的 `style.color` / `style.fontSize`
 * 优先于外层 `color` / `fontSize` prop。
 */
export function getIconStyle(
  props: IconProps,
  icon: ComputedRef<IconObj>
): Vars {
  const info = icon.value;
  const base: Vars = {};
  let typeStyle: Vars = {};

  if (info.type === "image" || (info.type === "svg" && info.link !== false)) {
    typeStyle = { objectFit: props.objectFit };
    typeStyle = mergeDefinedStyles(typeStyle, props.imgStyle);
  } else if (info.type === "svg") {
    // 内联 SVG：显式传 fontSize 时以 1em 尺寸显示，否则撑满图标容器
    typeStyle = mergeDefinedStyles(
      { fontSize: props.fontSize },
      props.fontStyle
    );
    if (props.fontSize !== undefined || typeStyle["font-size"]) {
      typeStyle.width = typeStyle.width ?? "1em";
      typeStyle.height = typeStyle.height ?? "1em";
    }
  } else {
    typeStyle = mergeDefinedStyles(
      { fontSize: props.fontSize },
      props.fontStyle
    );
  }

  Object.assign(base, typeStyle);
  const merged = mergeDefinedStyles(base, info.style);
  return CssUtils.toStyle(merged);
}

/** `<img>` 的 src（image 支持裸 base64；svg link:true 为 SVG URL）。 */
export function getTiIconImgSrc(icon: IconObj): string | undefined {
  if (icon.type === "image" || icon.type === "svg") {
    return Icons.toIconSrc(icon);
  }
  return undefined;
}
