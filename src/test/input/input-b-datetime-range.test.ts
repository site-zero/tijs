// @vitest-environment happy-dom
import { createApp, defineComponent, h, nextTick, ref } from "vue";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  DateTime,
  TiInputDate,
  TiInputDateInfo,
  TiInputDateRange,
  TiInputDateRangeInfo,
  TiInputDatetime,
  TiInputDatetimeInfo,
  type InputDatetimeProps,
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
  for (const w of Array.from(document.querySelectorAll(".app-modal-wrapper"))) {
    (w as any).__vue_app__?.unmount?.();
    w.remove();
  }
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

function clickLeft(el: Element) {
  el.dispatchEvent(
    new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })
  );
}

async function typeInput(el: HTMLElement, value: string) {
  const input = el.querySelector("input") as HTMLInputElement;
  input.value = value;
  input.dispatchEvent(new Event("change", { bubbles: true }));
  await flush(40);
}

function lastModalInst() {
  const wrappers = Array.from(
    document.querySelectorAll(".app-modal-wrapper")
  ) as HTMLElement[];
  expect(wrappers.length).toBe(1);
  return {
    wrapper: wrappers[0] as any,
    inst: (wrappers[0] as any).__vue_app__._instance as any,
  };
}

async function runRangeModal(
  props: Record<string, any>,
  resultToReturn: any
): Promise<{
  modalWidth: string;
  rangeEditMode: string;
  emitted: any[];
  wrappersAfter: number;
}> {
  const emitted: any[] = [];
  const el = mountComp(TiInputDateRange, {
    ...props,
    onChange: (v: any) => emitted.push(v),
  });
  await flush(30);
  try {
    clickLeft(el.querySelector(".for-val")!);
    await flush(60);
    const { wrapper, inst } = lastModalInst();
    const modalWidth = inst.props.width as string;
    const rangeEditMode = inst.props.result?.rangeEditMode as string;
    inst.props.returnValue(resultToReturn);
    inst.props.releaseDom();
    await flush(40);
    if (wrapper.isConnected) wrapper.remove();
    return {
      modalWidth,
      rangeEditMode,
      emitted,
      wrappersAfter: document.querySelectorAll(".app-modal-wrapper").length,
    };
  } finally {
    for (const w of Array.from(
      document.querySelectorAll(".app-modal-wrapper")
    )) {
      w.remove();
    }
  }
}

const RANGE_INFO = {
  hasMinValue: true,
  minValue: "2026-03-01",
  minValueIncluded: true,
  hasMaxValue: true,
  maxValue: "2026-03-31",
  maxValueIncluded: false,
};

describe("T-INPUT-B File 3: Date, Datetime, DateRange", () => {
  it("StepA Datetime separates value parse timezone, input/output timezone and valueFormat", async () => {
    const emitted: any[] = [];
    const el = mountComp(TiInputDatetime, {
      value: "2024-05-25 20:00:00",
      valueTimezone: 8,
      timezone: "Z",
      valueFormat: "yyyy-MM-dd HH:mm",
      format: "yyyy/MM/dd HH:mm",
      onChange: (v: any) => emitted.push(v),
    });
    await flush(30);
    const input = el.querySelector("input") as HTMLInputElement;
    expect(input.value).toBe("2024/05/25 12:00");

    await typeInput(el, "2024-05-26 10:00:00+08:00");
    expect(emitted).toStrictEqual(["2024-05-26 10:00"]);

    const tsOut: any[] = [];
    const tsEl = mountComp(TiInputDatetime, {
      value: "2024-05-25 20:00:00",
      valueTimezone: 8,
      timezone: "Z",
      valueType: "timestamp",
      onChange: (v: any) => tsOut.push(v),
    });
    await flush(30);
    await typeInput(tsEl, "2024-05-26 10:00:00");
    expect(tsOut).toStrictEqual([Date.UTC(2024, 4, 26, 10, 0, 0)]);

    await typeInput(tsEl, "");
    expect(tsOut[1]).toBeNull();

    const skipOut: any[] = [];
    const skipEl = mountComp(TiInputDatetime, {
      value: "2024-05-26 10:00",
      valueFormat: "yyyy-MM-dd HH:mm",
      timezone: "Z",
      onChange: (v: any) => skipOut.push(v),
    });
    await flush(30);
    await typeInput(skipEl, "2024-05-26 10:00:00");
    expect(skipOut).toStrictEqual([]);
  });

  it("StepA Date and Datetime format falls back to dftFormat not custom valueFormat", async () => {
    const dtEl = mountComp(TiInputDatetime, {
      value: "2024-05-25 20:00:00",
      valueTimezone: 8,
      timezone: "Z",
      valueFormat: "yyyy/MM/dd",
    });
    await flush(30);
    expect((dtEl.querySelector("input") as HTMLInputElement).value).toBe(
      "2024-05-25 12:00:00"
    );

    const dEl = mountComp(TiInputDate, {
      value: "2024-05-25",
      valueFormat: "yyyy/MM/dd",
      timezone: "Z",
    });
    await flush(30);
    expect((dEl.querySelector("input") as HTMLInputElement).value).toBe(
      "2024-05-25"
    );
    expect((TiInputDateInfo.exampleProps ?? []).map((e: any) => e.name)).toStrictEqual([
      "simple",
      "quickinput",
    ]);
  });

  it("StepA quickInput dmy parses pure DDMMYYYY while plain parse accepts hyphen non-padded", async () => {
    const traceSpy = vi
      .spyOn(console, "trace")
      .mockImplementation(() => {});
    expect(traceSpy).toBeTruthy();
    const q1 = DateTime.quickParse("25052024", {
      mode: "dmy",
      timezone: "Z",
    });
    expect(q1 && DateTime.format(q1, { fmt: "yyyy-MM-dd", timezone: "Z" })).toBe(
      "2024-05-25"
    );
    expect(DateTime.parse("25052024", { timezone: "Z" })).toBeUndefined();
    const q2 = DateTime.quickParse("25052024 09:30", {
      mode: "dmy",
      timezone: "Z",
    });
    expect(
      q2 && DateTime.format(q2, { fmt: "yyyy-MM-dd HH:mm:ss", timezone: "Z" })
    ).toBe("2024-05-25 09:30:00");
    const q3 = DateTime.quickParse("2024-05-1", {
      mode: "dmy",
      timezone: "Z",
    });
    expect(q3 && DateTime.format(q3, { fmt: "yyyy-MM-dd", timezone: "Z" })).toBe(
      "2024-05-01"
    );

    const dEm: any[] = [];
    const dEl = mountComp(TiInputDate, {
      value: "2024-05-01",
      format: "yyyy-MM-dd",
      quickInputMode: "dmy",
      timezone: "Z",
      onChange: (v: any) => dEm.push(v),
    });
    await flush(20);
    await typeInput(dEl, "25052024");
    expect(dEm).toStrictEqual(["2024-05-25"]);

    const npEm: any[] = [];
    const npEl = mountComp(TiInputDate, {
      value: "2024-01-01",
      format: "yyyy-MM-dd",
      timezone: "Z",
      onChange: (v: any) => npEm.push(v),
    });
    await flush(20);
    await typeInput(npEl, "2024-05-1");
    expect(npEm).toStrictEqual(["2024-05-01"]);
  });

  it("StepA DateRange defaultEditMode, modal width 640 and all four valueType outputs", async () => {
    const r1 = await runRangeModal(
      { value: "[2026-03-01,2026-03-31]", dialog: { width: "999px" } },
      undefined
    );
    expect(r1.modalWidth).toBe("640px");
    expect(r1.rangeEditMode).toBe("range");
    expect(r1.emitted).toStrictEqual([]);
    expect(r1.wrappersAfter).toBe(0);

    const r2 = await runRangeModal(
      { value: "[2026-03-01,2026-03-31]", defaultEditMode: "value" },
      undefined
    );
    expect(r2.rangeEditMode).toBe("value");
    expect(r2.emitted).toStrictEqual([]);

    const strR = await runRangeModal(
      { value: "[2026-01-01,2026-01-02]", valueType: "str" },
      { ...RANGE_INFO }
    );
    expect(strR.emitted).toStrictEqual(["[2026-03-01,2026-03-31)"]);

    const arrR = await runRangeModal(
      { value: "[2026-01-01,2026-01-02]", valueType: "array" },
      { ...RANGE_INFO }
    );
    expect(arrR.emitted).toStrictEqual([["2026-03-01", "2026-03-31"]]);

    const objR = await runRangeModal(
      { value: "[2026-01-01,2026-01-02]", valueType: "obj" },
      { ...RANGE_INFO }
    );
    expect(objR.emitted).toStrictEqual([
      { $gte: "2026-03-01", $lt: "2026-03-31" },
    ]);

    const infoR = await runRangeModal(
      { value: "[2026-01-01,2026-01-02]", valueType: "info" },
      { ...RANGE_INFO }
    );
    expect(infoR.emitted).toStrictEqual([
      {
        hasMinValue: true,
        minValue: "2026-03-01",
        minValueIncluded: true,
        hasMaxValue: true,
        maxValue: "2026-03-31",
        maxValueIncluded: false,
      },
    ]);

    const nullR = await runRangeModal(
      { value: "[2026-01-01,2026-01-02]", valueType: "obj" },
      { hasMinValue: false, hasMaxValue: false }
    );
    expect(nullR.emitted).toStrictEqual([null]);
  });

  it("StepA DateRange mode-value example registered and readonly/min-only/clear behaviors", async () => {
    const mv = (TiInputDateRangeInfo.exampleProps ?? []).find(
      (e: any) => e.name === "mode-value"
    );
    expect(mv).toBeTruthy();
    expect(mv!.comConf).toStrictEqual({
      value: "[2026-03-01,2026-03-31]",
      valueType: "str",
      defaultEditMode: "value",
    });

    const roEl = mountComp(TiInputDateRange, {
      value: { $gte: "2026-05-01", $lte: "2026-05-31" },
      valueType: "obj",
      readonly: true,
    });
    await flush(30);
    expect(roEl.querySelector(".for-edit")).toBeNull();
    expect(roEl.querySelector(".for-val")).toBeNull();
    expect(roEl.querySelector(".for-del")).toBeNull();
    expect(roEl.querySelector("span")).not.toBeNull();

    const minOut: any[] = [];
    const minEl = mountComp(TiInputDateRange, {
      value: { $gte: "2026-05-01" },
      valueType: "obj",
      placeholder: "EMPTY_PH",
      onChange: (v: any) => minOut.push(v),
    });
    await flush(30);
    const minBox = minEl.querySelector(".ti-input-range-box")!;
    expect(minBox.classList.contains("is-empty")).toBe(false);
    expect(minBox.classList.contains("has-value")).toBe(true);
    expect(minEl.querySelector(".for-val")!.textContent!.trim()).toBe(
      "ti-input-date-range-info-gte"
    );
    clickLeft(minEl.querySelector(".for-del")!);
    await flush(20);
    expect(minOut).toStrictEqual([null]);

    const emptyEl = mountComp(TiInputDateRange, {
      value: undefined,
      placeholder: "EMPTY_PH",
    });
    await flush(30);
    expect(
      emptyEl.querySelector(".ti-input-range-box")!.classList.contains("is-empty")
    ).toBe(true);
    expect(emptyEl.querySelector(".for-val")!.textContent).toBe("EMPTY_PH");
    expect(emptyEl.querySelector(".for-del")).toBeNull();

    const noPhEl = mountComp(TiInputDateRange, { value: undefined });
    await flush(30);
    expect(noPhEl.textContent).toBe("");
  });

  it("StepA DateRange valueType array outputs [] for open interval lacking right bound", async () => {
    const r = await runRangeModal(
      { value: "[2026-01-01,2026-01-02]", valueType: "array" },
      { hasMinValue: true, minValue: "2026-03-01", hasMaxValue: false }
    );
    expect(r.emitted).toStrictEqual([[]]);
  });

  it("StepB Datetime simple source example has real valueFormat and emits formatted input", async () => {
    const simple = (TiInputDatetimeInfo.exampleProps ?? []).find(
      (e: any) => e.name === "simple"
    );
    expect(simple).toBeTruthy();
    expect(simple!.comConf).toStrictEqual({
      value: "2024-05-25 18:30:13",
      valueFormat: "yyyy-MM-dd HH:mm",
      format: "d-Mmm-yyyy HH:mm",
    });
    const changes: any[] = [];
    const el = mountComp(TiInputDatetime, {
      ...(simple!.comConf as InputDatetimeProps),
      timezone: "Z",
      onChange: (v: any) => changes.push(v),
    });
    await flush(30);
    await typeInput(el, "2024-06-01 08:09:10");
    expect(changes).toStrictEqual(["2024-06-01 08:09"]);
  });

  it("StepB Date and Datetime quickinput source examples use padded values and parse digits", async () => {
    const qDate = (TiInputDateInfo.exampleProps ?? []).find(
      (e: any) => e.name === "quickinput"
    )!;
    const qDt = (TiInputDatetimeInfo.exampleProps ?? []).find(
      (e: any) => e.name === "quickinput"
    )!;
    expect(qDate.comConf).toStrictEqual({
      value: "2024-05-01",
      format: "yyyy-MM-dd",
      quickInputMode: "dmy",
    });
    expect(qDt.comConf).toStrictEqual({
      value: "2024-05-01 00:00:00",
      format: "yyyy-MM-dd HH:mm:ss",
      quickInputMode: "dmy",
    });

    const dChanges: any[] = [];
    const dEl = mountComp(TiInputDate, {
      ...(qDate.comConf as InputDatetimeProps),
      timezone: "Z",
      onChange: (v: any) => dChanges.push(v),
    });
    await flush(20);
    await typeInput(dEl, "25052024");
    expect(dChanges).toStrictEqual(["2024-05-25"]);

    const dtChanges: any[] = [];
    const dtEl = mountComp(TiInputDatetime, {
      ...(qDt.comConf as InputDatetimeProps),
      timezone: "Z",
      onChange: (v: any) => dtChanges.push(v),
    });
    await flush(20);
    await typeInput(dtEl, "25052024 09:30");
    await typeInput(dtEl, "25052024");
    expect(dtChanges).toStrictEqual([
      "2024-05-25 09:30:00",
      "2024-05-25 00:00:00",
    ]);
  });

  it("StepB DateRange max-only interval is non-empty, shows summary and clears to empty", async () => {
    const v = ref<any>({ $lte: "2026-05-31" });
    const emitted: any[] = [];
    const el = mountComp(TiInputDateRange, () => ({
      value: v.value,
      valueType: "obj",
      placeholder: "EMPTY_PH",
      onChange: (nv: any) => {
        emitted.push(nv);
        v.value = nv;
      },
    }));
    await flush(30);
    const box = el.querySelector(".ti-input-range-box")!;
    expect(box.classList.contains("is-empty")).toBe(false);
    expect(box.classList.contains("has-value")).toBe(true);
    expect(el.querySelector(".for-val")!.textContent!.trim()).toBe(
      "ti-input-date-range-info-lte"
    );
    const del = el.querySelector(".for-del");
    expect(del).not.toBeNull();
    clickLeft(del!);
    await flush(30);
    expect(emitted).toStrictEqual([null]);
    expect(
      el.querySelector(".ti-input-range-box")!.classList.contains("is-empty")
    ).toBe(true);
    expect(el.querySelector(".for-val")!.textContent).toBe("EMPTY_PH");
    expect(el.querySelector(".for-del")).toBeNull();
  });
});
