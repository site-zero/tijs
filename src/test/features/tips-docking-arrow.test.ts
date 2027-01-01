import { describe, expect, it } from "vitest";
import { Rects } from "../../core";
import { DOCKING_ADJUSTERS } from "../../lib/_tipbox/docking-adjuster";
import { TipBoxDockingContext } from "../../lib/_tipbox/use-tip-box-docking";
import { TipDockPosition } from "../../lib/_tipbox/lib-tip-types";

function makeCtx(refRect: { left: number; top: number; width: number; height: number }): TipBoxDockingContext {
  return {
    arrowSize: 10,
    space: 0,
    axis_space: 10,
    tr_dis: 10,
    tr_du: 500,
    win: Rects.createBy({ left: 0, top: 0, width: 1000, height: 800 } as any),
    ref: Rects.createBy(refRect as any),
    box: Rects.createBy({ left: 0, top: 0, width: 200, height: 60 } as any),
    conTransform: "",
    arrowCss: {},
  };
}

/** 解析 arrowCss.transform 中的 translate(x, y) 像素值 */
function parseTranslate(arrowCss: Record<string, any>): { x: number; y: number } {
  const m = /translate\(\s*(-?\d+(?:\.\d+)?)px\s*,\s*(-?\d+(?:\.\d+)?)px\s*\)/.exec(arrowCss.transform || "");
  expect(m, `unexpected transform ${arrowCss.transform}`).toBeTruthy();
  return { x: Number(m![1]), y: Number(m![2]) };
}

describe("DOCKING_ADJUSTERS arrow geometry (absolute border-triangle arrow)", () => {
  const refRect = { left: 400, top: 300, width: 80, height: 40 }; // center (440, 320)

  it("V-top places arrow base flush on box bottom with tip pointing down at ref center", () => {
    const ctx = makeCtx(refRect);
    DOCKING_ADJUSTERS["V-top"](ctx);
    expect(ctx.box.bottom).toBe(refRect.top - 10); // 290
    const t = parseTranslate(ctx.arrowCss);
    // 箭头中心 x = ref 中心（相对盒左）= box.width/2 = 100，故 border-box 左 tx = 90
    expect(t.x + 10 + ctx.box.left).toBeCloseTo(refRect.left + refRect.width / 2, 0);
    // borderTopColor 三角底边在 ty = box.height（即盒底），尖端在 ty+10 朝下
    expect(t.y).toBe(ctx.box.height);
    expect(ctx.arrowCss.borderTopColor).toBe("var(--tip-color)");
  });

  it("V-bottom places arrow base flush on box top with tip pointing up at ref center", () => {
    const ctx = makeCtx(refRect);
    DOCKING_ADJUSTERS["V-bottom"](ctx);
    expect(ctx.box.top).toBe(refRect.top + refRect.height + 10); // 350
    const t = parseTranslate(ctx.arrowCss);
    expect(t.x + 10 + ctx.box.left).toBeCloseTo(refRect.left + refRect.width / 2, 0);
    expect(t.y).toBe(-20); // 底边在 ty+20 = 0 贴盒顶，尖端在 ty+10 = -10
    expect(ctx.arrowCss.borderBottomColor).toBe("var(--tip-color)");
  });

  it("H-left places arrow base flush on box right edge and vertically centered on ref", () => {
    const ctx = makeCtx(refRect);
    DOCKING_ADJUSTERS["H-left"](ctx);
    expect(ctx.box.right).toBe(refRect.left - 10); // 390
    const t = parseTranslate(ctx.arrowCss);
    expect(t.x).toBe(ctx.box.width);
    expect(t.y + 10 + ctx.box.top).toBeCloseTo(refRect.top + refRect.height / 2, 0);
    expect(ctx.arrowCss.borderLeftColor).toBe("var(--tip-color)");
  });

  it("H-right places arrow base flush on box left edge and vertically centered on ref", () => {
    const ctx = makeCtx(refRect);
    DOCKING_ADJUSTERS["H-right"](ctx);
    expect(ctx.box.left).toBe(refRect.left + refRect.width + 10); // 490
    const t = parseTranslate(ctx.arrowCss);
    expect(t.x).toBe(-20); // 底边在 tx+20 = 0 贴盒左边，尖端在 tx+10 = -10
    expect(t.y + 10 + ctx.box.top).toBeCloseTo(refRect.top + refRect.height / 2, 0);
    expect(ctx.arrowCss.borderRightColor).toBe("var(--tip-color)");
  });

  it("keeps arrow inside box edges after viewport wrapCut shifts box horizontally", () => {
    const ctx = makeCtx({ left: 2, top: 300, width: 20, height: 40 }); // 贴近视口左缘触发 wrapCut
    DOCKING_ADJUSTERS["V-bottom"](ctx);
    const t = parseTranslate(ctx.arrowCss);
    // 箭头中心必须落在盒内部圆角安全区 [14, box.width-14]
    const localCenter = t.x + 10;
    expect(localCenter).toBeGreaterThanOrEqual(14);
    expect(localCenter).toBeLessThanOrEqual(ctx.box.width - 14);
  });
});
