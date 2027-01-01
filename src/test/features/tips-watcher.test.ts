// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Alg, Dom } from "../../core";
import { TipBoxProps, TipInstance } from "../../lib/_tipbox/lib-tip-types";
import { useTipsWatcher } from "../../lib/_tipbox/use-app-tips";
import { eraseTip } from "../../lib/_tipbox/use-tip-box";

function mockRect(el: HTMLElement, left: number, top: number, width: number, height: number) {
  vi.spyOn(el, "getBoundingClientRect").mockReturnValue({
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
    toJSON: () => ({}),
  } as DOMRect);
}

function dispatchOver(el: HTMLElement, x: number, y: number) {
  el.dispatchEvent(new MouseEvent("mouseover", { bubbles: true, clientX: x, clientY: y }));
}

function makeFakeTip(
  api: ReturnType<typeof useTipsWatcher>["api"],
  target: HTMLElement,
  tip: TipBoxProps
): TipInstance {
  const boxEl = document.createElement("div");
  boxEl.className = "ti-tipbox";
  document.body.appendChild(boxEl);
  return {
    id: Alg.genSnowQ(8, "TIP-"),
    _api: api,
    app: { unmount: vi.fn() } as any,
    tip,
    box: {
      hasPoint: (p: { x: number; y: number }) =>
        p.x >= 200 && p.x <= 260 && p.y >= 200 && p.y <= 240,
    } as any,
    ref: {
      hasPoint: (p: { x: number; y: number }) =>
        p.x >= 0 && p.x <= 50 && p.y >= 0 && p.y <= 50,
    } as any,
    conTransform: "translateY(10px)",
    tr_du: 100,
    $target: target,
    $tipbox: boxEl,
    $tipcon: boxEl,
  } as unknown as TipInstance;
}

describe("useTipsWatcher delay and safe-zone timer behavior", () => {
  let body: HTMLElement;
  let drawFake: ReturnType<typeof vi.fn>;
  let eraseSpy: ReturnType<typeof vi.fn>;
  let watcher: ReturnType<typeof useTipsWatcher>;

  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = "";
    body = document.body;
    drawFake = vi.fn();
    eraseSpy = vi.fn();
    drawFake.mockImplementation((api: any, tip: TipBoxProps, target: HTMLElement) =>
      makeFakeTip(api, target, tip)
    );
    // erase 用真实实例表移除 + 假 DOM 记录，模拟真实擦除对实例表的摘除
    eraseSpy.mockImplementation((inst: TipInstance) => {
      watcher.api.removeInstance(inst);
    });
    watcher = useTipsWatcher({ draw: drawFake as any, erase: eraseSpy as any });
    watcher.watchDocumentForTips(body);
    watcher.watchDocumentForTips(body); // 重复启动同一 body 不叠加监听
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("explicit numeric string data-tip-delay is honored instead of forced 800", () => {
    const el = document.createElement("div");
    el.setAttribute("data-tip", "hello");
    el.setAttribute("data-tip-delay", "50");
    body.appendChild(el);
    mockRect(el, 0, 0, 50, 50);

    dispatchOver(el, 10, 10);
    vi.advanceTimersByTime(40);
    expect(drawFake).not.toHaveBeenCalled();
    vi.advanceTimersByTime(15);
    expect(drawFake).toHaveBeenCalledTimes(1);
    expect(watcher.api._instances.size).toBe(1);
  });

  it("default delay 800ms; modifier default 0ms; explicit numeric delay wins over modifier", () => {
    const plain = document.createElement("div");
    plain.setAttribute("data-tip", "plain");
    body.appendChild(plain);
    mockRect(plain, 0, 0, 50, 50);
    dispatchOver(plain, 10, 10);
    vi.advanceTimersByTime(799);
    expect(drawFake).not.toHaveBeenCalled();
    vi.advanceTimersByTime(2);
    expect(drawFake).toHaveBeenCalledTimes(1);

    const modTip = document.createElement("div");
    modTip.setAttribute("data-tip", "ctrl");
    modTip.setAttribute("data-tip-modifier", "CTRL");
    body.appendChild(modTip);
    mockRect(modTip, 100, 0, 50, 50);

    // 未按 CTRL 不弹
    dispatchOver(modTip, 120, 10);
    vi.advanceTimersByTime(1000);
    expect(drawFake).toHaveBeenCalledTimes(1);

    // 按 CTRL 且指定显式 delay=50：按显式 50ms 显示
    modTip.setAttribute("data-tip-delay", "50");
    const ev = new MouseEvent("mouseover", { bubbles: true, clientX: 120, clientY: 10, ctrlKey: true });
    modTip.dispatchEvent(ev);
    vi.advanceTimersByTime(49);
    expect(drawFake).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(2);
    expect(drawFake).toHaveBeenCalledTimes(2);
  });

  it("moving back into safe zone cancels scheduled erase; leaving for 300ms erases once", () => {
    const el = document.createElement("div");
    el.setAttribute("data-tip", "stay");
    body.appendChild(el);
    mockRect(el, 0, 0, 50, 50);

    dispatchOver(el, 10, 10);
    vi.advanceTimersByTime(810);
    expect(watcher.api._instances.size).toBe(1);

    // 移到安全区外触发 300ms 擦除倒计时，150ms 后回到 ref 矩形内取消
    dispatchOver(body, 150, 150);
    vi.advanceTimersByTime(150);
    dispatchOver(el, 20, 20);
    vi.advanceTimersByTime(500);
    expect(eraseSpy).not.toHaveBeenCalled();
    expect(watcher.api._instances.size).toBe(1);

    // 再次离开安全区超过 300ms -> 擦除一次，且目标上的 __tip_obj 不被 watcher 重复绘制
    dispatchOver(body, 150, 150);
    vi.advanceTimersByTime(320);
    expect(eraseSpy).toHaveBeenCalledTimes(1);
    expect(watcher.api._instances.size).toBe(0);
  });
});

describe("eraseTip real DOM cleanup", () => {
  it("is idempotent, plays transition (no immediate display:none) and unmounts once", () => {
    vi.useFakeTimers();
    const api = {
      removeInstance: vi.fn(),
    } as any;
    const target = document.createElement("div");
    const boxEl = document.createElement("div");
    document.body.appendChild(target);
    document.body.appendChild(boxEl);
    const unmount = vi.fn();
    const inst = {
      id: "TIP-test-1",
      _api: api,
      app: { unmount },
      tr_du: 120,
      conTransform: "translateY(10px)",
      $target: target,
      $tipbox: boxEl,
    } as unknown as TipInstance;
    (target as any).__tip_obj = inst;

    eraseTip(inst);
    eraseTip(inst);

    expect(api.removeInstance).toHaveBeenCalledTimes(1);
    expect((target as any).__tip_obj).toBeUndefined();
    expect(boxEl.isConnected).toBe(true);
    expect(boxEl.style.display).not.toBe("none");
    expect(boxEl.getAttribute("data-erasing")).toBe("1");
    expect(boxEl.style.opacity).toBe("0");

    vi.advanceTimersByTime(130);
    expect(unmount).toHaveBeenCalledTimes(1);
    expect(boxEl.isConnected).toBe(false);
    vi.useRealTimers();
  });
});

describe("useTipsApi loadTipFromElement ::id reference resolution", () => {
  it("resolves registered ::id props, and returns undefined for removed/unregistered ids", async () => {
    const { useTipsApi } = await import("../../lib/_tipbox/use-tips-api");
    const api = useTipsApi();
    const el = document.createElement("span");
    document.body.appendChild(el);

    const id = api.addTip({ content: "registered content", type: "warn", width: "200px" });
    el.setAttribute("data-tip", `::${id}`);
    const loaded = api.loadTipFromElement(el);
    expect(loaded?.content).toBe("registered content");
    expect(loaded?.type).toBe("warn");
    expect(loaded?.width).toBe("200px");

    api.removeTip(id);
    expect(api.loadTipFromElement(el)).toBeUndefined();

    el.setAttribute("data-tip", "::999999");
    expect(api.loadTipFromElement(el)).toBeUndefined();

    el.setAttribute("data-tip", "plain text");
    expect(api.loadTipFromElement(el)?.content).toBe("plain text");
    el.remove();
  });
});
