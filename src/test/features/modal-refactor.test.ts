// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick } from "vue";
import { tiPutComponents as putSourceComs } from "../../core/registry-store";
import * as TiPkg from "@site0/tijs";
import {
  fitModalBoxToViewport,
  moveModalBox,
  resizeModalBox,
  toPxLimit,
} from "../../lib/_modal/modal-geometry";
import { makeModalKeep } from "../../lib/_modal/modal-keep";
import { openAppModal } from "../../lib/_modal/lib-app-modal";
import TiAppModal from "../../lib/_modal/TiAppModal.vue";
import { AppModalInitProps } from "../../_type";

const StubBody = defineComponent({
  props: { value: { default: undefined } },
  setup(props) {
    return () => h("div", { class: "stub-modal-body" }, String(props.value ?? "body"));
  },
});

const stubComSet = { ModalTestBody: { name: "ModalTestBody", com: StubBody } as any };
putSourceComs(stubComSet);
if (typeof (TiPkg as any).tiPutComponents === "function") {
  (TiPkg as any).tiPutComponents(stubComSet);
}

function cleanTestStorage() {
  for (const store of [window.sessionStorage, window.localStorage]) {
    const keys: string[] = [];
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i);
      if (k && k.includes("test-modal-")) keys.push(k);
    }
    keys.forEach((k) => store.removeItem(k));
  }
}

function stubModalRect(
  el: HTMLElement,
  base = { left: 100, top: 100, width: 320, height: 240 }
) {
  el.getBoundingClientRect = () => {
    const left = el.style.position === "fixed" && el.style.left ? parseFloat(el.style.left) : base.left;
    const top = el.style.position === "fixed" && el.style.top ? parseFloat(el.style.top) : base.top;
    const width = el.style.width ? parseFloat(el.style.width) : base.width;
    const height = el.style.height ? parseFloat(el.style.height) : base.height;
    return {
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height,
      x: left,
      y: top,
      toJSON: () => ({}),
    } as DOMRect;
  };
}

describe("modal geometry pure functions", () => {
  it("moveModalBox keeps size and clamps position within viewport", () => {
    const start = { left: 100, top: 100, width: 320, height: 240 };
    const moved = moveModalBox(start, 50, 60, { width: 1200, height: 800 });
    expect(moved).toEqual({ left: 150, top: 160, width: 320, height: 240 });

    const clamped = moveModalBox(start, -500, -500, { width: 1200, height: 800 });
    expect(clamped.top).toBe(0);
    // 左侧最多露出 80px 可见
    expect(clamped.left).toBe(80 - 320);
  });

  it("resizeModalBox respects min/max limits and keeps opposite edge anchored", () => {
    const start = { left: 100, top: 100, width: 300, height: 200 };
    const limits = { minWidth: 240, minHeight: 150, maxWidth: 600, maxHeight: 500 };

    const eMove = resizeModalBox(start, "e", 80, 0, limits);
    expect(eMove.width).toBe(380);
    expect(eMove.left).toBe(100);

    // 西边缘左拉超出 minWidth=240 时右边缘固定在 400 不动
    const wClamp = resizeModalBox(start, "w", 150, 0, limits);
    expect(wClamp.width).toBe(240);
    expect(wClamp.left).toBe(160);

    // 西北角同时放大
    const nwGrow = resizeModalBox(start, "nw", -60, -40, limits);
    expect(nwGrow).toEqual({ left: 40, top: 60, width: 360, height: 240 });
  });

  it("toPxLimit and fitModalBoxToViewport handle non-px and offscreen values", () => {
    expect(toPxLimit("240px", 1)).toBe(240);
    expect(toPxLimit(180, 1)).toBe(180);
    expect(toPxLimit("none", Infinity)).toBe(Infinity);
    expect(toPxLimit("", 200)).toBe(200);

    const fitted = fitModalBoxToViewport(
      { left: 5000, top: 5000, width: 800, height: 600 },
      { width: 1000, height: 700 },
      { minWidth: 200, minHeight: 125, maxWidth: 2000, maxHeight: 2000 }
    );
    expect(fitted.left + 80).toBeLessThanOrEqual(1000);
    expect(fitted.top).toBeLessThan(700);
  });
});

describe("makeModalKeep via useKeep", () => {
  beforeEach(() => cleanTestStorage());
  afterEach(() => cleanTestStorage());

  it("saves and loads geometry with session default, removes cleanly", () => {
    const s = makeModalKeep("test-modal-keep-a")!;
    expect(s).toBeDefined();
    expect(s.loadBox()).toBeUndefined();

    s.saveBox({ left: 120.4, top: 80.2, width: 500, height: 400 });
    expect(s.loadBox()).toEqual({ left: 120, top: 80, width: 500, height: 400 });
    expect(s.key).toBe("Ti-AppModal-test-modal-keep-a");

    s.remove();
    expect(s.loadBox()).toBeUndefined();
  });

  it("supports local: prefix through useKeep parsing", () => {
    const s = makeModalKeep("local:test-modal-local-a")!;
    s.saveBox({ left: 10, top: 20, width: 300, height: 200 });
    expect(s.loadBox()).toEqual({ left: 10, top: 20, width: 300, height: 200 });
    // useKeep local: 前缀落到 localStorage
    expect(window.localStorage.getItem("Ti-AppModal-test-modal-local-a")).toContain("300");
    s.remove();
  });
});

describe("TiAppModal mounted move/resize/keepName/icon menu", () => {
  const apps: Array<ReturnType<typeof createApp>> = [];
  const hosts: HTMLElement[] = [];

  beforeEach(() => cleanTestStorage());

  afterEach(() => {
    while (apps.length) apps.pop()!.unmount();
    while (hosts.length) hosts.pop()!.remove();
    cleanTestStorage();
  });

  function mountModal(props: Partial<AppModalInitProps> = {}) {
    const host = document.createElement("div");
    document.body.appendChild(host);
    hosts.push(host);
    const app = createApp(TiAppModal, {
      comType: "ModalTestBody",
      width: "320px",
      height: "240px",
      returnValue: vi.fn(),
      releaseDom: vi.fn(),
      ...props,
    } as AppModalInitProps);
    apps.push(app);
    app.mount(host);
    const modalEl = host.querySelector(".ti-app-modal") as HTMLElement;
    stubModalRect(modalEl);
    return { app, host, modalEl };
  }

  function headerDrag(modalEl: HTMLElement, dx: number, dy: number) {
    const header = modalEl.querySelector(":scope > .ti-block > header") as HTMLElement;
    header.dispatchEvent(
      new MouseEvent("pointerdown", { bubbles: true, clientX: 150, clientY: 110, button: 0 })
    );
    window.dispatchEvent(
      new MouseEvent("pointermove", { bubbles: true, clientX: 150 + dx, clientY: 110 + dy })
    );
    window.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
  }

  it("supports move and resize by default, persists on pointerup when keepName given", async () => {
    const { modalEl } = mountModal({ keepName: "test-modal-m1" });
    await nextTick();

    expect(modalEl.querySelectorAll(".modal-resize-handle").length).toBe(8);
    expect(modalEl.style.position).not.toBe("fixed");

    headerDrag(modalEl, 100, 50);
    await nextTick();
    expect(modalEl.style.position).toBe("fixed");
    expect(modalEl.style.left).toBe("200px");
    expect(modalEl.style.top).toBe("150px");

    // 东边缘向右拉 80px
    const east = modalEl.querySelector('.modal-resize-handle[data-dir="e"]') as HTMLElement;
    east.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, clientX: 520, clientY: 200, button: 0 }));
    window.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: 600, clientY: 200 }));
    window.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
    await nextTick();
    expect(modalEl.style.width).toBe("400px");

    // 第二次打开同名 keepName 自动恢复位置与大小
    const second = mountModal({ keepName: "test-modal-m1" });
    await nextTick();
    expect(second.modalEl.style.position).toBe("fixed");
    expect(second.modalEl.style.left).toBe("200px");
    expect(second.modalEl.style.top).toBe("150px");
    expect(second.modalEl.style.width).toBe("400px");
  });

  it("movable=false blocks header drag; header button/icon areas do not trigger drag", async () => {
    const { modalEl } = mountModal({ movable: false, icon: "zmdi-help" });
    headerDrag(modalEl, 100, 50);
    await nextTick();
    expect(modalEl.style.position).not.toBe("fixed");

    const allow = mountModal({ icon: "zmdi-help" });
    const icon = allow.modalEl.querySelector(".as-icon") as HTMLElement;
    icon.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, clientX: 120, clientY: 115, button: 0 }));
    window.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: 260, clientY: 200 }));
    window.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
    await nextTick();
    expect(allow.modalEl.style.position).not.toBe("fixed");
  });

  it("icon hover shows reset menu, resets geometry and clears keep record; no icon no menu", async () => {
    const { modalEl } = mountModal({ icon: "zmdi-help", keepName: "test-modal-reset" });
    await nextTick();

    headerDrag(modalEl, 120, 60);
    await nextTick();
    expect(modalEl.style.position).toBe("fixed");
    expect(window.sessionStorage.getItem("Ti-AppModal-test-modal-reset")).toBeTruthy();

    // hover 左上角图标弹出菜单
    const icon = modalEl.querySelector(".as-icon") as HTMLElement;
    icon.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
    await nextTick();
    const menu = modalEl.querySelector(".modal-icon-menu") as HTMLElement;
    expect(menu).toBeTruthy();
    expect(menu.textContent).toContain("Reset position and size");

    // 点击重置：恢复 props 初始布局与宽高，清除存储记录
    (menu.querySelector(".modal-icon-menu-item") as HTMLElement).dispatchEvent(
      new MouseEvent("click", { bubbles: true })
    );
    await nextTick();
    expect(modalEl.querySelector(".modal-icon-menu")).toBeNull();
    expect(modalEl.style.position).not.toBe("fixed");
    expect(modalEl.style.left).not.toBe("220px");
    expect(modalEl.style.width).toBe("320px");
    expect(window.sessionStorage.getItem("Ti-AppModal-test-modal-reset")).toBeNull();

    // 无图标弹窗不显示菜单
    const noIcon = mountModal({ title: "No icon here" });
    await nextTick();
    const hEl = noIcon.modalEl.querySelector("header") as HTMLElement;
    hEl.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
    await nextTick();
    expect(noIcon.modalEl.querySelector(".modal-icon-menu")).toBeNull();
  });

  it("openAppModal resolves once on close and invokes onClose callbacks once", async () => {
    const onCloseSpy = vi.fn();
    const result = await openAppModal({
      comType: "ModalTestBody",
      title: "Test close",
      icon: "zmdi-help",
      result: { ok: 42 },
      appear: (api) => {
        api.onClose(onCloseSpy);
        setTimeout(() => {
          api.close(true);
          api.close(true); // 重复关闭应幂等忽略
        }, 10);
      },
    });

    expect(result).toEqual({ ok: 42 });
    expect(onCloseSpy).toHaveBeenCalledTimes(1);
    // 500ms 离场后才 releaseDom，稍候确认 DOM 清理完成
    await new Promise((r) => setTimeout(r, 650));
    expect(document.querySelector(".app-modal-wrapper")).toBeNull();
  });
});

describe("modal viewport edge radius and docked-edge resize rules", () => {
  const apps: Array<ReturnType<typeof createApp>> = [];
  const hosts: HTMLElement[] = [];

  beforeEach(() => cleanTestStorage());
  afterEach(() => {
    while (apps.length) apps.pop()!.unmount();
    while (hosts.length) hosts.pop()!.remove();
    cleanTestStorage();
  });

  it("pure helpers compute touched edges, corner dock mapping and allowed resize dirs", async () => {
    const {
      canResizeInDir,
      getInitialPositionEdges,
      getTouchedEdgesFromBox,
    } = await import("../../lib/_modal/modal-geometry");

    const vp = { width: 1000, height: 800 };
    expect(getTouchedEdgesFromBox({ left: 0, top: 100, width: 300, height: 200 }, vp)).toEqual({
      left: true,
      top: false,
      right: false,
      bottom: false,
    });
    expect(getInitialPositionEdges("left-top")).toEqual({
      left: true,
      top: true,
      right: false,
      bottom: false,
    });
    expect(getInitialPositionEdges("center")).toEqual({
      left: false,
      top: false,
      right: false,
      bottom: false,
    });

    const leftEdges = { left: true, right: false, top: false, bottom: false };
    for (const d of ["w", "nw", "sw"] as const) {
      expect(canResizeInDir(d, leftEdges)).toBe(false);
    }
    for (const d of ["e", "n", "s", "ne", "se"] as const) {
      expect(canResizeInDir(d, leftEdges)).toBe(true);
    }
  });

  function mountEdgeModal(props: Partial<AppModalInitProps>, baseRect: { left: number; top: number; width: number; height: number }) {
    const host = document.createElement("div");
    document.body.appendChild(host);
    hosts.push(host);
    const app = createApp(TiAppModal, {
      comType: "ModalTestBody",
      width: "320px",
      height: "240px",
      returnValue: vi.fn(),
      releaseDom: vi.fn(),
      ...props,
    } as AppModalInitProps);
    apps.push(app);
    app.mount(host);
    const modalEl = host.querySelector(".ti-app-modal") as HTMLElement;
    stubModalRect(modalEl, baseRect);
    return { modalEl };
  }

  function dragHeader(modalEl: HTMLElement, fromX: number, fromY: number, dx: number, dy: number) {
    const header = modalEl.querySelector(":scope > .ti-block > header") as HTMLElement;
    header.dispatchEvent(
      new MouseEvent("pointerdown", { bubbles: true, clientX: fromX, clientY: fromY, button: 0 })
    );
    window.dispatchEvent(
      new MouseEvent("pointermove", { bubbles: true, clientX: fromX + dx, clientY: fromY + dy })
    );
    window.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
  }

  it("position='left' hides left corner radius and west handles; dragging away restores them", async () => {
    const { modalEl } = mountEdgeModal({ position: "left" }, { left: 0, top: 200, width: 320, height: 240 });
    await nextTick();
    await nextTick();

    expect(modalEl.style.getPropertyValue("--ti-modal-r-tl")).toBe("0px");
    expect(modalEl.style.getPropertyValue("--ti-modal-r-bl")).toBe("0px");
    expect(modalEl.style.getPropertyValue("--ti-modal-r-tr")).toContain("var(--ti-measure-r-b)");
    expect(modalEl.style.getPropertyValue("--ti-modal-r-br")).toContain("var(--ti-measure-r-b)");

    const disabled = Array.from(modalEl.querySelectorAll(".modal-resize-handle.is-disabled")).map(
      (el) => (el as HTMLElement).dataset.dir
    );
    expect(disabled.sort()).toEqual(["nw", "sw", "w"]);

    // 从左边缘拖离（left 0 -> 200）
    dragHeader(modalEl, 150, 210, 200, 30);
    await nextTick();
    expect(modalEl.style.left).toBe("200px");
    expect(modalEl.querySelectorAll(".modal-resize-handle.is-disabled").length).toBe(0);
    expect(modalEl.style.getPropertyValue("--ti-modal-r-tl")).toContain("var(--ti-measure-r-b)");
    expect(modalEl.style.getPropertyValue("--ti-modal-r-bl")).toContain("var(--ti-measure-r-b)");
  });

  it("dragging into viewport corner removes all touching corners radius and disables adjacent handles", async () => {
    const { modalEl } = mountEdgeModal({ position: "center" }, { left: 100, top: 100, width: 320, height: 240 });
    await nextTick();
    await nextTick();

    // 初始居中：四角均有圆角、8 个句柄可用
    expect(modalEl.style.getPropertyValue("--ti-modal-r-tl")).toContain("var(--ti-measure-r-b)");
    expect(modalEl.querySelectorAll(".modal-resize-handle.is-disabled").length).toBe(0);

    // 拖到左上角贴边：left=0, top=0
    dragHeader(modalEl, 150, 110, -100, -100);
    await nextTick();
    expect(modalEl.style.left).toBe("0px");
    expect(modalEl.style.top).toBe("0px");
    expect(modalEl.style.getPropertyValue("--ti-modal-r-tl")).toBe("0px");
    expect(modalEl.style.getPropertyValue("--ti-modal-r-tr")).toBe("0px");
    expect(modalEl.style.getPropertyValue("--ti-modal-r-bl")).toBe("0px");
    expect(modalEl.style.getPropertyValue("--ti-modal-r-br")).toContain("var(--ti-measure-r-b)");

    const disabled = Array.from(modalEl.querySelectorAll(".modal-resize-handle.is-disabled")).map(
      (el) => (el as HTMLElement).dataset.dir
    );
    expect(disabled.sort()).toEqual(["n", "ne", "nw", "sw", "w"]);

    // 贴边句柄即便派发 pointerdown 也不会启动 resize
    const west = modalEl.querySelector('.modal-resize-handle[data-dir="w"]') as HTMLElement;
    west.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, clientX: 0, clientY: 120, button: 0 }));
    window.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: 80, clientY: 120 }));
    window.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
    await nextTick();
    expect(modalEl.style.width).toBe("320px");
    expect(modalEl.style.left).toBe("0px");
  });
});

describe("modal edge snap preview and snap-on-release", () => {
  it("snapModalBox snaps move within threshold on any edge/corner and resize only on dragged edge", async () => {
    const { snapModalBox } = await import("../../lib/_modal/modal-geometry");
    const vp = { width: 1000, height: 800 };

    const nearLeft = snapModalBox({ left: 7, top: 100, width: 300, height: 200 }, vp);
    expect(nearLeft.hasSnap).toBe(true);
    expect(nearLeft.box).toEqual({ left: 0, top: 100, width: 300, height: 200 });

    const nearTopRight = snapModalBox({ left: 694, top: -6, width: 300, height: 200 }, vp);
    expect(nearTopRight.snapped).toEqual({ left: false, right: true, top: true, bottom: false });
    expect(nearTopRight.box).toEqual({ left: 700, top: 0, width: 300, height: 200 });

    const farAway = snapModalBox({ left: 30, top: 100, width: 300, height: 200 }, vp);
    expect(farAway.hasSnap).toBe(false);

    // resize 'w' 只吸附左边、保持右锚点 300 不动调整宽度
    const rW = snapModalBox({ left: 5, top: 100, width: 295, height: 200 }, vp, { resizeDir: "w" });
    expect(rW.box).toEqual({ left: 0, top: 100, width: 300, height: 200 });

    // resize 's' 只吸附底边、top 不动调整高度
    const rS = snapModalBox({ left: 100, top: 590, width: 300, height: 206 }, vp, { resizeDir: "s" });
    expect(rS.box).toEqual({ left: 100, top: 590, width: 300, height: 210 });

    // resize 'w' 即使右边缘靠近视口右边也不吸附右边缘
    const rOnlyW = snapModalBox({ left: 5, top: 100, width: 991, height: 200 }, vp, { resizeDir: "w" });
    expect(rOnlyW.snapped.right).toBe(false);
  });

  it("mounted modal shows bright preview near edge and snaps on pointerup", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const app = createApp(TiAppModal, {
      comType: "ModalTestBody",
      width: "320px",
      height: "240px",
      position: "center",
      returnValue: vi.fn(),
      releaseDom: vi.fn(),
    } as AppModalInitProps);
    app.mount(host);
    const modalEl = host.querySelector(".ti-app-modal") as HTMLElement;
    stubModalRect(modalEl, { left: 100, top: 100, width: 320, height: 240 });
    await nextTick();

    const header = modalEl.querySelector(":scope > .ti-block > header") as HTMLElement;
    header.dispatchEvent(
      new MouseEvent("pointerdown", { bubbles: true, clientX: 150, clientY: 110, button: 0 })
    );
    // 拖到 left = 100 - 94 = 6（距左边缘 6px，在 10px 阈值内）
    window.dispatchEvent(
      new MouseEvent("pointermove", { bubbles: true, clientX: 150 - 94, clientY: 110, button: 0 })
    );
    await nextTick();

    const preview = host.querySelector(".modal-snap-preview") as HTMLElement;
    expect(preview).toBeTruthy();
    expect(preview.style.left).toBe("0px");
    expect(modalEl.style.left).toBe("6px"); // 松手前弹窗跟随鼠标，亮块显示吸附目标

    window.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
    await nextTick();

    expect(host.querySelector(".modal-snap-preview")).toBeNull();
    expect(modalEl.style.left).toBe("0px");
    expect(modalEl.style.getPropertyValue("--ti-modal-r-tl")).toBe("0px");

    app.unmount();
    host.remove();
  });
});
