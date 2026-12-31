// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, onMounted, onUnmounted, reactive } from "vue";
import {
  installTiComponents,
  TiFalls,
  TiFallsInfo,
  TiWall,
  useFuse,
} from "@site0/tijs";
import {
  FALLS_DEFAULT_MIN_COLUMN_WIDTH_PX,
  calcAutoColumnCount,
  computeFallsColumnWidth,
  computeFallsLayout,
  normalizeFixedColumns,
  resolveCssLengthToPx,
  resolveFallsColumnCount,
} from "../../lib/view/falls/support";

const cleanups: Array<() => void> = [];

// 可控 ResizeObserver 与 RAF，避免 happy-dom 真实定时器导致抖动测试不稳定
class MockResizeObserver {
  static instances: MockResizeObserver[] = [];
  callback: ResizeObserverCallback;
  observed = new Set<Element>();
  disconnected = false;
  constructor(cb: ResizeObserverCallback) {
    this.callback = cb;
    MockResizeObserver.instances.push(this);
  }
  observe(el: Element) {
    this.observed.add(el);
  }
  unobserve(el: Element) {
    this.observed.delete(el);
  }
  disconnect() {
    this.disconnected = true;
    this.observed.clear();
  }
  trigger() {
    this.callback([], this as unknown as ResizeObserver);
  }
}

let rafSeq = 1;
let rafQueue = new Map<number, FrameRequestCallback>();
let containerWidth = 800;
let heightsByIndex: number[] = [];
let rectSpy: ReturnType<typeof vi.spyOn> | null = null;

function makeRect(width: number, height: number): DOMRect {
  return {
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: width,
    bottom: height,
    width,
    height,
    toJSON: () => ({}),
  } as DOMRect;
}

beforeEach(() => {
  rafSeq = 1;
  rafQueue = new Map();
  containerWidth = 800;
  heightsByIndex = [];
  MockResizeObserver.instances = [];
  vi.stubGlobal("ResizeObserver", MockResizeObserver);
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    const id = rafSeq++;
    rafQueue.set(id, cb);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => {
    rafQueue.delete(id);
  });
  rectSpy = vi
    .spyOn(HTMLElement.prototype, "getBoundingClientRect")
    .mockImplementation(function (this: HTMLElement) {
      if (this.classList?.contains("part-falls-body")) {
        return makeRect(containerWidth, 0);
      }
      if (this.classList?.contains("part-item")) {
        const idx = Number(this.getAttribute("it-index") ?? 0);
        return makeRect(100, heightsByIndex[idx] ?? 100);
      }
      return makeRect(0, 0);
    });
});

afterEach(() => {
  while (cleanups.length) cleanups.pop()!();
  document.body.innerHTML = "";
  rectSpy?.mockRestore();
  rectSpy = null;
  vi.unstubAllGlobals();
});

function flushRaf() {
  const cbs = [...rafQueue.values()];
  rafQueue.clear();
  for (const cb of cbs) cb(performance.now());
}

async function settle() {
  await nextTick();
  flushRaf();
  await nextTick();
  flushRaf();
  await nextTick();
}

function mountComp(Comp: any, props: Record<string, any> = {}, listeners: Record<string, any> = {}) {
  const state = reactive({ ...props });
  const el = document.createElement("div");
  document.body.appendChild(el);
  const app = createApp({ render: () => h(Comp, { ...state, ...listeners }) });
  installTiComponents(app);
  app.config.warnHandler = () => {};
  app.mount(el);
  const cleanup = () => {
    app.unmount();
    el.remove();
  };
  cleanups.push(cleanup);
  return { el, state, app, unmount: cleanup };
}

function readShellStyle(itemEl: Element) {
  const el = itemEl as HTMLElement;
  return {
    position: el.style.position,
    left: parseFloat(el.style.left),
    top: parseFloat(el.style.top),
    width: parseFloat(el.style.width),
  };
}

function assertNoOverlap(rects: Array<{ left: number; top: number; width: number; height: number }>) {
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i];
      const b = rects[j];
      const overlapW = Math.max(
        0,
        Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left)
      );
      const overlapH = Math.max(
        0,
        Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top)
      );
      expect(overlapW * overlapH).toBeLessThanOrEqual(1);
    }
  }
}

describe("TiFalls 纯布局算法（support/falls-layout）", () => {
  it("已知高度序列 [100,200,80,150,120] 3 列 gap 10：精确最短列落位与总高度", () => {
    // containerWidth=320, 3 列, gap=10 => colWidth=100, 列 left 分别 0 / 110 / 220
    // 1) h100 放 col0: top0, col0 累计 110
    // 2) h200 放 col1: top0, col1 累计 210
    // 3) h80 放 col2: top0, col2 累计 90
    // 4) h150 当前最矮为 col2(90): top=90, left=220；col2 累计 240+10=250
    // 5) h120 当前最矮为 col0(110): top=110, left=0；col0 累计 230+10=240
    // max(colHeights)=250, totalHeight = 250 - 10 = 240（恰为卡片底边 max(100,200,240,230)）
    const res = computeFallsLayout([100, 200, 80, 150, 120], {
      containerWidth: 320,
      columnCount: 3,
      gapPx: 10,
    });
    expect(res.colWidth).toBe(100);
    expect(res.positions.map(({ left, top, width }) => ({ left, top, width }))).toEqual([
      { left: 0, top: 0, width: 100 },
      { left: 110, top: 0, width: 100 },
      { left: 220, top: 0, width: 100 },
      { left: 220, top: 90, width: 100 },
      { left: 0, top: 110, width: 100 },
    ]);
    expect(res.totalHeight).toBe(240);
    expect(res.positions[3].top + res.positions[3].height).toBeLessThanOrEqual(res.totalHeight);
    expect(res.positions[4].top + res.positions[4].height).toBeLessThanOrEqual(res.totalHeight);
  });

  it("并列最矮取最左列；空数组返回空位置与 0 高度；全 0 高度 totalHeight 为 0", () => {
    const tie = computeFallsLayout([50, 50, 50, 50, 50], {
      containerWidth: 330,
      columnCount: 3,
      gapPx: 10,
    });
    expect(tie.positions.map((p) => p.columnIndex)).toEqual([0, 1, 2, 0, 1]);
    expect(tie.positions[3].top).toBe(60);
    expect(tie.positions[4].top).toBe(60);
    // 第 4、5 张 top=60 高 50，底边为 110（colH 末尾 gap 不计入 totalHeight）
    expect(tie.totalHeight).toBe(110);

    const empty = computeFallsLayout([], { containerWidth: 500, columnCount: 3, gapPx: 12 });
    expect(empty.positions).toEqual([]);
    expect(empty.totalHeight).toBe(0);

    const zero = computeFallsLayout([0, 0, 0], { containerWidth: 500, columnCount: 2, gapPx: 12 });
    expect(zero.totalHeight).toBe(0);
  });

  it("固定列数与自动列数规则：非法 columns 回退自动、正小数向下取整且至少 1 列、极窄容器 1 列", () => {
    expect(normalizeFixedColumns(3)).toBe(3);
    expect(normalizeFixedColumns(2.7)).toBe(2);
    expect(normalizeFixedColumns(0.5)).toBe(1);
    expect(normalizeFixedColumns(0)).toBeUndefined();
    expect(normalizeFixedColumns(-2)).toBeUndefined();
    expect(normalizeFixedColumns(NaN)).toBeUndefined();
    expect(normalizeFixedColumns(Infinity)).toBeUndefined();
    expect(normalizeFixedColumns(undefined)).toBeUndefined();

    // 容器宽 500、最小列宽 240、gap 12：2*240+12=492 <= 500 可容纳 2 列
    expect(calcAutoColumnCount(500, 240, 12)).toBe(2);
    // 容器宽 480 放不下两列 -> 1 列
    expect(calcAutoColumnCount(480, 240, 12)).toBe(1);
    // 极窄容器至少 1 列
    expect(calcAutoColumnCount(30, 240, 12)).toBe(1);
    expect(calcAutoColumnCount(0, 240, 12)).toBe(1);

    expect(resolveFallsColumnCount(4, 500, 240, 12)).toBe(4);
    expect(resolveFallsColumnCount(0, 500, 240, 12)).toBe(2);
    expect(resolveFallsColumnCount(-1, 500, 240, 12)).toBe(2);
    expect(resolveFallsColumnCount(NaN, 500, 240, 12)).toBe(2);

    // 固定列数超窄时收缩列宽但不产生负宽
    expect(computeFallsColumnWidth(50, 10, 10)).toBe(0);
    expect(computeFallsColumnWidth(100, 4, 10)).toBeCloseTo(17.5);
  });

  it("CSS 长度解析：px 直接解析、非法值回退、变量长度经 computed style 解析", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    cleanups.push(() => host.remove());
    expect(resolveCssLengthToPx("200px", host, 240, false)).toBe(200);
    expect(resolveCssLengthToPx("0px", host, 12, true)).toBe(0);
    expect(resolveCssLengthToPx("0px", host, 240, false)).toBe(240);
    expect(resolveCssLengthToPx("not-a-length", host, 240, false)).toBe(240);
    expect(resolveCssLengthToPx("", host, 240, false)).toBe(240);

    const csSpy = vi.spyOn(window, "getComputedStyle").mockImplementation(((el: Element) => {
      const raw = (el as HTMLElement).style?.width;
      if (raw === "12rem") return { width: "192px" } as CSSStyleDeclaration;
      if (raw === "20%") return { width: "160px" } as CSSStyleDeclaration;
      if (raw?.startsWith("var(")) return { width: "8px" } as CSSStyleDeclaration;
      return { width: raw || "" } as CSSStyleDeclaration;
    }) as typeof window.getComputedStyle);
    try {
      expect(resolveCssLengthToPx("12rem", host, 240, false)).toBe(192);
      expect(resolveCssLengthToPx("20%", host, 240, false)).toBe(160);
      expect(resolveCssLengthToPx("var(--ti-gap-m)", host, 12, true)).toBe(8);
    } finally {
      csSpy.mockRestore();
    }
  });
});

describe("TiFalls 挂载渲染与瀑布测量重排", () => {
  it("wallItem 收到的 itemContext 与 TiWall 逐字段一致，vars 正确合入；卡片按测量高度定位不重叠且 DOM 顺序保持 data 顺序", async () => {
    const data = [
      { id: "a", name: "A" },
      { id: "b", name: "B" },
      { id: "c", name: "C" },
      { id: "d", name: "D" },
    ];
    const heights = [100, 200, 80, 150];
    heightsByIndex = heights;
    containerWidth = 320;

    const fallsCtxs: any[] = [];
    const wallCtxs: any[] = [];
    const mkWallItem = (arr: any[]) => (ctx: any) => {
      arr.push({ ...ctx });
      return {
        comType: "TiTextSnippet",
        comConf: { text: `${ctx.item.name}-${ctx.index}` },
      };
    };

    const tf = mountComp(
      TiFalls,
      { data, vars: { extra: "hello" }, columns: 3, gap: 10, wallItem: mkWallItem(fallsCtxs) },
      {}
    );
    mountComp(TiWall, { data, vars: { extra: "hello" }, wallItem: mkWallItem(wallCtxs) });
    await settle();

    expect(fallsCtxs.length).toBeGreaterThanOrEqual(4);
    for (let i = 0; i < 4; i++) {
      expect(Object.keys(fallsCtxs[i]).sort()).toEqual(Object.keys(wallCtxs[i]).sort());
      expect(fallsCtxs[i]).toEqual(wallCtxs[i]);
      expect(fallsCtxs[i]).toMatchObject({
        extra: "hello",
        index: i,
        isCurrent: false,
        isChecked: false,
        item: data[i],
      });
    }

    const items = [...tf.el.querySelectorAll(".part-falls-body > .part-item")];
    expect(items).toHaveLength(4);
    // DOM 顺序仍为 data 顺序
    expect(items.map((el) => Number(el.getAttribute("it-index")))).toEqual([0, 1, 2, 3]);
    expect(items.map((el) => el.textContent)).toEqual(["A-0", "B-1", "C-2", "D-3"]);
    const styles = items.map(readShellStyle);
    expect(styles[0]).toMatchObject({ position: "absolute", left: 0, top: 0, width: 100 });
    expect(styles[1]).toMatchObject({ left: 110, top: 0, width: 100 });
    expect(styles[2]).toMatchObject({ left: 220, top: 0, width: 100 });
    // 第 4 张（index=3, h=150）落入当前最矮列 col2 (80) -> top = 80 + 10 = 90
    expect(styles[3]).toMatchObject({ left: 220, top: 90, width: 100 });

    const body = tf.el.querySelector(".part-falls-body") as HTMLElement;
    expect(body.style.height).toBe("240px"); // max bottom = 90+150 = 240
    expect(body.classList.contains("is-measuring")).toBe(false);
    assertNoOverlap(styles.map((s, i) => ({ ...s, height: heights[i] })));
  });

  it("ResizeObserver 卡片高度变化与容器宽度变化：RAF 合并重排，位置更新且互不重叠", async () => {
    heightsByIndex = [100, 150, 120, 90, 180, 60];
    containerWidth = 600;
    const tf = mountComp(TiFalls, {
      data: Array.from({ length: 6 }, (_, i) => ({ id: `k${i}`, name: `N${i}` })),
      minColumnWidth: "180px",
      gap: "10px",
      comType: "TiTextSnippet",
      comConf: { text: "=item.name" },
    });
    await settle();

    const items = [...tf.el.querySelectorAll<HTMLElement>(".part-item")];
    const initialTops = items.map((el) => el.style.top);
    const initialLefts = new Set(items.map((el) => el.style.left));

    // 修改第 0 张卡片高度触发 ResizeObserver；连续触发 3 次只合并成 1 个 RAF
    heightsByIndex[0] = 400;
    const ro = MockResizeObserver.instances[0];
    expect(ro).toBeTruthy();
    expect(ro.observed.size).toBe(7); // body + 6 卡片
    const beforeRaf = rafQueue.size;
    ro.trigger();
    ro.trigger();
    ro.trigger();
    expect(rafQueue.size).toBe(beforeRaf === 0 ? 1 : beforeRaf);
    expect(rafQueue.size).toBe(1);
    await settle();

    const afterItems = [...tf.el.querySelectorAll<HTMLElement>(".part-item")];
    const afterStyles = afterItems.map(readShellStyle);
    expect(afterStyles[0].top).toBe(0);
    // 高度变化后下方同列卡片位置改变，且不再与第 0 张重叠
    expect(afterItems.some((el, i) => el.style.top !== initialTops[i])).toBe(true);
    assertNoOverlap(afterStyles.map((s, i) => ({ ...s, height: heightsByIndex[i] })));

    // 容器宽度从 600 缩到 200：自动列数由 3 变为 1，所有 left 相同
    containerWidth = 200;
    ro.trigger();
    await settle();
    const narrowStyles = [...tf.el.querySelectorAll(".part-item")].map(readShellStyle);
    expect(new Set(narrowStyles.map((s) => s.left)).size).toBe(1);
    expect(narrowStyles[0].left).toBe(0);
    assertNoOverlap(narrowStyles.map((s, i) => ({ ...s, height: heightsByIndex[i] })));

    // 容器宽度变到 1000：列数增加（大于初始 3 列）
    containerWidth = 1000;
    ro.trigger();
    await settle();
    const wideStyles = [...tf.el.querySelectorAll(".part-item")].map(readShellStyle);
    expect(new Set(wideStyles.map((s) => s.left)).size).toBeGreaterThan(initialLefts.size);
  });

  it("卸载时取消待执行 RAF 并断开 ResizeObserver", async () => {
    heightsByIndex = [100, 120];
    const tf = mountComp(TiFalls, {
      data: [{ id: "1" }, { id: "2" }],
      comType: "TiTextSnippet",
      comConf: { text: "hi" },
    });
    await settle();
    const ro = MockResizeObserver.instances[0];
    // 手动安排一个待执行帧
    ro.trigger();
    expect(rafQueue.size).toBe(1);
    const cancelSpy = vi.fn((id?: number) => {
      if (id !== undefined) rafQueue.delete(id);
    });
    vi.stubGlobal("cancelAnimationFrame", cancelSpy);
    tf.unmount();
    expect(cancelSpy).toHaveBeenCalled();
    expect(ro.disconnected).toBe(true);
    expect(rafQueue.size).toBe(0);
  });

  it("重排只更新位置样式，稳定 key 不销毁重建内部业务组件", async () => {
    heightsByIndex = [100, 100, 100, 100];
    let mounts = 0;
    let unmounts = 0;
    const ProbeCard = defineComponent({
      props: { label: String },
      setup(p) {
        onMounted(() => mounts++);
        onUnmounted(() => unmounts++);
        return () => h("span", { class: "probe-card" }, p.label);
      },
    });
    const tf = mountComp(TiFalls, {
      data: [{ id: "p0", name: "P0" }, { id: "p1", name: "P1" }, { id: "p2", name: "P2" }, { id: "p3", name: "P3" }],
      columns: 2,
      gap: 10,
      wallItem: (ctx: any) => ({
        comType: ProbeCard,
        comConf: { label: ctx.item.name },
      }),
    });
    await settle();
    expect(mounts).toBe(4);

    heightsByIndex[0] = 300;
    MockResizeObserver.instances[0].trigger();
    await settle();
    expect(mounts).toBe(4);
    expect(unmounts).toBe(0);
    expect(tf.el.querySelectorAll(".probe-card")).toHaveLength(4);
  });
});

describe("TiFalls 选择、事件与样式边界（对齐 TiWall）", () => {
  const sampleData = () => [
    { id: "r1", name: "Alpha" },
    { id: "r2", name: "Bravo" },
    { id: "r3", name: "Charlie" },
  ];

  it("单击触发 select（载荷与 SelectEmitInfo 对齐）、双击触发 open（载荷为 FallsItem），重复点当前项不重复发", async () => {
    heightsByIndex = [80, 90, 100];
    const selects: any[] = [];
    const opens: any[] = [];
    const tf = mountComp(
      TiFalls,
      {
        data: sampleData(),
        canSelect: true,
        columns: 2,
        comType: "TiTextSnippet",
        comConf: { text: "=item.name" },
      },
      { onSelect: (p: any) => selects.push(p), onOpen: (p: any) => opens.push(p) }
    );
    await settle();
    const inners = tf.el.querySelectorAll(".part-item-inner");
    (inners[0] as HTMLElement).click();
    await settle();

    expect(selects).toHaveLength(1);
    expect(selects[0].currentId).toBe("r1");
    expect(selects[0].checkedIds).toEqual(["r1"]);
    expect(selects[0].index).toBe(0);
    expect(selects[0].current).toEqual(sampleData()[0]);
    expect(selects[0].checked).toEqual([sampleData()[0]]);
    expect(selects[0]).toHaveProperty("oldCurrentId");
    expect(selects[0]).toHaveProperty("oldCheckedIds");
    expect(tf.el.querySelector('.part-item[it-index="0"]')?.classList.contains("is-checked")).toBe(true);

    // 重复点同一当前项与 TiWall 一致不发 select
    (inners[0] as HTMLElement).click();
    await settle();
    expect(selects).toHaveLength(1);

    (inners[1] as HTMLElement).dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    await settle();
    expect(opens).toHaveLength(1);
    expect(opens[0].id).toBe("r2");
    expect(opens[0].index).toBe(1);
    expect(opens[0].rawData).toEqual(sampleData()[1]);
    expect(typeof opens[0].comType).not.toBe("string");

    // 点击卡片不会冒泡触发根清选区；点根空白清选区并发 select
    expect(selects).toHaveLength(1);
    (tf.el.querySelector(".ti-falls") as HTMLElement).click();
    await settle();
    expect(selects).toHaveLength(2);
    expect(selects[1].checkedIds).toEqual([]);
    expect(tf.el.querySelector(".part-item.is-checked")).toBeNull();
  });

  it("multi + ctrl 多选、受控 currentId/checkedIds 高亮回写、canSelect=false 不响应选择", async () => {
    heightsByIndex = [80, 90, 100];
    const selects: any[] = [];
    const tf = mountComp(
      TiFalls,
      {
        data: sampleData(),
        canSelect: true,
        multi: true,
        comType: "TiTextSnippet",
        comConf: { text: "=item.name" },
      },
      { onSelect: (p: any) => selects.push(p) }
    );
    await settle();
    const inners = tf.el.querySelectorAll(".part-item-inner");
    (inners[0] as HTMLElement).click();
    await settle();
    // TiWall 经 EventUtils.getKeyboardStatus 读取 PointerEvent/KeyboardEvent 的修饰键
    (inners[1] as HTMLElement).dispatchEvent(
      new PointerEvent("click", { bubbles: true, button: 0, ctrlKey: true })
    );
    await settle();
    expect(selects.at(-1).checkedIds).toHaveLength(2);
    expect(tf.el.querySelectorAll(".part-item.is-checked")).toHaveLength(2);

    // 受控属性更新 -> 选区类同步
    tf.state.checkedIds = ["r3"];
    tf.state.currentId = "r3";
    await settle();
    const r3 = tf.el.querySelector('.part-item[it-index="2"]') as HTMLElement;
    expect(r3.classList.contains("is-checked")).toBe(true);
    expect(r3.classList.contains("is-current")).toBe(true);

    const nosel: any[] = [];
    const t2 = mountComp(
      TiFalls,
      {
        data: sampleData(),
        canSelect: false,
        comType: "TiTextSnippet",
        comConf: { text: "=item.name" },
      },
      { onSelect: (p: any) => nosel.push(p) }
    );
    await settle();
    ((t2.el.querySelector(".part-item-inner")) as HTMLElement).click();
    await settle();
    expect(nosel).toHaveLength(0);
  });

  it("fuse 保险丝熔断时阻止选择", async () => {
    heightsByIndex = [80, 90];
    const fuseApi = useFuse().getOrCreate("falls-unit-fuse");
    fuseApi.add("block", async () => true);
    const selects: any[] = [];
    try {
      const tf = mountComp(
        TiFalls,
        {
          data: sampleData(),
          canSelect: true,
          fuse: "falls-unit-fuse",
          comType: "TiTextSnippet",
          comConf: { text: "=item.name" },
        },
        { onSelect: (p: any) => selects.push(p) }
      );
      await settle();
      ((tf.el.querySelector(".part-item-inner")) as HTMLElement).click();
      await new Promise((r) => setTimeout(r, 10));
      await nextTick();
      expect(selects).toHaveLength(0);
    } finally {
      useFuse().remove("falls-unit-fuse");
    }
  });

  it("空数据渲染默认 TiRoadblock 或 emptyRoadblock 自定义内容", async () => {
    const t1 = mountComp(TiFalls, { data: [] });
    await settle();
    expect(t1.el.querySelectorAll(".part-item")).toHaveLength(0);
    expect(t1.el.querySelector(".roadblock")).not.toBeNull();

    const t2 = mountComp(TiFalls, {
      data: [],
      emptyRoadblock: { text: "这里空空如也", icon: "zmdi-view-dashboard" },
    });
    await settle();
    expect(t2.el.querySelector(".roadblock")?.textContent).toContain("这里空空如也");
  });

  it("用户 itemStyle/getItemStyle 只作用内壳 .part-item-inner，不覆盖外壳 position/top/left/width", async () => {
    heightsByIndex = [100, 120, 80];
    containerWidth = 330;
    const tf = mountComp(TiFalls, {
      data: sampleData(),
      columns: 3,
      gap: "10px",
      itemStyle: { position: "fixed", top: "555px", left: "666px", width: "7px" },
      getItemStyle: () => ({ marginTop: "3px" }),
      itemConStyle: { paddingTop: "6px" },
      comType: "TiTextSnippet",
      comConf: { text: "=item.name" },
    });
    await settle();
    const shell = tf.el.querySelector('.part-item[it-index="1"]') as HTMLElement;
    expect(shell.style.position).toBe("absolute");
    expect(shell.style.top).toBe("0px"); // col1 top = 0，未被 itemStyle 的 555px 覆盖
    const shellLeft = parseFloat(shell.style.left);
    expect(shellLeft).toBeCloseTo((330 - 20) / 3 + 10, 3);
    expect(parseFloat(shell.style.width)).toBeCloseTo((330 - 20) / 3, 3);
    expect(shell.style.marginTop).toBe("");

    const inner = shell.querySelector(".part-item-inner") as HTMLElement;
    expect(inner.style.top).toBe("555px");
    expect(inner.style.marginTop).toBe("3px");
    expect(inner.style.paddingTop).toBe("6px");
  });

  it("根元素消费 className/style/width/height；固定 height 时挂 has-fixed-height 类，否则内容撑开", async () => {
    heightsByIndex = [100, 120, 80, 150];
    containerWidth = 330;
    const tf = mountComp(TiFalls, {
      className: "my-falls-cls",
      style: { marginTop: "5px" },
      width: "90%",
      height: "260px",
      columns: 2,
      gap: "10px",
      data: sampleData(),
      comType: "TiTextSnippet",
      comConf: { text: "=item.name" },
    });
    await settle();
    const root = tf.el.querySelector(".ti-falls") as HTMLElement;
    expect(root.classList.contains("my-falls-cls")).toBe(true);
    expect(root.style.marginTop).toBe("5px");
    expect(root.style.width).toBe("90%");
    expect(root.style.height).toBe("260px");
    expect(root.classList.contains("has-fixed-height")).toBe(true);

    // 去掉 height 后根高度由瀑布内容撑开
    tf.state.height = undefined;
    await settle();
    expect(root.classList.contains("has-fixed-height")).toBe(false);
    expect(root.style.height).toBe("");
  });

  it("默认 comType/comConf 走 Util.explainObj 渲染，meta 无 scaffold、group 不变、4 个示例可渲染", async () => {
    heightsByIndex = [60, 80];
    const tf = mountComp(TiFalls, {
      data: [{ id: "x", label: "自定义标签" }],
      comType: "TiLabel",
      comConf: { value: "=item.label" },
    });
    await settle();
    expect(tf.el.querySelector(".part-item")?.textContent).toContain("自定义标签");

    expect((TiFallsInfo as any).tags).toBeUndefined();
    expect(TiFallsInfo.group).toBe("html-content");
    expect(TiFallsInfo.race).toBe("VIEW");
    expect(TiFallsInfo.defaultProps).toBe("simple");
    expect(TiFallsInfo.exampleProps!.map((e) => e.name)).toEqual([
      "simple",
      "wall-item",
      "fixed-columns",
      "empty",
    ]);
    expect(TiFallsInfo.exampleModel).toBeTruthy();
  });
});

describe("TiFalls 示例与文档配置 smoke", () => {
  it("4 个 exampleProps（含 comConf 工厂）均能真实挂载渲染且无运行错误", async () => {
    for (const ex of TiFallsInfo.exampleProps!) {
      const conf = typeof ex.comConf === "function" ? ex.comConf() : ex.comConf;
      const t = mountComp(TiFalls, conf);
      await settle();
      const cards = t.el.querySelectorAll(".part-falls-body > .part-item").length;
      if (ex.name === "empty") {
        expect(cards).toBe(0);
        expect(t.el.querySelector(".roadblock")?.textContent).toContain("暂无瀑布卡片");
      } else {
        expect(cards).toBe(ex.comConf && ex.name === "wall-item" ? 12 : ex.name === "fixed-columns" ? 15 : 14);
        expect(t.el.querySelector(".part-falls-body")?.getAttribute("style")).toContain("height");
      }
      cleanups.pop()!();
    }
  });

  it("文档最小配置与精简示例挂载 smoke：JSON 配置与 XML 标签 props 深等对应", async () => {
    const docMinJson = {
      minColumnWidth: "200px",
      gap: "12px",
      data: [
        { id: "a", title: "Alpha" },
        { id: "b", title: "Bravo" },
      ],
      comType: "TiTextSnippet",
      comConf: { text: "=item.title" },
    };
    const t1 = mountComp(TiFalls, docMinJson);
    await settle();
    expect(t1.el.querySelectorAll(".part-item")).toHaveLength(2);
    expect(t1.el.textContent).toContain("Alpha");
    cleanups.pop()!();

    // wall-item 精简配置（JSON 静态字段 + ts wallItem 函数）
    const renderCard = (ctx: any) => ({
      comType: "TiBlock",
      comConf: {
        title: ctx.item.title,
        icon: ctx.item.icon,
        comType: "TiTextSnippet",
        comConf: {
          text: `${ctx.badge} · ${ctx.item.summary}`,
          textStyle: { lineHeight: "1.6", padding: "8px" },
        },
      },
    });
    const t2 = mountComp(TiFalls, {
      minColumnWidth: "240px",
      gap: "m",
      canSelect: true,
      vars: { badge: "推荐" },
      data: [
        { id: "w1", title: "卡片 A", summary: "短摘要。", icon: "fas-leaf" },
        { id: "w2", title: "卡片 B", summary: "更长的一段摘要内容，用来展示卡片高度差异。", icon: "fas-cube" },
      ],
      wallItem: renderCard,
    });
    await settle();
    expect(t2.el.querySelectorAll(".part-item .ti-block")).toHaveLength(2);
    expect(t2.el.textContent).toContain("推荐 · 短摘要。");
  });
});


//-----------------------------------------------------
// 审核回归：固定高度下滚动定位默认作用于根滚动容器而非内容容器
//-----------------------------------------------------
describe("TiFalls review regression: scrollIntoView viewport is root scroller", () => {
  it("scrollIntoViewByIndex 对不可见卡片滚动 .ti-falls 根容器，而不是不滚动的 .part-falls-body", async () => {
    const rows = Array.from({ length: 10 }, (_, i) => ({
      id: `row-${i}`,
      text: `Row ${i}`,
    }));
    const el = document.createElement("div");
    document.body.appendChild(el);
    const app = createApp(TiFalls as any, {
      height: "200px",
      data: rows,
      comType: "TiTextSnippet",
      comConf: { text: "=item.text" },
    });
    installTiComponents(app);
    app.config.warnHandler = () => {};
    const vm: any = app.mount(el);
    cleanups.push(() => {
      app.unmount();
      el.remove();
    });
    await settle();

    const rootEl = el.querySelector(".ti-falls") as HTMLElement;
    const bodyEl = el.querySelector(".part-falls-body") as HTMLElement;
    const targetItem = el.querySelector('.part-item[it-index="8"]') as HTMLElement;
    expect(rootEl).toBeTruthy();
    expect(targetItem).toBeTruthy();

    const makeLocalRect = (top: number, height: number): DOMRect => ({
      x: 0,
      y: top,
      left: 0,
      top,
      right: 300,
      bottom: top + height,
      width: 300,
      height,
      toJSON: () => ({}),
    });
    rootEl.getBoundingClientRect = () => makeLocalRect(0, 200);
    targetItem.getBoundingClientRect = () => makeLocalRect(1500, 50);
    rootEl.scrollTop = 0;
    (rootEl as any).scrollTo = (opts: any) => {
      if (opts && typeof opts.top === "number") {
        rootEl.scrollTop = opts.top;
      }
    };

    vm.scrollIntoViewByIndex(8);
    expect(rootEl.scrollTop).toBeGreaterThan(0);
    expect(bodyEl.scrollTop).toBe(0);
  });
});
