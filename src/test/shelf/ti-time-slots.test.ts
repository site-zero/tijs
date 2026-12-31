// @vitest-environment happy-dom
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, ref } from "vue";
import TiTimeSlots from "../../lib/shelf/time-slots/TiTimeSlots.vue";
import { TiTimeSlotsMeta } from "../../lib/shelf/time-slots/ti-time-slots-meta";
import type { TiTimeSlotBlock } from "../../lib/shelf/time-slots/ti-time-slots-types";
import {
  buildSlotTicks,
  computeBlockLeftIndent,
  computeBottomResizeDrag,
  computeMiddleMoveDrag,
  computeOverlapLevels,
  computeTopChainDrag,
  findAdjacentBottomIndex,
  findAttachedChainIndices,
  getOverlapMaxLeftIndent,
  isSameSlotBlocks,
  rangesOverlap,
  resolveIndentStep,
  resolveMinDuration,
  resolveSlotOptions,
  resolveStep,
  resolveTrackRange,
  snapDelta,
  sortSlotBlocksByStart,
  toMinutes,
  toTimeText,
} from "../../lib/shelf/time-slots/support";

beforeAll(() => {
  class ROStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  (globalThis as any).ResizeObserver = ROStub;
  (window as any).ResizeObserver = ROStub;
});

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

function blk(
  start: string,
  end: string,
  extra: Partial<TiTimeSlotBlock> & Record<string, unknown> = {}
): TiTimeSlotBlock {
  return { start, end, ...extra };
}

function opts(partial: Partial<Parameters<typeof resolveSlotOptions>[0]> = {}) {
  return resolveSlotOptions(partial);
}

function mountComp(props: Record<string, any> = {}) {
  const el = document.createElement("div");
  document.body.appendChild(el);
  const errors: unknown[] = [];
  const app = createApp({
    render: () => h(TiTimeSlots as any, props),
  });
  app.config.errorHandler = (e) => errors.push(e);
  app.mount(el);
  return {
    el,
    app,
    errors,
    done: () => {
      app.unmount();
      el.remove();
    },
  };
}

function mountControlled(
  initial: TiTimeSlotBlock[],
  props: Record<string, any> = {}
) {
  const chg = vi.fn();
  const state = ref<TiTimeSlotBlock[]>(initial.map((b) => ({ ...b })));
  const Comp = defineComponent({
    setup() {
      return () =>
        h(TiTimeSlots as any, {
          ...props,
          value: state.value,
          onChange: (next: TiTimeSlotBlock[]) => {
            chg(next);
            state.value = next;
          },
        });
    },
  });
  const el = document.createElement("div");
  document.body.appendChild(el);
  const app = createApp(Comp);
  app.mount(el);
  const track = el.querySelector(".part-track") as HTMLElement;
  track.getBoundingClientRect = () =>
    ({
      top: 0,
      left: 0,
      width: 400,
      height: 1440,
      bottom: 1440,
      right: 400,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }) as DOMRect;
  const nodeOf = (id: string) =>
    Array.from(el.querySelectorAll(".part-block")).find(
      (n) => n.getAttribute("data-id") === id
    ) as HTMLElement;
  return {
    el,
    track,
    state,
    chg,
    nodeOf,
    done: () => {
      app.unmount();
      el.remove();
    },
  };
}

function firePointer(
  target: EventTarget,
  type: string,
  clientY: number,
  pointerId = 1
) {
  const Ctor = (window as any).PointerEvent || MouseEvent;
  const ev = new Ctor(type, {
    bubbles: true,
    cancelable: true,
    clientX: 60,
    clientY,
    button: 0,
    pointerId,
  } as any);
  if (ev.pointerId === undefined || ev.pointerId === 0) {
    try {
      Object.defineProperty(ev, "pointerId", { value: pointerId });
    } catch {
      // 部分环境不允许重定义 pointerId 时忽略
    }
  }
  target.dispatchEvent(ev);
}

describe("TiTimeSlots support 纯函数 · 时间、步长与轨道范围", () => {
  it("toMinutes / toTimeText 支持 24:00、补零并对非法值安全回退", () => {
    expect(toMinutes("00:00")).toBe(0);
    expect(toMinutes("09:30")).toBe(570);
    expect(toMinutes("9:05")).toBe(545);
    expect(toMinutes("24:00")).toBe(1440);
    expect(toMinutes("24:01", -1)).toBe(-1);
    expect(toMinutes("25:00", -1)).toBe(-1);
    expect(toMinutes("12:60", -1)).toBe(-1);
    expect(toMinutes("abc", -1)).toBe(-1);
    expect(toMinutes(undefined, 99)).toBe(99);
    expect(toMinutes("", 99)).toBe(99);

    expect(toTimeText(1440)).toBe("24:00");
    expect(toTimeText(545)).toBe("09:05");
    expect(toTimeText(0)).toBe("00:00");
    expect(toTimeText(2000)).toBe("24:00");
    expect(toTimeText(-10)).toBe("00:00");
  });

  it("step / minDuration / indentStep 非法回退与 track range 回退", () => {
    expect(resolveStep(15)).toBe(15);
    expect(resolveStep(0)).toBe(30);
    expect(resolveStep(-5)).toBe(30);
    expect(resolveStep(NaN)).toBe(30);
    expect(resolveStep(Infinity)).toBe(30);
    expect(resolveStep(undefined)).toBe(30);

    expect(resolveMinDuration(45, 15)).toBe(45);
    expect(resolveMinDuration(0, 15)).toBe(15);
    expect(resolveMinDuration(NaN, 20)).toBe(20);
    expect(resolveMinDuration(undefined, 30)).toBe(30);

    expect(resolveIndentStep(20)).toBe(20);
    expect(resolveIndentStep(0)).toBe(14);
    expect(resolveIndentStep(-3)).toBe(14);

    expect(resolveTrackRange("08:00", "20:00")).toEqual({
      startMin: 480,
      endMin: 1200,
    });
    expect(resolveTrackRange("25:00", "20:00")).toEqual({
      startMin: 0,
      endMin: 1200,
    });
    expect(resolveTrackRange("08:00", "25:00")).toEqual({
      startMin: 480,
      endMin: 1440,
    });
    expect(resolveTrackRange("18:00", "08:00")).toEqual({
      startMin: 0,
      endMin: 1440,
    });
    expect(resolveTrackRange(undefined, undefined)).toEqual({
      startMin: 0,
      endMin: 1440,
    });
  });

  it("snapDelta 对位移增量按 step 四舍五入；rangesOverlap 为半开区间判断", () => {
    expect(snapDelta(22, 15)).toBe(15);
    expect(snapDelta(23, 15)).toBe(30);
    expect(snapDelta(7, 15)).toBe(0);
    expect(snapDelta(-23, 15)).toBe(-30);
    expect(snapDelta(NaN, 15)).toBe(0);

    expect(rangesOverlap(0, 60, 60, 120)).toBe(false);
    expect(rangesOverlap(0, 61, 60, 120)).toBe(true);
    expect(rangesOverlap(60, 120, 0, 60)).toBe(false);
  });

  it("buildSlotTicks 按 step 生成网格并对标签抽稀", () => {
    const t15 = buildSlotTicks(480, 1200, 15);
    expect(t15.length).toBe(48);
    expect(t15[0]).toMatchObject({
      minute: 480,
      top: 0,
      label: "08:00",
      isMajor: true,
    });
    expect(t15.find((t) => t.minute === 510)!.label).toBe("08:30");
    expect(t15.find((t) => t.minute === 495)!.label).toBeNull();
  });
});

describe("TiTimeSlots 手势 1 · 拖中间（单块平移）", () => {
  it("overlap=false 被紧邻下块阻挡不能往下，可往上移 15 分钟且 B 不动", () => {
    const blocks = [
      blk("09:00", "10:00", { id: "A" }),
      blk("10:00", "11:00", { id: "B" }),
    ];
    const o = opts({ step: 15, overlap: false });
    const down = computeMiddleMoveDrag({
      blocks,
      blockIndex: 0,
      rawDeltaMin: 60,
      options: o,
    })!;
    expect(down[0]).toMatchObject({ start: "09:00", end: "10:00" });
    expect(down[1]).toMatchObject({ start: "10:00", end: "11:00" });

    const up = computeMiddleMoveDrag({
      blocks,
      blockIndex: 0,
      rawDeltaMin: -15,
      options: o,
    })!;
    expect(up[0]).toMatchObject({ start: "08:45", end: "09:45" });
    expect(up[1]).toMatchObject({ start: "10:00", end: "11:00" });
  });

  it("overlap=true 只受 [T0, T1] 钳制并允许重叠", () => {
    const blocks = [blk("09:00", "10:00"), blk("10:00", "11:00")];
    const res = computeMiddleMoveDrag({
      blocks,
      blockIndex: 0,
      rawDeltaMin: 30,
      options: opts({ step: 15, overlap: true }),
    })!;
    expect(res[0]).toMatchObject({ start: "09:30", end: "10:30" });
    expect(res[1]).toMatchObject({ start: "10:00", end: "11:00" });
  });

  it("轨道上下界钳制且不改动原数组、保留业务附加字段", () => {
    const extra = Object.freeze({
      ...blk("08:00", "09:00", { id: "x", raw: { k: 1 } }),
      biz: "vip",
    }) as any;
    const blocks = Object.freeze([extra]);
    const o = opts({ step: 15, startTime: "08:00", endTime: "20:00" });
    const res = computeMiddleMoveDrag({
      blocks,
      blockIndex: 0,
      rawDeltaMin: -95,
      options: o,
    })!;
    expect(res[0].start).toBe("08:00");
    expect(res[0].end).toBe("09:00");
    expect((res[0] as any).biz).toBe("vip");
    expect(res[0].raw).toEqual({ k: 1 });
    expect(extra.start).toBe("08:00");

    const resDown = computeMiddleMoveDrag({
      blocks: [blk("19:00", "20:00")],
      blockIndex: 0,
      rawDeltaMin: 300,
      options: o,
    })!;
    expect(resDown[0]).toMatchObject({ start: "19:00", end: "20:00" });
  });

  it("disabled 块不可拖返回 null", () => {
    expect(
      computeMiddleMoveDrag({
        blocks: [blk("09:00", "10:00", { disabled: true })],
        blockIndex: 0,
        rawDeltaMin: 30,
        options: opts({}),
      })
    ).toBeNull();
  });
});

describe("TiTimeSlots 手势 2 · 拖上部（带动下方连续吸附链）", () => {
  it("A/B 首尾相接时一起平移，时长与链间距保持", () => {
    const blocks = [
      blk("09:00", "10:00", { id: "A" }),
      blk("10:00", "11:00", { id: "B" }),
    ];
    expect(findAttachedChainIndices(blocks, 0)).toEqual([0, 1]);
    const res = computeTopChainDrag({
      blocks,
      blockIndex: 0,
      rawDeltaMin: 30,
      options: opts({ step: 15 }),
    })!;
    expect(res[0]).toMatchObject({ start: "09:30", end: "10:30" });
    expect(res[1]).toMatchObject({ start: "10:30", end: "11:30" });
  });

  it("多块链 A-B-C 一起顺延；外部块 D 与上方外部块限制整链平移", () => {
    const blocks = [
      blk("09:00", "10:00", { id: "A" }),
      blk("10:00", "11:00", { id: "B" }),
      blk("11:00", "12:00", { id: "C" }),
      blk("12:30", "13:30", { id: "D" }),
    ];
    expect(findAttachedChainIndices(blocks, 0)).toEqual([0, 1, 2]);
    const o = opts({ step: 15 });
    const res = computeTopChainDrag({
      blocks,
      blockIndex: 0,
      rawDeltaMin: 30,
      options: o,
    })!;
    expect(res.map((b) => [b.start, b.end])).toEqual([
      ["09:30", "10:30"],
      ["10:30", "11:30"],
      ["11:30", "12:30"],
      ["12:30", "13:30"],
    ]);

    // raw +90 被链尾与 D.start 的空隙钳制到 +30
    const clamped = computeTopChainDrag({
      blocks,
      blockIndex: 0,
      rawDeltaMin: 90,
      options: o,
    })!;
    expect(clamped.map((b) => b.start)).toEqual([
      "09:30",
      "10:30",
      "11:30",
      "12:30",
    ]);

    // 上方外部块 X 限制链首不能越过其末端
    const withTop = [
      blk("07:30", "08:30", { id: "X" }),
      ...blocks.slice(0, 3).map((b) => ({ ...b })),
    ];
    const upRes = computeTopChainDrag({
      blocks: withTop,
      blockIndex: 1,
      rawDeltaMin: -90,
      options: o,
    })!;
    expect(upRes[0]).toMatchObject({ start: "07:30", end: "08:30" });
    expect(upRes[1]).toMatchObject({ start: "08:30", end: "09:30" });
    expect(upRes[3]).toMatchObject({ start: "10:30", end: "11:30" });
  });

  it("disabled 后续块不进入吸附链且作为静止块阻挡（overlap=false）", () => {
    const blocks = [
      blk("09:00", "10:00", { id: "A" }),
      blk("10:00", "11:00", { id: "B", disabled: true }),
      blk("11:00", "12:00", { id: "C" }),
    ];
    expect(findAttachedChainIndices(blocks, 0)).toEqual([0]);
    const res = computeTopChainDrag({
      blocks,
      blockIndex: 0,
      rawDeltaMin: 30,
      options: opts({ step: 15 }),
    })!;
    expect(res[0]).toMatchObject({ start: "09:00", end: "10:00" });
    expect(res[1]).toMatchObject({
      start: "10:00",
      end: "11:00",
      disabled: true,
    });
  });

  it("下方无贴紧块时等价单块平移；overlap=true 链整体移动且可越过链外静止块", () => {
    const res = computeTopChainDrag({
      blocks: [blk("09:00", "10:00"), blk("11:00", "12:00")],
      blockIndex: 0,
      rawDeltaMin: 15,
      options: opts({ step: 15 }),
    })!;
    expect(res[0]).toMatchObject({ start: "09:15", end: "10:15" });
    expect(res[1]).toMatchObject({ start: "11:00", end: "12:00" });

    const ov = computeTopChainDrag({
      blocks: [
        blk("09:00", "10:00"),
        blk("10:00", "11:00"),
        blk("11:00", "12:00", { disabled: true }),
      ],
      blockIndex: 0,
      rawDeltaMin: 60,
      options: opts({ step: 15, overlap: true }),
    })!;
    expect(ov.map((b) => [b.start, b.end])).toEqual([
      ["10:00", "11:00"],
      ["11:00", "12:00"],
      ["11:00", "12:00"],
    ]);
  });

  it("链尾平移不超过 24:00，输出格式为 24:00", () => {
    const res = computeTopChainDrag({
      blocks: [blk("20:00", "21:00"), blk("21:00", "22:00")],
      blockIndex: 0,
      rawDeltaMin: 240,
      options: opts({ step: 15, overlap: true }),
    })!;
    expect(res.map((b) => [b.start, b.end])).toEqual([
      ["22:00", "23:00"],
      ["23:00", "24:00"],
    ]);
  });
});

describe("TiTimeSlots 手势 3 · 拖下部（改长度与公共交界联动）", () => {
  it("与紧邻 B 同步公共交界：拖到 10:30 及 B 最小长度钳制到 10:45", () => {
    const blocks = [
      blk("09:00", "10:00", { id: "A" }),
      blk("10:00", "11:00", { id: "B" }),
      blk("11:00", "12:00", { id: "C" }),
    ];
    const o = opts({ step: 15, minDuration: 15 });
    expect(findAdjacentBottomIndex(blocks, 0)).toBe(1);

    const r1 = computeBottomResizeDrag({
      blocks,
      blockIndex: 0,
      rawDeltaMin: 30,
      options: o,
    })!;
    expect(r1.map((b) => [b.start, b.end])).toEqual([
      ["09:00", "10:30"],
      ["10:30", "11:00"],
      ["11:00", "12:00"],
    ]);

    const r2 = computeBottomResizeDrag({
      blocks,
      blockIndex: 0,
      rawDeltaMin: 120,
      options: o,
    })!;
    expect(r2.map((b) => [b.start, b.end])).toEqual([
      ["09:00", "10:45"],
      ["10:45", "11:00"],
      ["11:00", "12:00"],
    ]);

    const rUp = computeBottomResizeDrag({
      blocks,
      blockIndex: 0,
      rawDeltaMin: -120,
      options: o,
    })!;
    expect(rUp[0]).toMatchObject({ start: "09:00", end: "09:15" });
    expect(rUp[1]).toMatchObject({ start: "09:15", end: "11:00" });
  });

  it("minDuration=30 + step=15 时 B 剩余长度也不得小于 30 分钟", () => {
    const res = computeBottomResizeDrag({
      blocks: [blk("09:00", "10:00"), blk("10:00", "11:00")],
      blockIndex: 0,
      rawDeltaMin: 120,
      options: opts({ step: 15, minDuration: 30 }),
    })!;
    expect(res.map((b) => [b.start, b.end])).toEqual([
      ["09:00", "10:30"],
      ["10:30", "11:00"],
    ]);
  });

  it("下方无吸附块时：overlap=false 最多填满到下一静止块 start，overlap=true 只受 T1 限制", () => {
    const blocks = [blk("09:00", "10:00"), blk("11:00", "12:00")];
    const no = computeBottomResizeDrag({
      blocks,
      blockIndex: 0,
      rawDeltaMin: 120,
      options: opts({ step: 15, minDuration: 15, overlap: false }),
    })!;
    expect(no[0]).toMatchObject({ start: "09:00", end: "11:00" });
    expect(no[1]).toMatchObject({ start: "11:00", end: "12:00" });

    const yes = computeBottomResizeDrag({
      blocks,
      blockIndex: 0,
      rawDeltaMin: 120,
      options: opts({ step: 15, minDuration: 15, overlap: true }),
    })!;
    expect(yes[0]).toMatchObject({ start: "09:00", end: "12:00" });

    const toMidnight = computeBottomResizeDrag({
      blocks: [blk("22:00", "23:00")],
      blockIndex: 0,
      rawDeltaMin: 300,
      options: opts({ step: 30 }),
    })!;
    expect(toMidnight[0].end).toBe("24:00");
  });

  it("disabled 紧邻下块不联动：overlap=false 不能伸入，overlap=true 可重叠", () => {
    const blocks = [
      blk("09:00", "10:00"),
      blk("10:00", "11:00", { disabled: true }),
    ];
    expect(findAdjacentBottomIndex(blocks, 0)).toBe(-1);
    const no = computeBottomResizeDrag({
      blocks,
      blockIndex: 0,
      rawDeltaMin: 30,
      options: opts({ step: 15 }),
    })!;
    expect(no[0].end).toBe("10:00");
    expect(no[1]).toMatchObject({ start: "10:00", end: "11:00" });

    const yes = computeBottomResizeDrag({
      blocks,
      blockIndex: 0,
      rawDeltaMin: 30,
      options: opts({ step: 15, overlap: true }),
    })!;
    expect(yes[0].end).toBe("10:30");
    expect(yes[1].start).toBe("10:00");
  });

  it("下限大于上限的异常初始数据安全回退原位置不报错", () => {
    const blocks = [blk("09:00", "09:05"), blk("09:10", "10:00")];
    const res = computeBottomResizeDrag({
      blocks,
      blockIndex: 0,
      rawDeltaMin: 60,
      options: opts({ step: 15, minDuration: 30 }),
    })!;
    expect(res.map((b) => [b.start, b.end])).toEqual([
      ["09:00", "09:05"],
      ["09:10", "10:00"],
    ]);
    expect(isSameSlotBlocks(res, blocks)).toBe(true);
  });
});

describe("TiTimeSlots 重叠层级、左缩进、排序与去重", () => {
  it("重叠块 level 不同且左缩进不同，互不重叠块复用 level=0，左缩进有上限", () => {
    const levels = computeOverlapLevels([
      { start: 540, end: 630 },
      { start: 570, end: 660 },
      { start: 660, end: 720 },
      { start: 570, end: 600 },
    ]);
    expect(levels[0]).toBe(0);
    expect(levels[1]).not.toBe(levels[0]);
    expect(levels[3]).not.toBe(levels[0]);
    expect(levels[3]).not.toBe(levels[1]);
    expect(levels[2]).toBe(0);

    expect(computeBlockLeftIndent(0, 14)).not.toBe(
      computeBlockLeftIndent(1, 14)
    );
    expect(getOverlapMaxLeftIndent(100)).toBe(30);
    expect(getOverlapMaxLeftIndent(500)).toBe(48);
    expect(computeBlockLeftIndent(10, 14, 100)).toBe(30);
    expect(computeBlockLeftIndent(10, 14, 500)).toBe(48);
  });

  it("sortSlotBlocksByStart 稳定升序克隆，isSameSlotBlocks 识别起止变化", () => {
    const input = [
      blk("10:00", "11:00", { id: "b" }),
      blk("09:00", "10:00", { id: "a" }),
    ];
    const sorted = sortSlotBlocksByStart(input);
    expect(sorted.map((b) => b.id)).toEqual(["a", "b"]);
    expect(input[0].id).toBe("b");
    expect(sorted[0]).not.toBe(input[1]);

    expect(isSameSlotBlocks(input, sorted)).toBe(true);
    expect(
      isSameSlotBlocks(input, [
        blk("09:00", "10:00", { id: "a" }),
        blk("10:00", "11:01", { id: "b" }),
      ])
    ).toBe(false);
  });
});

describe("TiTimeSlots 组件 DOM、Pointer Events、事件与元数据", () => {
  it("meta 去掉 scaffold、group=schedule、defaultProps 有效、exampleModel 显式 change->value", () => {
    expect(TiTimeSlotsMeta.tags ?? []).not.toContain("scaffold");
    expect(TiTimeSlotsMeta.group).toBe("schedule");
    expect(TiTimeSlotsMeta.exampleModel).toEqual({ change: "value" });
    const names = (TiTimeSlotsMeta.exampleProps ?? []).map((e) => e.name);
    expect(names).toContain(TiTimeSlotsMeta.defaultProps);
    expect(names.length).toBeGreaterThanOrEqual(3);
    for (const ex of TiTimeSlotsMeta.exampleProps ?? []) {
      const m = mountComp(ex.comConf as Record<string, any>);
      expect(m.errors).toEqual([]);
      expect(m.el.querySelectorAll(".part-block").length).toBe(
        (ex.comConf as any).value.length
      );
      m.done();
    }
  });

  it("默认空配置与刻度网格渲染；step 驱动网格与标签抽稀；showLabels=false 隐藏刻度栏", () => {
    const m1 = mountComp({});
    expect(m1.el.querySelector(".ti-time-slots")).not.toBeNull();
    expect(m1.el.querySelector(".part-track")).not.toBeNull();
    expect(m1.el.querySelectorAll(".part-block").length).toBe(0);
    expect(m1.errors).toEqual([]);
    m1.done();

    const m2 = mountComp({ startTime: "08:00", endTime: "20:00", step: 15 });
    expect(m2.el.querySelectorAll(".part-grid-line").length).toBe(48);
    const labels = Array.from(
      m2.el.querySelectorAll(".part-tick-label")
    ).map((n) => n.getAttribute("data-minute"));
    expect(labels).toContain(String(480));
    expect(labels).toContain(String(510));
    expect(labels).not.toContain(String(495));
    m2.done();

    const m3 = mountComp({ showLabels: false });
    expect(m3.el.querySelector(".part-ruler")).toBeNull();
    m3.done();
  });

  it("时间块百分比 top/height 与重叠块 DOM 左缩进、z-index、level 区分", () => {
    const m = mountComp({
      overlap: true,
      indentStep: 16,
      startTime: "00:00",
      endTime: "24:00",
      value: [blk("06:00", "12:00"), blk("08:00", "10:00")],
    });
    const blocks = Array.from(
      m.el.querySelectorAll(".part-block")
    ) as HTMLElement[];
    expect(blocks.length).toBe(2);
    expect(blocks[0].style.top).toBe("25%");
    expect(blocks[0].style.height).toBe("25%");
    expect(blocks[0].getAttribute("data-level")).toBe("0");
    expect(blocks[1].getAttribute("data-level")).toBe("1");
    expect(blocks[0].getAttribute("data-left-px")).not.toBe(
      blocks[1].getAttribute("data-left-px")
    );
    expect(Number(blocks[1].style.zIndex)).toBeGreaterThan(
      Number(blocks[0].style.zIndex)
    );
    m.done();
  });

  it("DOM Pointer Events 拖中间：松手 emit 一次按 start 排序的新数组并回写 value", async () => {
    const initialA = blk("09:00", "10:00", { id: "A", raw: { tag: 7 } });
    const m = mountControlled(
      [blk("11:00", "12:00", { id: "B", text: "B块" }), initialA],
      { startTime: "00:00", endTime: "24:00", step: 30 }
    );
    const aBody = m.nodeOf("A").querySelector(".part-block-body")!;
    expect(m.el.querySelectorAll(".part-block-body").length).toBe(2);

    firePointer(aBody, "pointerdown", 540);
    firePointer(window, "pointermove", 570); // 1px=1min，raw +30 吸附为 +30 -> A 09:30-10:30
    await nextTick();
    expect(m.chg).not.toHaveBeenCalled();
    expect(m.nodeOf("A").getAttribute("data-start")).toBe("09:30");
    expect(m.nodeOf("A").getAttribute("data-end")).toBe("10:30");

    firePointer(window, "pointerup", 570);
    await nextTick();
    expect(m.chg).toHaveBeenCalledTimes(1);
    const payload = m.chg.mock.calls[0][0] as TiTimeSlotBlock[];
    expect(payload.map((b) => [b.id, b.start, b.end])).toEqual([
      ["A", "09:30", "10:30"],
      ["B", "11:00", "12:00"],
    ]);
    expect(payload[0].raw).toEqual({ tag: 7 });
    expect(initialA.start).toBe("09:00");
    expect(initialA.end).toBe("10:00");
    expect(m.nodeOf("A").getAttribute("data-start")).toBe("09:30");
    m.done();
  });

  it("DOM Pointer Events 拖下沿联动 B、拖上部带动链平移", async () => {
    const m = mountControlled(
      [
        blk("09:00", "10:00", { id: "A" }),
        blk("10:00", "11:00", { id: "B" }),
        blk("11:00", "12:00", { id: "C" }),
      ],
      { startTime: "00:00", endTime: "24:00", step: 15 }
    );

    firePointer(m.nodeOf("A").querySelector(".part-drag-bottom")!, "pointerdown", 600);
    firePointer(window, "pointermove", 630);
    firePointer(window, "pointerup", 630);
    await nextTick();
    expect(m.chg).toHaveBeenCalledTimes(1);
    expect(m.nodeOf("A").getAttribute("data-end")).toBe("10:30");
    expect(m.nodeOf("B").getAttribute("data-start")).toBe("10:30");
    expect(m.nodeOf("B").getAttribute("data-end")).toBe("11:00");

    firePointer(m.nodeOf("A").querySelector(".part-drag-top")!, "pointerdown", 570);
    firePointer(window, "pointermove", 585);
    firePointer(window, "pointerup", 585);
    await nextTick();
    expect(m.chg).toHaveBeenCalledTimes(2);
    expect(m.nodeOf("A").getAttribute("data-start")).toBe("09:15");
    expect(m.nodeOf("A").getAttribute("data-end")).toBe("10:45");
    expect(m.nodeOf("B").getAttribute("data-start")).toBe("10:45");
    expect(m.nodeOf("B").getAttribute("data-end")).toBe("11:15");
    expect(m.nodeOf("C").getAttribute("data-start")).toBe("11:15");
    expect(m.nodeOf("C").getAttribute("data-end")).toBe("12:15");
    m.done();
  });

  it("同值去重不 emit；Esc 与 pointercancel 取消预览恢复原显示", async () => {
    const m = mountControlled(
      [blk("09:00", "10:00", { id: "A" }), blk("11:00", "12:00", { id: "B" })],
      { startTime: "00:00", endTime: "24:00", step: 30 }
    );
    const aBody = m.nodeOf("A").querySelector(".part-block-body")!;

    // 同值去重：位移 10px 吸附到 step=30 后 delta=0
    firePointer(m.nodeOf("A").querySelector(".part-drag-bottom")!, "pointerdown", 600);
    firePointer(window, "pointermove", 610);
    firePointer(window, "pointerup", 610);
    await nextTick();
    expect(m.chg).not.toHaveBeenCalled();

    // Esc 取消预览
    firePointer(aBody, "pointerdown", 540);
    firePointer(window, "pointermove", 480); // -60min -> 预览 08:00
    await nextTick();
    expect(m.nodeOf("A").getAttribute("data-start")).toBe("08:00");
    expect(m.chg).not.toHaveBeenCalled();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await nextTick();
    expect(m.nodeOf("A").getAttribute("data-start")).toBe("09:00");
    firePointer(window, "pointerup", 480);
    await nextTick();
    expect(m.chg).not.toHaveBeenCalled();

    // pointercancel 取消预览
    firePointer(aBody, "pointerdown", 540);
    firePointer(window, "pointermove", 480);
    await nextTick();
    expect(m.nodeOf("A").getAttribute("data-start")).toBe("08:00");
    firePointer(window, "pointercancel", 480);
    await nextTick();
    expect(m.nodeOf("A").getAttribute("data-start")).toBe("09:00");
    expect(m.chg).not.toHaveBeenCalled();
    m.done();
  });

  it("readonly 与 disabled 块不响应拖拽；外部 value 更新 watch 同步视图", async () => {
    const ro = mountControlled(
      [blk("09:00", "10:00", { id: "A" })],
      { readonly: true, startTime: "00:00", endTime: "24:00" }
    );
    const roBody = ro.nodeOf("A").querySelector(".part-block-body")!;
    firePointer(roBody, "pointerdown", 540);
    firePointer(window, "pointermove", 600);
    firePointer(window, "pointerup", 600);
    await nextTick();
    expect(ro.chg).not.toHaveBeenCalled();
    expect(ro.nodeOf("A").getAttribute("data-start")).toBe("09:00");
    ro.done();

    const dis = mountControlled(
      [blk("09:00", "10:00", { id: "D", disabled: true })],
      { startTime: "00:00", endTime: "24:00" }
    );
    firePointer(
      dis.nodeOf("D").querySelector(".part-drag-bottom")!,
      "pointerdown",
      600
    );
    firePointer(window, "pointermove", 660);
    firePointer(window, "pointerup", 660);
    await nextTick();
    expect(dis.chg).not.toHaveBeenCalled();
    expect(dis.nodeOf("D").getAttribute("data-end")).toBe("10:00");
    expect(dis.nodeOf("D").className).toContain("is-disabled");

    // 外部 value 变化同步视图模型
    dis.state.value = [
      blk("07:00", "07:30", { id: "N1" }),
      blk("13:00", "14:00", { id: "N2" }),
    ];
    await nextTick();
    expect(dis.el.querySelectorAll(".part-block").length).toBe(2);
    expect(dis.nodeOf("N1").getAttribute("data-start")).toBe("07:00");
    expect(dis.nodeOf("N2").getAttribute("data-end")).toBe("14:00");
    dis.done();
  });

  it("className / style / width / height 合并到根元素，原生 class 也可合并", () => {
    const m = mountComp({
      className: "custom-root",
      style: { borderWidth: "2px" },
      class: "native-cls",
      width: "80%",
      height: "600px",
    });
    const root = m.el.querySelector(".ti-time-slots") as HTMLElement;
    expect(root.className).toContain("custom-root");
    expect(root.className).toContain("native-cls");
    expect(root.style.width).toBe("80%");
    expect(root.style.height).toBe("600px");
    expect(root.style.borderWidth).toBe("2px");
    m.done();
  });
});


//-----------------------------------------------------
// 审核回归：同 start 稳定排序与规范化多重集比较
//-----------------------------------------------------
describe("TiTimeSlots review regression: stable sort by start only", () => {
  it("同 start 平局保持原输入顺序，不按 end/id 重排；无效块排末尾保持原序", async () => {
    const { sortSlotBlocksByStart } = await import(
      "../../lib/shelf/time-slots/support"
    );
    const list = [
      { id: "z", start: "09:00", end: "10:00" },
      { id: "a", start: "09:00", end: "09:30" },
      { id: "b", start: "08:00", end: "08:30" },
      { id: "c", start: "09:00", end: "10:00" },
      { id: "bad1", start: "bad", end: "10:00" },
      { id: "bad2", start: "09:00", end: "08:00" },
    ];
    const sorted = sortSlotBlocksByStart(list);
    expect(sorted.map((it) => it.id)).toEqual([
      "b",
      "z",
      "a",
      "c",
      "bad1",
      "bad2",
    ]);
    // 原数组不被修改
    expect(list[0].id).toBe("z");
  });

  it("isSameSlotBlocks 不受同 start 平局顺序与 9:00/09:00 书写差异影响，但起止变化可识别", async () => {
    const { isSameSlotBlocks } = await import(
      "../../lib/shelf/time-slots/support"
    );
    const a = [
      { id: "x", start: "9:00", end: "10:00" },
      { id: "y", start: "09:00", end: "10:30" },
    ];
    const bReordered = [
      { id: "y", start: "09:00", end: "10:30" },
      { id: "x", start: "09:00", end: "10:00" },
    ];
    const bChanged = [
      { id: "y", start: "09:00", end: "10:45" },
      { id: "x", start: "09:00", end: "10:00" },
    ];
    expect(isSameSlotBlocks(a, bReordered)).toBe(true);
    expect(isSameSlotBlocks(a, bChanged)).toBe(false);
  });
});
