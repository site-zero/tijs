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
  const input = () => query<HTMLInputElement>(".ti-input-box input");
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

  it("slider 模式：纵向滑杆高度/范围/步长属性生效，拖动提交数值并同步显示", async () => {
    const m = mountNum({
      value: 40,
      mode: "slider",
      minValue: 0,
      maxValue: 200,
      step: 10,
      sliderHeight: 160,
    });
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
      m.query(".ti-input-num > .ti-input-box > .part-main").children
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

  it("元数据 exampleProps 新增 spin/spinEnds/slider/sliderHorizontal 示例且全部可挂载出对应结构", async () => {
    const names = (TiInputNumMeta.exampleProps || []).map((e) => e.name);
    for (const expected of ["spin", "spinEnds", "slider", "sliderHorizontal"]) {
      expect(names).toContain(expected);
    }
    // i18n 键 en/zh 一致且为 kebab-case
    expect(Object.keys(TiInputNumMeta.i18n!.en_us).sort()).toEqual(
      Object.keys(TiInputNumMeta.i18n!.zh_cn).sort()
    );
    for (const ep of TiInputNumMeta.exampleProps || []) {
      const conf = typeof ep.comConf === "function" ? ep.comConf() : ep.comConf;
      const m = mountNum(conf as InputNumProps, false);
      await flush();
      expect(m.input(), ep.name).toBeTruthy();
      if (ep.name === "spin") expect(m.root.querySelectorAll(".part-spin .part-step")).toHaveLength(2);
      if (ep.name === "spinEnds") {
        expect(m.root.querySelector(".part-step-btn.is-dec")).toBeTruthy();
        expect(m.root.querySelector(".part-step-btn.is-inc")).toBeTruthy();
      }
      if (ep.name === "slider") expect(m.root.querySelector(".mode-slider.is-vertical input[type='range']")).toBeTruthy();
      if (ep.name === "sliderHorizontal") expect(m.root.querySelector(".mode-slider.is-horizontal input[type='range']")).toBeTruthy();
    }
  });
});
