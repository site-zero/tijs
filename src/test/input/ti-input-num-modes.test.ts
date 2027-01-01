// @vitest-environment happy-dom
import { createApp, h, nextTick, reactive, type App } from "vue";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import TiInputNum from "../../lib/input/num/TiInputNum.vue";
import { TiInputNumMeta } from "../../lib/input/num/ti-input-num-meta";
import type { InputNumProps } from "../../lib/input/num/ti-input-num-types";

beforeAll(() => {
  (globalThis as any).Document = (document as any).constructor;
  (globalThis as any).Window = (window as any).constructor;
  Object.defineProperty(document.documentElement, "clientWidth", {
    value: 1024,
    configurable: true,
  });
  Object.defineProperty(document.documentElement, "clientHeight", {
    value: 768,
    configurable: true,
  });
  if (!(globalThis as any).ResizeObserver) {
    (globalThis as any).ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

async function flush(n = 5) {
  for (let i = 0; i < n; i++) {
    await nextTick();
    await Promise.resolve();
  }
  await new Promise((r) => setTimeout(r, 0));
}

function click(el: Element) {
  el.dispatchEvent(
    new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })
  );
}

const cleanups: Array<() => void> = [];
afterEach(() => {
  while (cleanups.length) cleanups.pop()!();
});

function mountNum(props: Partial<InputNumProps> = {}, vModel = true) {
  const changes: Array<number | string | null> = [];
  const state = reactive<Record<string, any>>({ ...props });
  const root = document.createElement("div");
  document.body.appendChild(root);
  const app: App = createApp({
    render: () =>
      h(TiInputNum, {
        ...state,
        onChange: (val: number | string | null) => {
          changes.push(val);
          if (vModel) {
            state.value = val;
          }
        },
      }),
  });
  app.mount(root);
  cleanups.push(() => {
    app.unmount();
    root.remove();
  });
  const query = <T extends Element = Element>(sel: string): T => {
    const el = root.querySelector<T>(sel);
    if (!el) throw new Error(`not found: ${sel}`);
    return el;
  };
  const input = () => query<HTMLInputElement>("input.part-input");
  return { root, state, changes, query, input };
}

describe("TiInputNum 三种录入模式", () => {
  it("默认普通 input 模式：无步进按钮与滑杆，保持原有格式化/夹取提交", async () => {
    const m = mountNum({ value: 10, minValue: 0, maxValue: 50 });
    await flush();
    expect(m.root.querySelector(".ti-input-num.mode-input")).toBeTruthy();
    expect(m.root.querySelector(".part-spin")).toBeNull();
    expect(m.root.querySelector(".part-slider")).toBeNull();
    expect(m.input().value).toBe("10");

    m.input().value = "88";
    m.input().dispatchEvent(new Event("change", { bubbles: true }));
    await flush(8);
    expect(m.changes).toEqual([50]);
    expect(m.input().value).toBe("50");
  });

  it("spin 模式：右侧上下按钮按 step 步进、遵守 min/max 且同值不重复 emit", async () => {
    const m = mountNum({
      value: 10,
      mode: "spin",
      step: 5,
      minValue: 0,
      maxValue: 20,
    });
    await flush();
    expect(m.root.querySelector(".ti-input-num.mode-spin")).toBeTruthy();
    const up = m.query(".part-spin .part-step.is-up");
    const down = m.query(".part-spin .part-step.is-down");

    click(up);
    click(up);
    await flush(8);
    expect(m.changes).toEqual([15, 20]);
    expect(m.input().value).toBe("20");

    // 已达 maxValue，再点向上不发 change
    click(up);
    await flush(8);
    expect(m.changes).toEqual([15, 20]);

    click(down);
    click(down);
    click(down);
    click(down);
    await flush(8);
    expect(m.changes).toEqual([15, 20, 15, 10, 5, 0]);
    expect(m.input().value).toBe("0");
  });

  it("spin 模式：小数步长消除浮点长尾，支持方向键步进，readonly 不动作", async () => {
    const m = mountNum({ value: 0.1, mode: "spin", step: 0.1 });
    await flush();
    m.root.querySelector<HTMLElement>(".ti-input-num")!.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true })
    );
    await flush(8);
    expect(m.changes).toEqual([0.2]);
    expect(m.input().value).toBe("0.2");

    const ro = mountNum({ value: 10, mode: "spin", step: 2, readonly: true });
    await flush();
    const up = ro.query<HTMLButtonElement>(".part-step.is-up");
    expect(up.disabled).toBe(true);
    click(up);
    ro.root.querySelector<HTMLElement>(".ti-input-num")!.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })
    );
    await flush(8);
    expect(ro.changes).toEqual([]);
  });

  it("纵向 slider 默认不显示，聚焦后出现并按 sliderHeight/范围/步长提交", async () => {
    const m = mountNum({
      value: 40,
      mode: "slider",
      minValue: 0,
      maxValue: 200,
      step: 10,
      sliderHeight: 160,
    });
    await flush();
    expect(m.root.querySelector("input.part-slider")).toBeNull();
    m.input().dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await flush();
    const sl = m.query<HTMLInputElement>("input.part-slider[type='range']");
    expect(sl).toBeTruthy();
    expect(sl.min).toBe("0");
    expect(sl.max).toBe("200");
    expect(sl.step).toBe("10");
    expect(sl.style.height).toBe("160px");
    expect(sl.value).toBe("40");

    sl.value = "90";
    sl.dispatchEvent(new Event("input", { bubbles: true }));
    await flush(8);
    expect(m.changes).toEqual([90]);
    expect(m.input().value).toBe("90");
    expect(sl.value).toBe("90");

    // 支持字符串 CSS 高度
    const m2 = mountNum({ value: 1, mode: "slider", sliderHeight: "8rem" });
    await flush();
    m2.input().dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await flush();
    expect(m2.query<HTMLInputElement>("input.part-slider").style.height).toBe(
      "8rem"
    );
  });

  it("spin 首尾模式（stepPlacement='ends'）：左减右加按钮渲染在 #head/#tail 并按 step 步进", async () => {
    const m = mountNum({
      value: 50,
      mode: "spin",
      stepPlacement: "ends",
      step: 10,
      minValue: 0,
      maxValue: 100,
    });
    await flush();
    expect(m.root.querySelector(".part-spin")).toBeNull();
    const dec = m.query<HTMLButtonElement>(".part-step-btn.is-dec");
    const inc = m.query<HTMLButtonElement>(".part-step-btn.is-inc");
    expect(dec.classList.contains("is-dec")).toBe(true);
    // head 插槽中的减按钮在 DOM 中位于输入框之前，加按钮在之后
    const children = Array.from(
      m.query(".ti-input-num > .part-main").children
    );
    const decIdx = children.indexOf(dec);
    const incIdx = children.indexOf(inc);
    expect(decIdx).toBeGreaterThanOrEqual(0);
    expect(incIdx).toBeGreaterThan(decIdx);

    click(inc);
    click(inc);
    click(dec);
    await flush(8);
    expect(m.changes).toEqual([60, 70, 60]);
    expect(m.input().value).toBe("60");

    const ro = mountNum({ value: 10, mode: "spin", stepPlacement: "ends", readonly: true });
    await flush();
    expect(ro.query<HTMLButtonElement>(".part-step-btn.is-dec").disabled).toBe(true);
    expect(ro.query<HTMLButtonElement>(".part-step-btn.is-inc").disabled).toBe(true);
    click(ro.query(".part-step-btn.is-inc"));
    await flush(8);
    expect(ro.changes).toEqual([]);
  });

  it("横向滑杆（sliderOrientation='horizontal'）：不内联纵向高度、提交 range input 数值", async () => {
    const m = mountNum({
      value: 30,
      mode: "slider",
      sliderOrientation: "horizontal",
      minValue: 0,
      maxValue: 100,
      step: 2,
      sliderHeight: 180,
    });
    await flush();
    expect(m.root.querySelector(".ti-input-num.mode-slider.is-horizontal")).toBeTruthy();
    expect(m.root.querySelector(".ti-input-num.is-vertical")).toBeNull();
    const sl = m.query<HTMLInputElement>("input.part-slider[type='range']");
    expect(sl.style.height).toBe("");
    sl.value = "72";
    sl.dispatchEvent(new Event("input", { bubbles: true }));
    await flush(8);
    expect(m.changes).toEqual([72]);
    expect(m.input().value).toBe("72");
  });

  it("滑杆轨道带已滑过进度图层，--fill-p 按当前值在 [min,max] 中的比例计算并随拖动更新", async () => {
    const m = mountNum({
      value: 25,
      mode: "slider",
      sliderOrientation: "horizontal",
      minValue: 0,
      maxValue: 200,
    });
    await flush();
    const range = m.root.querySelector(".part-range") as HTMLElement;
    const fill = m.root.querySelector(".part-track-fill") as HTMLElement;
    expect(fill).toBeTruthy();
    expect(Number(range.style.getPropertyValue("--fill-p"))).toBeCloseTo(0.125);

    const sl = m.query<HTMLInputElement>("input.part-slider[type='range']");
    sl.value = "150";
    sl.dispatchEvent(new Event("input", { bubbles: true }));
    await flush(8);
    expect(Number(range.style.getPropertyValue("--fill-p"))).toBeCloseTo(0.75);

    // 纵向滑杆同样渲染进度图层
    const v = mountNum({ value: 80, mode: "slider", minValue: 0, maxValue: 100 });
    await flush();
    v.input().dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await flush();
    const vRange = v.root.querySelector(".part-range") as HTMLElement;
    expect(vRange.querySelector(".part-track-fill")).toBeTruthy();
    expect(Number(vRange.style.getPropertyValue("--fill-p"))).toBeCloseTo(0.8);
  });

  it("支持 BoxAspectProps 外观字段并在 focusin/focusout 时切换 is-focused 状态类", async () => {
    const m = mountNum({
      value: 12,
      boxFontSize: "b",
      boxPadding: "s",
      boxRadius: "none",
      align: "center",
      inputStyle: { letterSpacing: "1px" },
      mainBodyStyle: { marginTop: "2px" },
      partMainStyle: { marginLeft: "3px" },
      hideBorder: true,
      flexAuto: false,
    });
    await flush();
    const root = m.query<HTMLElement>(".ti-input-num");
    expect(root.style.getPropertyValue("--box-fontsz").trim()).toBe("var(--ti-fontsz-b)");
    expect(root.style.getPropertyValue("--box-padding").trim()).toBe("var(--ti-box-pad-s)");
    expect(root.style.getPropertyValue("--box-radius").trim()).toBe("var(--ti-measure-r-none)");
    expect(root.style.getPropertyValue("--box-align").trim()).toBe("center");
    expect(root.classList.contains("flex-auto")).toBe(false);
    expect(root.classList.contains("hide-border")).toBe(true);
    const pm = m.query<HTMLElement>(".part-main");
    expect(pm.style.marginTop).toBe("2px");
    expect(pm.style.marginLeft).toBe("3px");
    expect(pm.style.border).toContain("0px");
    expect(m.input().style.letterSpacing).toBe("1px");

    expect(root.classList.contains("is-focused")).toBe(false);
    m.input().dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await flush();
    expect(root.classList.contains("is-focused")).toBe(true);
    root.dispatchEvent(
      new FocusEvent("focusout", { bubbles: true, relatedTarget: document.body })
    );
    await flush();
    expect(root.classList.contains("is-focused")).toBe(false);
  });

  it("spinLeft 左侧步进只渲染一组 is-left 按钮、位于输入框左侧并按 step 步进", async () => {
    const m = mountNum({
      value: 10,
      mode: "spin",
      stepPlacement: "left",
      step: 5,
      minValue: 0,
      maxValue: 100,
    });
    await flush();
    const spins = m.root.querySelectorAll(".part-spin");
    expect(spins).toHaveLength(1);
    const spin = spins[0] as HTMLElement;
    expect(spin.classList.contains("is-left")).toBe(true);
    expect(m.query(".part-main").firstElementChild).toBe(spin);
    click(m.query(".part-spin .part-step.is-up"));
    await flush(8);
    expect(m.changes).toEqual([15]);
    expect(m.input().value).toBe("15");
  });

  it("纵向滑杆：按窗口位置自动停靠上沿或下沿，焦点进入滑杆不关闭，失焦/Escape 关闭", async () => {
    const winH = window.innerHeight || 768;
    // 上半屏 → 上沿对齐 (top = box.top)
    const topCase = mountNum({ value: 20, mode: "slider", sliderHeight: 100 });
    await flush();
    (topCase.root.querySelector(".ti-input-num") as HTMLElement).getBoundingClientRect = () =>
      ({ left: 100, right: 220, top: 40, bottom: 76, width: 120, height: 36, x: 100, y: 40, toJSON: () => ({}) }) as DOMRect;
    topCase.input().dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await flush();
    const topWrap = topCase.query<HTMLElement>(".part-slider-wrap");
    expect(topWrap.style.position).toBe("fixed");
    expect(topWrap.style.top).toBe("40px");
    expect(topWrap.style.bottom).toBe("");

    // 焦点从文本框移到滑杆内部时不关闭
    const range = topCase.query<HTMLInputElement>("input.part-slider");
    topWrap.dispatchEvent(
      new FocusEvent("focusin", { bubbles: true })
    );
    topCase.input().dispatchEvent(
      new FocusEvent("focusout", { bubbles: true, relatedTarget: range })
    );
    await flush();
    expect(topCase.root.querySelector("input.part-slider")).toBeTruthy();

    // 焦点移出组件后延迟检查关闭
    topWrap.dispatchEvent(
      new FocusEvent("focusout", { bubbles: true, relatedTarget: document.body })
    );
    await flush();
    expect(topCase.root.querySelector("input.part-slider")).toBeNull();

    // 下半屏 → 下沿对齐 (bottom 非空)
    const bottomCase = mountNum({ value: 20, mode: "slider", sliderHeight: 100 });
    await flush();
    (bottomCase.root.querySelector(".ti-input-num") as HTMLElement).getBoundingClientRect = () =>
      ({ left: 100, right: 220, top: 600, bottom: 636, width: 120, height: 36, x: 100, y: 600, toJSON: () => ({}) }) as DOMRect;
    expect(winH).toBeGreaterThan(636);
    bottomCase.input().dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await flush();
    const bWrap = bottomCase.query<HTMLElement>(".part-slider-wrap");
    expect(bWrap.style.bottom).not.toBe("");
    expect(bWrap.style.top).toBe("");

    // Escape 立即关闭
    bottomCase.root.querySelector<HTMLElement>(".ti-input-num")!.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
    );
    await flush();
    expect(bottomCase.root.querySelector("input.part-slider")).toBeNull();
  });

  it("元数据 exampleProps 新增步进/滑杆示例且全部可挂载出对应结构", async () => {
    const names = (TiInputNumMeta.exampleProps || []).map((e) => e.name);
    for (const expected of ["spin", "spinLeft", "spinEnds", "slider", "sliderHorizontal"]) {
      expect(names).toContain(expected);
    }
    // i18n 键 en/zh 一致
    expect(Object.keys(TiInputNumMeta.i18n!.en_us).sort()).toEqual(
      Object.keys(TiInputNumMeta.i18n!.zh_cn).sort()
    );
    for (const ep of TiInputNumMeta.exampleProps || []) {
      const conf = typeof ep.comConf === "function" ? ep.comConf() : ep.comConf;
      const m = mountNum(conf as InputNumProps, false);
      await flush();
      expect(m.input(), ep.name).toBeTruthy();
      if (ep.name === "spin") expect(m.root.querySelectorAll(".part-spin.is-right")).toHaveLength(1);
      if (ep.name === "spinLeft") expect(m.root.querySelectorAll(".part-spin.is-left")).toHaveLength(1);
      if (ep.name === "spinEnds") {
        expect(m.root.querySelector(".part-step-btn.is-dec")).toBeTruthy();
        expect(m.root.querySelector(".part-step-btn.is-inc")).toBeTruthy();
      }
      if (ep.name === "slider") {
        expect(m.root.querySelector(".mode-slider.is-vertical input[type='range']")).toBeNull();
        m.input().dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
        await flush();
        expect(m.root.querySelector(".mode-slider.is-vertical input[type='range']")).toBeTruthy();
      }
      if (ep.name === "sliderHorizontal") expect(m.root.querySelector(".mode-slider.is-horizontal input[type='range']")).toBeTruthy();
    }
  });
});
