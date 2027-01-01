// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick } from "vue";
import { tiPutComponents } from "../../core/registry-store";
import { openToast, Toast } from "../../lib/_toast/lib-app-toast";
import { useToastApi } from "../../lib/_toast/ti-toast-api";
import { ToastBoxProps } from "../../lib/_toast/ti-toast-types";

// 为 ToastCom 计算属性准备一个轻量 TiLabel 桩件，避免依赖全量组件注册
const StubLabel = defineComponent({
  props: { text: { type: String, default: "" }, value: { default: undefined } },
  setup(props) {
    return () => h("span", { class: "stub-label" }, props.text || String(props.value ?? ""));
  },
});

tiPutComponents({
  TiLabel: { name: "TiLabel", com: StubLabel } as any,
});

async function withTimeout<T>(p: Promise<T>, ms = 2000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      p,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("toast test timeout")), ms);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

describe("toast refactored lifecycle and timers", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function makeApi(overrides: Partial<ToastBoxProps> = {}) {
    const releaseDom = vi.fn();
    const props: ToastBoxProps = {
      content: "hi",
      duration: 5,
      tranSpeed: "normal",
      type: "warn",
      position: "top",
      releaseDom,
      ...overrides,
    };
    const api = useToastApi(props);
    return { api, releaseDom };
  }

  it("auto close fires once after duration and releases after CSS exit duration", () => {
    vi.useFakeTimers();
    const { api, releaseDom } = makeApi({ duration: 5, tranSpeed: "normal" });
    api.deferCloseToast();

    vi.advanceTimersByTime(4999);
    expect(api.isDead.value).toBe(false);
    vi.advanceTimersByTime(2);
    expect(api.isDead.value).toBe(true);
    expect(releaseDom).not.toHaveBeenCalled();

    // normal 退场 500ms（实现给 530ms 余量），期间重复 close 不会重复调度 release
    api.closeToast(true);
    vi.advanceTimersByTime(560);
    expect(releaseDom).toHaveBeenCalledTimes(1);
  });

  it("pin pauses pending auto-close and unpin starts a fresh full countdown without stale timers", () => {
    vi.useFakeTimers();
    const { api, releaseDom } = makeApi({ duration: 5, tranSpeed: "fast" });

    api.deferCloseToast();
    vi.advanceTimersByTime(4000);
    // pin 后即使超过原 duration 也不会关闭
    api.setPined(true);
    vi.advanceTimersByTime(10000);
    expect(api.isDead.value).toBe(false);
    expect(releaseDom).not.toHaveBeenCalled();

    // unpin 后重新获得完整 duration 倒计时（且只有一个倒计时）
    api.setPined(false);
    vi.advanceTimersByTime(4999);
    expect(api.isDead.value).toBe(false);
    vi.advanceTimersByTime(1);
    expect(api.isDead.value).toBe(true);
    vi.advanceTimersByTime(500);
    expect(releaseDom).toHaveBeenCalledTimes(1);
  });

  it("closeToast respects pin unless forced, and closeToast(true) force closes", () => {
    vi.useFakeTimers();
    const { api, releaseDom } = makeApi({ duration: 10, tranSpeed: "slow" });
    api.setPined(true);
    api.closeToast();
    expect(api.isDead.value).toBe(false);

    api.closeToast(true);
    expect(api.isDead.value).toBe(true);
    vi.advanceTimersByTime(900);
    expect(releaseDom).toHaveBeenCalledTimes(1);
  });

  it("openToast and Toast resolve after close and clean empty position containers", async () => {
    vi.useFakeTimers();
    const p = openToast({ content: "hello world", duration: 1, tranSpeed: "fast", position: "top" });
    await vi.advanceTimersByTimeAsync(20);
    await nextTick();

    const con = document.querySelector(".ti-toast-gasket > .toast-con.at-top");
    expect(con).not.toBeNull();
    expect(con!.querySelectorAll(".toast-item").length).toBe(1);

    let resolved = false;
    p.then(() => {
      resolved = true;
    });

    // 1s 后自动关闭（isDead），再等 fast 退场 ~330ms 后 releaseDom resolve
    await vi.advanceTimersByTimeAsync(1000);
    await vi.advanceTimersByTimeAsync(100);
    expect(resolved).toBe(false);
    await vi.advanceTimersByTimeAsync(300);
    expect(resolved).toBe(true);
    await expect(withTimeout(p)).resolves.toBeUndefined();

    // 空容器已回收，gasket 保留
    expect(document.querySelector(".ti-toast-gasket > .toast-con.at-top")).toBeNull();
    expect(document.querySelector(".ti-toast-gasket")).not.toBeNull();
  });

  it("Toast(content, setup) also resolves cleanly", async () => {
    vi.useFakeTimers();
    const p = Toast("short", { duration: 0.5, tranSpeed: "fast" });
    await vi.advanceTimersByTimeAsync(500 + 400);
    await expect(withTimeout(p)).resolves.toBeUndefined();
  });
});
