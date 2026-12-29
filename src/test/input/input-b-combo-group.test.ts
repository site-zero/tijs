// @vitest-environment happy-dom
import { createApp, defineComponent, h, nextTick, reactive } from "vue";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  TiInputCombo,
  TiInputGroup,
  type InputComboProps,
  type InputGroupProps,
  type Vars,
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
  return { el, app, rootVnode: app._instance!.vnode };
}

function clickLeft(el: Element) {
  el.dispatchEvent(
    new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })
  );
}

function findVnodes(
  root: any,
  pred: (v: any) => boolean,
  visited = new Set<any>(),
  out: any[] = []
): any[] {
  if (!root || typeof root !== "object") return out;
  const vnode = root.type !== undefined ? root : root.vnode;
  if (!vnode || typeof vnode !== "object" || visited.has(vnode)) return out;
  visited.add(vnode);
  if (pred(vnode)) out.push(vnode);
  if (vnode.component?.subTree)
    findVnodes(vnode.component.subTree, pred, visited, out);
  if (Array.isArray(vnode.children)) {
    for (const c of vnode.children) findVnodes(c, pred, visited, out);
  }
  if (Array.isArray(vnode.dynamicChildren)) {
    for (const c of vnode.dynamicChildren)
      findVnodes(c, pred, visited, out);
  }
  return out;
}

function comboApi(rootVnode: any) {
  const found = findVnodes(
    rootVnode,
    (v) => v.component && v.component.exposed && v.component.exposed.BoxValueType
  );
  expect(found.length).toBe(1);
  return found[0].component.exposed as any;
}

function gridFieldsVnode(rootVnode: any) {
  const found = findVnodes(
    rootVnode,
    (v) =>
      v.component &&
      v.props &&
      ("layout-hint" in v.props || "layoutHint" in v.props)
  );
  expect(found.length).toBeGreaterThan(0);
  return found[0];
}

async function mountInputGroupAndEmit(
  conf: InputGroupProps,
  payload: Vars
) {
  const out: any[] = [];
  const m = mountComp(TiInputGroup, {
    ...conf,
    onChange: (v: any) => out.push(v),
  });
  await flush(40);
  gridFieldsVnode(m.rootVnode).component.emit("change", payload);
  await flush(10);
  return out;
}

const GROUP_FIELDS = [
  { name: "a", uniqKey: "a", title: "A", type: "Number", comType: "TiInputNum" },
  { name: "b", uniqKey: "b", title: "B", type: "Number", comType: "TiInputNum" },
] as any;

describe("T-INPUT-B File 4: Combo and InputGroup", () => {
  it("StepA Combo default valueType is raw-item, deep clones current item and calls onValueChange before change", async () => {
    const raw = { value: "CN", text: "China", icon: "fas-flag", extra: 1 };
    const calls: Array<[string, any]> = [];
    const conf: InputComboProps = {
      value: "",
      loadOptions: async (_q?: string | null) => [raw],
      onValueChange: (v: any) => calls.push(["onValueChange", v]),
    };
    const m = mountComp(TiInputCombo, {
      ...conf,
      onChange: (v: any) => calls.push(["change", v]),
    });
    await flush(20);
    const api = comboApi(m.rootVnode);
    expect(api.BoxValueType.value).toBe("raw-item");
    api.setCurrentItem(raw);
    await api.tryNotifyChange("CN");
    await flush(10);
    expect(calls.map((c) => c[0])).toStrictEqual(["onValueChange", "change"]);
    expect(calls[0][1]).toEqual(raw);
    expect(calls[1][1]).toEqual(raw);
    expect(calls[1][1]).not.toBe(raw);
  });

  it("StepA Combo skips equal value and normalizes nil to null", async () => {
    const changes: any[] = [];
    const vcs: any[] = [];
    const m = mountComp(TiInputCombo, {
      value: "abc",
      valueType: "val",
      onValueChange: (v: any) => vcs.push(v),
      onChange: (v: any) => changes.push(v),
    });
    await flush(20);
    const api = comboApi(m.rootVnode);
    await api.tryNotifyChange("abc");
    await flush(10);
    expect(changes).toStrictEqual([]);
    expect(vcs).toStrictEqual([]);
    await api.tryNotifyChange(undefined);
    await flush(10);
    expect(changes).toStrictEqual([null]);
    expect(vcs).toStrictEqual([null]);
  });

  it("StepA Combo valueType std-item and val emit documented shapes", async () => {
    const raw = { value: "CN", text: "China", icon: "fas-flag", extra: 1 };
    for (const [vt, selected, free] of [
      [
        "std-item",
        { value: "CN", text: "China", icon: "fas-flag", tip: undefined },
        { value: "free-text" },
      ],
      ["val", "CN", "free-text"],
    ] as const) {
      const out: any[] = [];
      const m = mountComp(TiInputCombo, {
        value: "",
        valueType: vt,
        onChange: (v: any) => out.push(v),
      });
      await flush(15);
      const api = comboApi(m.rootVnode);
      api.setCurrentItem(raw);
      await api.tryNotifyChange("CN");
      await flush(10);
      await api.tryNotifyChange("free-text");
      await flush(10);
      expect(out).toStrictEqual([selected, free]);
    }
  });

  it("StepA Combo autoFocus does not focus and focus/blur/click listeners are not emitted", async () => {
    const calls: any[] = [];
    const m = mountComp(TiInputCombo, {
      value: "abc",
      autoFocus: true,
      onFocus: (...args: any[]) => calls.push(["focus", ...args]),
      onBlur: (...args: any[]) => calls.push(["blur", ...args]),
      onClick: (...args: any[]) => calls.push(["click", ...args]),
    });
    await flush(20);
    const input = m.el.querySelector("input") as HTMLInputElement;
    expect(document.activeElement).not.toBe(input);
    input.dispatchEvent(new FocusEvent("focus"));
    input.dispatchEvent(new FocusEvent("blur"));
    clickLeft(m.el.querySelector(".part-main")!);
    await flush(20);
    expect(calls).toStrictEqual([]);
  });

  it("StepA Combo icon click events emit zero-arg only for click mode and still emit in readonly", async () => {
    const pre: any[][] = [];
    const suf: any[][] = [];
    const m = mountComp(TiInputCombo, {
      value: "abc",
      prefixIcon: "fas-star",
      prefixIconFor: "click",
      suffixIcon: "fas-star",
      suffixIconFor: "click",
      "onClick:prefix-icon": (...args: any[]) => pre.push(args),
      "onClick:suffix-icon": (...args: any[]) => suf.push(args),
    });
    await flush(20);
    clickLeft(m.el.querySelector(".icon-part.at-prefix")!);
    clickLeft(m.el.querySelector(".icon-part.at-suffix")!);
    await flush(20);
    expect(pre).toStrictEqual([[]]);
    expect(suf).toStrictEqual([[]]);

    const preRo: any[][] = [];
    const mRo = mountComp(TiInputCombo, {
      value: "abc",
      readonly: true,
      prefixIcon: "fas-star",
      prefixIconFor: "click",
      "onClick:prefix-icon": (...args: any[]) => preRo.push(args),
    });
    await flush(20);
    clickLeft(mRo.el.querySelector(".icon-part.at-prefix")!);
    await flush(20);
    expect(preRo).toStrictEqual([[]]);

    const clearIconEvents: any[][] = [];
    const mClear = mountComp(TiInputCombo, {
      value: "abc",
      prefixIcon: "fas-star",
      prefixIconFor: "clear",
      "onClick:prefix-icon": (...args: any[]) =>
        clearIconEvents.push(args),
    });
    await flush(20);
    clickLeft(mClear.el.querySelector(".icon-part.at-prefix")!);
    await flush(20);
    expect(clearIconEvents).toStrictEqual([]);
  });

  it("StepA Combo loadOptions receives piped query and guards readonly, missing and late loader", async () => {
    const qs: Array<string | null | undefined> = [];
    const loader = vi.fn(async (q?: string | null | undefined) => {
      qs.push(q);
      return [{ value: "ab", text: "AB" }];
    });
    const m = mountComp(TiInputCombo, { loadOptions: loader });
    await flush(15);
    const api = comboApi(m.rootVnode);
    await api.reloadOptionsData("  ab  ");
    await flush(10);
    expect(qs).toStrictEqual(["ab"]);
    expect(loader.mock.calls.length).toBe(1);

    const roLoader = vi.fn(async () => [{ value: "x", text: "X" }]);
    const mRo = mountComp(TiInputCombo, {
      readonly: true,
      loadOptions: roLoader,
    });
    await flush(15);
    const roApi = comboApi(mRo.rootVnode);
    await roApi.reloadOptionsData("x");
    await flush(10);
    expect(roLoader.mock.calls.length).toBe(0);
    expect(roApi.isOptionsDataShow.value).toBe(false);

    const lateLoader = vi.fn(async () => [{ value: "late", text: "Late" }]);
    const reactiveProps = reactive<Record<string, any>>({});
    const mLate = mountComp(TiInputCombo, () => reactiveProps);
    await flush(15);
    reactiveProps.loadOptions = lateLoader;
    await flush(15);
    const lateApi = comboApi(mLate.rootVnode);
    await lateApi.reloadOptionsData("x");
    await lateApi.tryReloadOptionsData("x");
    await flush(10);
    expect(lateLoader.mock.calls.length).toBe(0);
    expect(lateApi.isOptionsDataShow.value).toBe(false);
  });

  it("StepA Combo doc async loadOptions example smoke loads suggestions and emits val", async () => {
    const allRows = [
      { value: "CN", text: "China" },
      { value: "US", text: "USA" },
      { value: "UK", text: "United Kingdom" },
    ];
    const loadOptions = async (query?: string | null | undefined) => {
      const q = (query ?? "").toLowerCase();
      return allRows.filter((it) => it.text.toLowerCase().includes(q));
    };
    const conf: InputComboProps = { value: "", valueType: "val", loadOptions };
    const changes: any[] = [];
    const m = mountComp(TiInputCombo, {
      ...conf,
      onChange: (v: any) => changes.push(v),
    });
    await flush(20);
    const api = comboApi(m.rootVnode);
    await api.reloadOptionsData("china");
    await flush(10);
    expect(api.FilteredOptionsData.value).toHaveLength(1);
    expect(api.FilteredOptionsData.value[0].value).toBe("CN");
    api.setCurrentItem(api.FilteredOptionsData.value[0]);
    await api.tryNotifyChange("CN");
    await flush(10);
    expect(changes).toStrictEqual(["CN"]);
  });

  it("StepA InputGroup all and diff changeMode with ignoreNil false emit distinct exact payloads", async () => {
    const allOut = await mountInputGroupAndEmit(
      { value: { a: 1, b: 2, z: null }, fields: GROUP_FIELDS, changeMode: "all", ignoreNil: false },
      { a: 10, c: null, d: undefined, e: "" }
    );
    expect(allOut).toStrictEqual([
      { a: 10, b: 2, z: null, c: null, d: undefined, e: "" },
    ]);

    const diffOut = await mountInputGroupAndEmit(
      { value: { a: 1, b: 2, z: null }, fields: GROUP_FIELDS, changeMode: "diff", ignoreNil: false },
      { a: 10, c: null, d: undefined, e: "" }
    );
    expect(diffOut).toStrictEqual([
      { a: 10, c: null, d: undefined, e: "" },
    ]);
  });

  it("StepA InputGroup ignoreNil filters null/undefined in both modes, keeps empty string and defaults to all/false", async () => {
    for (const [changeMode, expected] of [
      ["all", { a: 10, b: 2, e: "" }],
      ["diff", { a: 10, e: "" }],
    ] as const) {
      const out = await mountInputGroupAndEmit(
        { value: { a: 1, b: 2, z: null }, fields: GROUP_FIELDS, changeMode, ignoreNil: true },
        { a: 10, c: null, d: undefined, e: "" }
      );
      expect(out).toStrictEqual([expected]);
      expect("c" in out[0]).toBe(false);
      expect("d" in out[0]).toBe(false);
      expect("z" in out[0]).toBe(false);
    }

    const defOut = await mountInputGroupAndEmit(
      { value: { a: 1, b: 2, z: null }, fields: GROUP_FIELDS },
      { a: 10, c: null, d: undefined, e: "" }
    );
    expect(defOut).toStrictEqual([
      { a: 10, b: 2, z: null, c: null, d: undefined, e: "" },
    ]);
  });
});
