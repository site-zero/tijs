// @vitest-environment happy-dom
import { createApp, defineComponent, h, nextTick, ref } from "vue";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  isLngLatTuple,
  lnglatObjToTuple,
  lnglatTupleToObj,
  TiInputLngLat,
  TiScore,
  type InputLngLatProps,
  type ScoreProps,
} from "@site0/tijs";

beforeAll(() => {
  const docAny = document as unknown;
  if (typeof document !== "undefined" && !(docAny instanceof Document)) {
    (globalThis as any).Document = (docAny as object).constructor;
  }
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

const cleanups: Array<() => void> = [];
afterEach(() => {
  while (cleanups.length) cleanups.pop()!();
  vi.restoreAllMocks();
});

async function flush(ms = 0) {
  await nextTick();
  await Promise.resolve();
  if (ms > 0) await new Promise((r) => setTimeout(r, ms));
  await nextTick();
}

function mountComp(
  comp: any,
  props: Record<string, any> | (() => Record<string, any>)
) {
  const el = document.createElement("div");
  document.body.appendChild(el);
  const app = createApp(
    defineComponent({
      setup() {
        return () => h(comp, typeof props === "function" ? props() : props);
      },
    })
  );
  app.mount(el);
  cleanups.push(() => {
    app.unmount();
    el.remove();
  });
  return el;
}

function inputValues(el: HTMLElement) {
  return Array.from(el.querySelectorAll("input")).map(
    (i: HTMLInputElement) => i.value
  );
}

async function typeInto(el: HTMLElement, index: number, value: string) {
  const input = Array.from(el.querySelectorAll("input"))[index] as HTMLInputElement;
  input.value = value;
  input.dispatchEvent(new Event("change", { bubbles: true }));
  await flush(30);
}

function starKinds(el: HTMLElement) {
  return Array.from(el.querySelectorAll("li")).map((li) =>
    li.querySelector("i.fa-star-half-alt")
      ? "half"
      : li.querySelector("i.fas.fa-star")
        ? "full"
        : "empty"
  );
}

async function clickStar(el: HTMLElement, index: number, pageX = 0) {
  const lis = Array.from(el.querySelectorAll("li"));
  lis.forEach((li, i) => {
    (li as HTMLElement).getBoundingClientRect = () =>
      ({
        top: 0,
        left: i * 100,
        right: i * 100 + 100,
        bottom: 40,
        width: 100,
        height: 40,
        x: i * 100,
        y: 0,
        toJSON() {
          return {};
        },
      }) as DOMRect;
  });
  const ev = new MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    button: 0,
  });
  Object.defineProperty(ev, "pageX", { value: pageX });
  lis[index].dispatchEvent(ev);
  await flush(20);
}

describe("T-INPUT-B File 2: LngLat and Score", () => {
  it("StepA LngLat legacy tuple output is [lat,lng,undefined] length 3 and not a valid LngLatTuple", async () => {
    const calls: any[] = [];
    const v = ref<any>([116.402893, 39.968706]);
    const el = mountComp(TiInputLngLat, () => ({
      value: v.value,
      valueType: "tuple",
      valuePrecision: 6,
      canInput: true,
      onChange: (nv: any) => {
        calls.push(nv);
        v.value = nv;
      },
    }));
    await flush(20);
    expect(inputValues(el)).toStrictEqual(["116.402893", "39.968706"]);

    await typeInto(el, 0, "117.1234567");
    expect(calls).toHaveLength(1);
    expect(calls[0]).toStrictEqual([39.968706, 117.1234567, undefined]);
    expect(calls[0]).toHaveLength(3);
    expect(isLngLatTuple(calls[0])).toBe(false);
    expect(inputValues(el)).toStrictEqual(["", ""]);

    expect(lnglatTupleToObj([116.402893, 39.968706])).toStrictEqual({
      lng: 116.402893,
      lat: 39.968706,
      alt: undefined,
    });
    expect(lnglatObjToTuple({ lng: 116.402893, lat: 39.968706 })).toStrictEqual([
      116.402893,
      39.968706,
      undefined,
    ]);
  });

  it("StepA LngLat obj hand-typed legacy mutates props.value in place and suppresses change", async () => {
    const calls: any[] = [];
    const vo = ref<any>({ lng: 116.4, lat: 39.9 });
    const original = vo.value;
    const el = mountComp(TiInputLngLat, () => ({
      value: vo.value,
      valueType: "obj",
      canInput: true,
      onChange: (nv: any) => calls.push(nv),
    }));
    await flush(20);
    await typeInto(el, 0, "118");
    expect(calls).toStrictEqual([]);
    expect(vo.value).toBe(original);
    expect(original.lng).toBe(118);
  });

  it("StepA LngLat readonly locks both inputs and canInput defaults to false", async () => {
    const elRo = mountComp(TiInputLngLat, {
      value: [116.4, 39.9],
      canInput: true,
      readonly: true,
    });
    await flush(20);
    const roInputs = Array.from(
      elRo.querySelectorAll("input")
    ) as HTMLInputElement[];
    expect(roInputs).toHaveLength(2);
    for (const inp of roInputs) expect(inp.readOnly).toBe(true);

    const elDefault = mountComp(TiInputLngLat, {
      value: [116.4, 39.9],
    });
    await flush(20);
    const dInputs = Array.from(
      elDefault.querySelectorAll("input")
    ) as HTMLInputElement[];
    for (const inp of dInputs) expect(inp.readOnly).toBe(true);
  });

  it("StepA Score legacy star display rounds, caps top, misses bottom and defaults allowHalf off", () => {
    const el1 = mountComp(TiScore, { value: 6.8 });
    expect(starKinds(el1)).toStrictEqual([
      "full",
      "full",
      "full",
      "empty",
      "empty",
    ]);
    const el2 = mountComp(TiScore, { value: 2.4 });
    expect(starKinds(el2)).toStrictEqual([
      "full",
      "empty",
      "empty",
      "empty",
      "empty",
    ]);
    const el3 = mountComp(TiScore, { value: 2.4, allowHalf: true });
    expect(starKinds(el3)).toStrictEqual([
      "full",
      "half",
      "empty",
      "empty",
      "empty",
    ]);
    expect(starKinds(mountComp(TiScore, { value: -5 }))).toStrictEqual([
      "empty",
      "empty",
      "empty",
      "empty",
      "empty",
    ]);
    expect(starKinds(mountComp(TiScore, { value: 200 }))).toStrictEqual([
      "full",
      "full",
      "full",
      "full",
      "full",
    ]);
    expect(
      starKinds(mountComp(TiScore, { minValue: 40, maxValue: 100, stars: 5, value: 10 }))
    ).toStrictEqual(["full", "empty", "empty", "empty", "empty"]);
  });

  it("StepA Score legacy click formula, ceil and zero-reset snapshots", async () => {
    const out1: any[] = [];
    const el1 = mountComp(TiScore, {
      minValue: 40,
      maxValue: 100,
      stars: 5,
      value: 10,
      onChange: (v: number) => out1.push(v),
    });
    await clickStar(el1, 0);
    await clickStar(el1, 1);
    await clickStar(el1, 2);
    expect(out1).toStrictEqual([40, 40, 60]);

    const out2: any[] = [];
    const el2 = mountComp(TiScore, {
      minValue: 40,
      maxValue: 100,
      stars: 5,
      value: 20,
      onChange: (v: number) => out2.push(v),
    });
    await clickStar(el2, 0);
    expect(out2).toStrictEqual([0]);

    const out3: any[] = [];
    const el3 = mountComp(TiScore, {
      minValue: 40,
      maxValue: 100,
      stars: 5,
      value: 40,
      onChange: (v: number) => out3.push(v),
    });
    await clickStar(el3, 0);
    expect(out3).toStrictEqual([]);

    const halfLeft: any[] = [];
    const el4 = mountComp(TiScore, {
      minValue: 40,
      maxValue: 100,
      stars: 5,
      allowHalf: true,
      value: 10,
      onChange: (v: number) => halfLeft.push(v),
    });
    await clickStar(el4, 0, 10);
    expect(halfLeft).toStrictEqual([40]);
  });

  it("StepB LngLat tupleOrder lng-lat emits two-tuple and round-trips controlled write-back", async () => {
    const base: InputLngLatProps = {
      value: [116.402893, 39.968706],
      valueType: "tuple",
      tupleOrder: "lng-lat",
      canInput: true,
    };
    const v = ref<any>(base.value);
    const calls: any[] = [];
    const el = mountComp(TiInputLngLat, () => ({
      ...base,
      value: v.value,
      onChange: (nv: any) => {
        calls.push(nv);
        v.value = nv;
      },
    }));
    await flush(20);
    await typeInto(el, 0, "117.5");
    expect(calls[0]).toStrictEqual([117.5, 39.968706]);
    expect(calls[0]).toHaveLength(2);
    expect(isLngLatTuple(calls[0])).toBe(true);
    const back = lnglatTupleToObj(calls[0]);
    expect(back.lng).toBe(117.5);
    expect(back.lat).toBe(39.968706);
    expect(inputValues(el)).toStrictEqual(["117.5", "39.968706"]);

    await typeInto(el, 1, "40");
    expect(calls[1]).toStrictEqual([117.5, 40]);
    expect(inputValues(el)).toStrictEqual(["117.5", "40"]);
  });

  it("StepB LngLat explicit lat-lng keeps legacy tuple and obj output ignores tupleOrder", async () => {
    const p1: InputLngLatProps = {
      value: [116.402893, 39.968706],
      valueType: "tuple",
      tupleOrder: "lat-lng",
      canInput: true,
    };
    const c1: any[] = [];
    const el1 = mountComp(TiInputLngLat, {
      ...p1,
      onChange: (v: any) => c1.push(v),
    });
    await flush(20);
    await typeInto(el1, 0, "117.5");
    expect(c1[0]).toStrictEqual([39.968706, 117.5, undefined]);

    const p2: InputLngLatProps = {
      value: [116.402893, 39.968706],
      valueType: "obj",
      tupleOrder: "lng-lat",
      canInput: true,
    };
    const c2: any[] = [];
    const el2 = mountComp(TiInputLngLat, {
      ...p2,
      onChange: (v: any) => c2.push(v),
    });
    await flush(20);
    await typeInto(el2, 0, "117.5");
    expect(c2[0]).toStrictEqual({ lat: 39.968706, lng: 117.5 });
  });

  it("StepB Score rangeLinear maps interval linearly on display and click without zero reset", async () => {
    const base: ScoreProps = {
      minValue: 40,
      maxValue: 100,
      stars: 5,
      rangeLinear: true,
    };
    const el1 = mountComp(TiScore, { ...base, value: 40 });
    expect(starKinds(el1)).toStrictEqual([
      "empty",
      "empty",
      "empty",
      "empty",
      "empty",
    ]);
    const out1: any[] = [];
    const m1 = mountComp(TiScore, {
      ...base,
      value: 40,
      onChange: (v: number) => out1.push(v),
    });
    await clickStar(m1, 0);
    expect(out1).toStrictEqual([52]);

    const out2: any[] = [];
    const m2b = mountComp(TiScore, {
      ...base,
      value: 40,
      allowHalf: true,
      onChange: (v: number) => out2.push(v),
    });
    await clickStar(m2b, 0, 10);
    expect(out2).toStrictEqual([46]);

    const out3: any[] = [];
    const m3 = mountComp(TiScore, {
      ...base,
      value: 20,
      onChange: (v: number) => out3.push(v),
    });
    await clickStar(m3, 0);
    expect(out3).toStrictEqual([52]);

    const out4: any[] = [];
    const m4 = mountComp(TiScore, {
      ...base,
      value: 70,
      onChange: (v: number) => out4.push(v),
    });
    await clickStar(m4, 4);
    expect(out4).toStrictEqual([100]);
  });

  it("StepB Score rangeLinear clamps display and handles degenerate min>=max without NaN", async () => {
    const base: ScoreProps = {
      minValue: 40,
      maxValue: 100,
      stars: 5,
      rangeLinear: true,
    };
    expect(
      starKinds(mountComp(TiScore, { ...base, value: 10 }))
    ).toStrictEqual(["empty", "empty", "empty", "empty", "empty"]);
    expect(
      starKinds(mountComp(TiScore, { ...base, value: 130 }))
    ).toStrictEqual(["full", "full", "full", "full", "full"]);

    const deg: ScoreProps = {
      minValue: 10,
      maxValue: 10,
      stars: 5,
      rangeLinear: true,
      value: 5,
    };
    expect(starKinds(mountComp(TiScore, deg))).toStrictEqual([
      "empty",
      "empty",
      "empty",
      "empty",
      "empty",
    ]);
    const out1: any[] = [];
    const m1 = mountComp(TiScore, {
      ...deg,
      onChange: (v: number) => out1.push(v),
    });
    await clickStar(m1, 0);
    expect(out1).toStrictEqual([10]);

    const out2: any[] = [];
    const m2 = mountComp(TiScore, {
      ...deg,
      value: 10,
      onChange: (v: number) => out2.push(v),
    });
    await clickStar(m2, 0);
    expect(out2).toStrictEqual([]);
  });
});
