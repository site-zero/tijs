import type { AspectSize } from "../../../../_type/core-types";
import { toAspectGap } from "../../../../_type/core-types";

const PX_RE = /^\d+(?:\.\d+)?px$/;

/**
 * 把 CSS 长度（含 px/rem/em/%/var()）换算成相对 hostEl 的像素值。
 * 无法通过浏览器样式解析或解析结果非法时回退 fallbackPx。
 */
export function resolveCssLengthToPx(
  value: string | undefined,
  hostEl: HTMLElement | null | undefined,
  fallbackPx: number,
  allowZero: boolean
): number {
  const raw = (value ?? "").trim();

  // 纯 px 字面量直接解析，避免无 DOM 环境下测量为 0
  if (PX_RE.test(raw)) {
    const direct = parseFloat(raw);
    if (Number.isFinite(direct) && (allowZero ? direct >= 0 : direct > 0)) {
      return direct;
    }
    return fallbackPx;
  }

  if (!raw || !hostEl || typeof document === "undefined") {
    return fallbackPx;
  }

  const probe = document.createElement("div");
  probe.style.cssText =
    "position:absolute;left:-99999px;top:0;height:0;margin:0;padding:0;border:0;min-width:0;max-width:none;visibility:hidden;pointer-events:none;box-sizing:border-box;";
  probe.style.width = raw;
  // 浏览器丢弃非法 CSS 值时 style.width 为空字符串
  if (!probe.style.width) {
    return fallbackPx;
  }

  hostEl.appendChild(probe);
  try {
    const computedW = window.getComputedStyle(probe).width;
    if (computedW === "0px" && allowZero) {
      return 0;
    }
    if (PX_RE.test(computedW)) {
      const px = parseFloat(computedW);
      if (Number.isFinite(px) && (allowZero ? px >= 0 : px > 0)) {
        return px;
      }
      return fallbackPx;
    }
    // getComputedStyle 未返回 px 时（如部分测试 DOM 环境）尝试布局矩形
    const rectW = probe.getBoundingClientRect().width;
    if (Number.isFinite(rectW) && rectW > 0) {
      return rectW;
    }
    return fallbackPx;
  } finally {
    probe.remove();
  }
}

export function resolveFallsGapPx(
  gap: (AspectSize | string) | undefined,
  hostEl: HTMLElement | null | undefined,
  defaultGapPx: number
): number {
  const css = toAspectGap(gap) ?? `${defaultGapPx}px`;
  return resolveCssLengthToPx(css, hostEl, defaultGapPx, true);
}
