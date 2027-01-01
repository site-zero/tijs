import { TipDockPosition } from "./lib-tip-types";
import { TipBoxDockingContext } from "./use-tip-box-docking";

type DockingStyleAdjuster = (ctx: TipBoxDockingContext) => void;

/**
 * 将箭头沿盒边方向的内缩位置夹在圆角安全区内（局部坐标，输入输出均为箭头中心点相对盒边缘的偏移）。
 */
function clampArrowCenter(localCenter: number, boxSize: number, arrowSize: number): number {
  const min = arrowSize + 4;
  const max = Math.max(min, boxSize - arrowSize - 4);
  return Math.min(Math.max(localCenter, min), max);
}

/**
 * 箭头为 position:absolute; left:0; top:0 的 2A×2A 边框三角（A = arrowSize），
 * 以下 x/y 均为 border-box 左上角相对提示盒左上角的 translate 偏移，使三角底边贴合盒边、尖端填满与目标的 10px 间隙。
 */
export const DOCKING_ADJUSTERS: Record<TipDockPosition, DockingStyleAdjuster> =
  {
    "V-top": (ctx) => {
      let { tr_dis, box, ref, win, arrowSize, axis_space } = ctx;
      ctx.conTransform = `translateY(${tr_dis}px)`;
      // 停靠 box（上方，留 axis_space 间隙给箭头）
      box.dockTo(ref, {
        mode: "H",
        axis: { x: "center", y: "top" },
        space: { x: 0, y: axis_space },
        viewport: win,
        wrapCut: true,
      });
      // borderTopColor：底边在 ty（=box.height 贴盒底），尖端在 ty+A 朝下指向目标
      const cx = clampArrowCenter(ref.x - box.left, box.width, arrowSize);
      ctx.arrowCss = {
        transform: `translate(${Math.round(cx - arrowSize)}px, ${Math.round(box.height)}px)`,
        borderTopColor: "var(--tip-color)",
      };
    },
    "V-bottom": (ctx) => {
      let { tr_dis, box, ref, win, arrowSize, axis_space } = ctx;
      ctx.conTransform = `translateY(-${tr_dis}px)`;
      // 停靠 box（下方，留 axis_space 间隙给箭头）
      box.dockTo(ref, {
        mode: "H",
        axis: { x: "center", y: "bottom" },
        space: { x: 0, y: axis_space },
        viewport: win,
        wrapCut: true,
      });
      // borderBottomColor：底边在 ty+2A（=0 贴盒顶），尖端在 ty+A=-A 朝上指向目标
      const cx = clampArrowCenter(ref.x - box.left, box.width, arrowSize);
      ctx.arrowCss = {
        transform: `translate(${Math.round(cx - arrowSize)}px, ${-2 * arrowSize}px)`,
        borderBottomColor: "var(--tip-color)",
      };
    },
    "H-left": (ctx) => {
      let { tr_dis, box, ref, win, arrowSize, axis_space } = ctx;
      ctx.conTransform = `translateX(${tr_dis}px)`;
      // 停靠 box（左侧）
      box.dockTo(ref, {
        mode: "V",
        axis: { x: "left", y: "center" },
        space: { x: axis_space, y: 0 },
        viewport: win,
        wrapCut: true,
      });
      // borderLeftColor：底边在 tx（=box.width 贴盒右边），尖端在 tx+A 朝右指向目标
      const cy = clampArrowCenter(ref.y - box.top, box.height, arrowSize);
      ctx.arrowCss = {
        transform: `translate(${Math.round(box.width)}px, ${Math.round(cy - arrowSize)}px)`,
        borderLeftColor: "var(--tip-color)",
      };
    },
    "H-right": (ctx) => {
      let { tr_dis, box, ref, win, arrowSize, axis_space } = ctx;
      ctx.conTransform = `translateX(-${tr_dis}px)`;
      // 停靠 box（右侧）
      box.dockTo(ref, {
        mode: "V",
        axis: { x: "right", y: "center" },
        space: { x: axis_space, y: 0 },
        viewport: win,
        wrapCut: true,
      });
      // borderRightColor：底边在 tx+2A（=0 贴盒左边），尖端在 tx+A=-A 朝左指向目标
      const cy = clampArrowCenter(ref.y - box.top, box.height, arrowSize);
      ctx.arrowCss = {
        transform: `translate(${-2 * arrowSize}px, ${Math.round(cy - arrowSize)}px)`,
        borderRightColor: "var(--tip-color)",
      };
    },
  };
