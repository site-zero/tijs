// @vitest-environment happy-dom
import { createApp, defineComponent, h, nextTick, reactive } from "vue";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { installTiComponents, TiInputPicker, TiInputPickerInfo } from "@site0/tijs";
import {
  decodePickerValue,
  encodeManualPickerInput,
  encodePickerValue,
  filterPickerEntries,
  getPickerValueKey,
  normalizePickerPageSize,
} from "../../lib/input/picker/support";
import type { PickerOptionEntry } from "../../lib/input/picker/support";
import type {
  InputPickerProps,
  InputPickerQuery,
  InputPickerQueryResult,
} from "../../lib/input/picker/ti-input-picker-types";

const OPTIONS = [
  { value: "a", text: "Alpha", icon: "zmdi-star" },
  { value: "b", text: "Beta", icon: "zmdi-heart" },
  { value: "c", text: "Gamma", icon: "zmdi-flag" },
];

const cleanups: Array<() => void> = [];
const originalGetBoundingClientRect = HTMLElement.prototype.getBoundingClientRect;

beforeAll(() => {
  (globalThis as any).ResizeObserver = class {
    constructor(_cb: any) {}
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  (window as any).ResizeObserver = (globalThis as any).ResizeObserver;
  if (!(HTMLElement.prototype as any).scrollIntoView) {
    (HTMLElement.prototype as any).scrollIntoView = () => {};
  }
  HTMLElement.prototype.getBoundingClientRect = function () {
    const cls = this.getAttribute("class") || "";
    const width = cls.includes("table-cell") ? 200 : 800;
    const height = this.tagName === "MAIN" ? 360 : 32;
    return {
      width,
      height,
      top: 0,
      left: 0,
      right: width,
      bottom: height,
      x: 0,
      y: 0,
      toJSON() {
        return {};
      },
    } as DOMRect;
  };
});

afterEach(() => {
  while (cleanups.length) cleanups.pop()!();
  document
    .querySelectorAll(".ti-input-picker-modal-mask")
    .forEach((el) => el.remove());
  document.body.innerHTML = "";
  vi.useRealTimers();
  vi.restoreAllMocks();
});

async function flush(rounds = 6) {
  for (let i = 0; i < rounds; i++) {
    await Promise.resolve();
  }
  await nextTick();
  await Promise.resolve();
  await nextTick();
}

function clickLeft(el: Element | null) {
  expect(el).toBeTruthy();
  el!.dispatchEvent(
    new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })
  );
}

function mountPicker(
  props:
    | Record<string, any>
    | (() => Record<string, any>)
) {
  const changes: any[] = [];
  const selects: any[] = [];
  const order: string[] = [];
  const el = document.createElement("div");
  document.body.appendChild(el);
  const app = createApp(
    defineComponent({
      setup() {
        return () => {
          const p = typeof props === "function" ? props() : props;
          return h(TiInputPicker as any, {
            ...p,
            onChange: (v: any) => {
              changes.push(v);
              order.push("change");
              p.onChange?.(v);
            },
            onSelect: (v: any) => {
              selects.push(v);
              order.push("select");
              p.onSelect?.(v);
            },
          });
        };
      },
    })
  );
  installTiComponents(app);
  app.mount(el);
  cleanups.push(() => {
    app.unmount();
    el.remove();
  });
  const mask = () => document.querySelector(".ti-input-picker-modal-mask");
  const dialog = () =>
    document.querySelector(".ti-input-picker-dialog") as HTMLElement | null;
  const listItems = () =>
    Array.from(document.querySelectorAll(".part-view .list-item"));
  const search = () =>
    document.querySelector(".part-search-input") as HTMLInputElement | null;
  const ok = () =>
    document.querySelector(".ti-input-picker-dialog a.part-ok");
  const cancel = () =>
    document.querySelector(".ti-input-picker-dialog a.part-cancel");
  return {
    el,
    app,
    changes,
    selects,
    order,
    mask,
    dialog,
    listItems,
    search,
    ok,
    cancel,
    innerInput: () => el.querySelector("input") as HTMLInputElement,
    open: async () => {
      clickLeft(el.querySelector(".icon-part.at-suffix"));
      await flush();
    },
  };
}

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: any) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function entry(value: any, text: string): PickerOptionEntry {
  return {
    key: getPickerValueKey(value),
    rowKey: typeof value === "number" ? value : String(value),
    value,
    text,
    raw: { value, text },
  };
}

describe("TiInputPicker support pure functions", () => {
  it("decodes str/array values and preserves scalar types", () => {
    expect(decodePickerValue("", "str", true)).toEqual([]);
    expect(decodePickerValue(null, "str", true)).toEqual([]);
    expect(decodePickerValue(undefined, "array")).toEqual([]);
    expect(decodePickerValue("a, b", "str", true)).toEqual(["a", "b"]);
    expect(decodePickerValue(", a , ,b,", "str", true)).toEqual(["a", "b"]);
    expect(decodePickerValue("a,b", "str", false)).toEqual(["a,b"]);
    expect(decodePickerValue(1, "str", false)).toEqual([1]);
    const src = [1, "1"];
    const decodedArr = decodePickerValue(src, "array", true);
    expect(decodedArr).toEqual([1, "1"]);
    expect(decodedArr).not.toBe(src);
    expect(decodePickerValue("", "array")).toEqual([]);
    expect(decodePickerValue("x", "array")).toEqual(["x"]);
    expect(decodePickerValue(5, "array")).toEqual([5]);
  });

  it("encodes values with comma separator or array copy", () => {
    expect(encodePickerValue([], "str", true)).toBe("");
    expect(encodePickerValue(["a", "b"], "str", true)).toBe("a,b");
    expect(encodePickerValue([1, "2"], "str", true)).toBe("1,2");
    expect(encodePickerValue(["a", "b"], "str", false)).toBe("a");
    expect(encodePickerValue(["a"], "str", false)).toBe("a");
    const arr = ["a", "b"];
    const encoded = encodePickerValue(arr, "array", false) as any[];
    expect(encoded).toEqual(arr);
    expect(encoded).not.toBe(arr);
    expect(encodePickerValue([], "array", false)).toEqual([]);
    expect(getPickerValueKey(1)).not.toBe(getPickerValueKey("1"));
  });

  it("normalizes manual input and page sizes", () => {
    const opts = [{ text: "Apple", value: "apple" }];
    expect(encodeManualPickerInput("Apple", opts, "str", false)).toBe("apple");
    expect(encodeManualPickerInput("Apple", opts, "array", false)).toEqual([
      "apple",
    ]);
    expect(encodeManualPickerInput("xyz", opts, "str", false)).toBe("xyz");
    expect(encodeManualPickerInput("a, b,,", opts, "str", true)).toBe("a,b");
    expect(encodeManualPickerInput("xyz", opts, "array", true)).toEqual(["xyz"]);
    expect(encodeManualPickerInput("", opts, "str", true)).toBe("");
    expect(encodeManualPickerInput("", opts, "array", false)).toEqual([]);
    expect(normalizePickerPageSize(15)).toBe(15);
    expect(normalizePickerPageSize(0)).toBe(20);
    expect(normalizePickerPageSize(-5)).toBe(20);
    expect(normalizePickerPageSize(NaN)).toBe(20);
  });

  it("filters local entries case-insensitively by text or value", () => {
    const list = [entry("ap-1", "Alpha"), entry("bt-2", "Beta"), entry(9, "Nine")];
    expect(filterPickerEntries(list, "ALPHA")).toHaveLength(1);
    expect(filterPickerEntries(list, "bt-")[0].text).toBe("Beta");
    expect(filterPickerEntries(list, "  ")).toHaveLength(3);
    expect(filterPickerEntries(list, "")).toHaveLength(3);
  });
});

describe("TiInputPicker local dialog and draft contract", () => {
  it("opens by suffix icon, focuses search, shows display text, filters locally without pager, commits and cancels", async () => {
    const state = reactive({ value: "b" });
    const m = mountPicker(() => ({
      value: state.value,
      options: OPTIONS,
      placeholder: "Choose",
      onChange: (v: string) => {
        state.value = v;
      },
    }));
    await flush();
    expect(m.innerInput().value).toBe("Beta");
    expect(m.listItems()).toHaveLength(0);

    expect(m.innerInput().readOnly).toBe(false);
    await m.open();
    expect(m.dialog()).toBeTruthy();
    expect(document.querySelector(".ti-pager")).toBeNull();
    expect(document.activeElement).toBe(m.search());
    expect(m.listItems()).toHaveLength(3);
    expect(document.querySelector(".list-item.is-checked")?.textContent).toContain(
      "Beta"
    );

    const s = m.search()!;
    s.value = "GAM";
    s.dispatchEvent(new Event("input", { bubbles: true }));
    await flush();
    expect(m.listItems()).toHaveLength(1);
    expect(m.listItems()[0].textContent).toContain("Gamma");
    expect(document.querySelector(".ti-pager")).toBeNull();

    s.value = "  ";
    s.dispatchEvent(new Event("input", { bubbles: true }));
    await flush();
    expect(m.listItems()).toHaveLength(3);

    // 选择 Alpha 后取消：不提交且再次打开草稿重置
    clickLeft(m.listItems()[0]);
    await flush();
    clickLeft(m.cancel());
    await flush();
    expect(m.mask()).toBeNull();
    expect(m.changes).toEqual([]);
    expect(m.selects).toEqual([]);
    expect(m.innerInput().value).toBe("Beta");

    await m.open();
    expect(m.listItems()).toHaveLength(3);
    clickLeft(m.listItems()[2]); // Gamma -> c
    await flush();
    clickLeft(m.ok());
    await flush();
    expect(m.mask()).toBeNull();
    expect(m.changes).toEqual(["c"]);
    expect(m.selects).toEqual([OPTIONS[2]]);
    expect(m.order).toEqual(["change", "select"]);
    expect(state.value).toBe("c");
    expect(m.innerInput().value).toBe("Gamma");

    // 原值未变点确定不再 emit change
    await m.open();
    clickLeft(m.ok());
    await flush();
    expect(m.changes).toEqual(["c"]);
  });

  it("supports multi str comma join in click order, array copy, clear button and clearable/readonly visibility", async () => {
    const m = mountPicker({
      value: "b,a",
      multi: true,
      valueType: "str",
      options: OPTIONS,
    });
    await flush();
    await m.open();
    clickLeft(m.listItems()[2]); // append c -> b,a,c
    await flush();
    clickLeft(m.listItems()[1]); // remove b -> a,c
    await flush();
    clickLeft(m.ok());
    await flush();
    expect(m.changes).toEqual(["a,c"]);
    expect(m.selects[0]).toEqual([OPTIONS[0], OPTIONS[2]]);

    const arr = mountPicker({
      value: [],
      multi: true,
      valueType: "array",
      options: OPTIONS,
    });
    await flush();
    await arr.open();
    clickLeft(arr.listItems()[1]);
    clickLeft(arr.listItems()[0]);
    await flush();
    clickLeft(arr.ok());
    await flush();
    expect(arr.changes).toEqual([["b", "a"]]);
    expect(arr.selects[0]).toEqual([OPTIONS[1], OPTIONS[0]]);

    // 清除选择发空数组（受控当前值非空）
    const clearState = reactive({ value: ["b", "a"] });
    const clearableArr = mountPicker(() => ({
      value: clearState.value,
      multi: true,
      valueType: "array",
      options: OPTIONS,
      onChange: (v: any) => {
        clearState.value = v;
      },
    }));
    await flush();
    await clearableArr.open();
    clickLeft(document.querySelector("a.part-clear"));
    await flush();
    expect(clearableArr.changes).toEqual([[]]);
    expect(clearableArr.selects).toEqual([]);
    expect(clearableArr.mask()).toBeNull();

    // 空值再清除不重复发 change
    const emptyArr = mountPicker({
      value: [],
      multi: true,
      valueType: "array",
      options: OPTIONS,
    });
    await flush();
    await emptyArr.open();
    clickLeft(document.querySelector("a.part-clear"));
    await flush();
    expect(emptyArr.changes).toEqual([]);

    const noClear = mountPicker({ clearable: false, options: OPTIONS });
    await flush();
    await noClear.open();
    expect(document.querySelector(".part-clear")).toBeNull();
    clickLeft(document.querySelector(".part-close"));
    await flush();

    const roClear = mountPicker({ readonly: true, options: OPTIONS });
    await flush();
    await roClear.open();
    expect(roClear.mask()).toBeNull();
  });

  it("distinguishes numeric 1 and string '1' in draft values", async () => {
    const opts = [
      { value: 1, text: "NumOne" },
      { value: "1", text: "StrOne" },
    ];
    const m = mountPicker({
      value: [],
      multi: true,
      valueType: "array",
      options: opts,
    });
    await flush();
    await m.open();
    clickLeft(m.listItems()[0]);
    clickLeft(m.listItems()[1]);
    await flush();
    clickLeft(m.ok());
    await flush();
    expect(m.changes[0]).toHaveLength(2);
    expect(m.changes[0][0]).toBe(1);
    expect(typeof m.changes[0][0]).toBe("number");
    expect(m.changes[0][1]).toBe("1");
    expect(typeof m.changes[0][1]).toBe("string");
  });

  it("handles single double click, multi double click not closing, Esc, close X, mask click rules", async () => {
    const single = mountPicker({ value: "", options: OPTIONS });
    await flush();
    await single.open();
    single
      .listItems()[1]
      .dispatchEvent(new MouseEvent("dblclick", { bubbles: true, cancelable: true }));
    await flush();
    expect(single.mask()).toBeNull();
    expect(single.changes).toEqual(["b"]);
    expect(single.selects).toEqual([OPTIONS[1]]);

    const multi = mountPicker({ multi: true, options: OPTIONS, value: "a" });
    await flush();
    await multi.open();
    multi
      .listItems()[2]
      .dispatchEvent(new MouseEvent("dblclick", { bubbles: true, cancelable: true }));
    await flush();
    expect(multi.mask()).toBeTruthy();
    expect(multi.changes).toEqual([]);
    clickLeft(multi.cancel());
    await flush();

    // Esc 取消
    await single.open();
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
    );
    await flush();
    expect(single.mask()).toBeNull();
    expect(single.changes).toEqual(["b"]);

    // 默认点击遮罩不关闭，配置 clickMaskToClose=true 后关闭
    await single.open();
    clickLeft(single.mask());
    await flush();
    expect(single.mask()).toBeTruthy();
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
    );
    await flush();
    expect(single.mask()).toBeNull();

    const maskClosable = mountPicker({
      options: OPTIONS,
      dialog: { clickMaskToClose: true },
    });
    await flush();
    await maskClosable.open();
    clickLeft(maskClosable.mask());
    await flush();
    expect(maskClosable.mask()).toBeNull();
  });

  it("applies readonly, input customization, custom suffixIconFor callback and clear icon", async () => {
    const ro = mountPicker({ value: "a", options: OPTIONS, readonly: true });
    await flush();
    expect(ro.innerInput().readOnly).toBe(true);
    clickLeft(ro.el.querySelector(".icon-part.at-suffix"));
    await flush();
    expect(ro.mask()).toBeNull();

    const custom = mountPicker({
      placeholder: "Top placeholder",
      options: OPTIONS,
      input: { placeholder: "Inner placeholder", suffixIcon: "zmdi-settings" },
    });
    await flush();
    expect(custom.innerInput().placeholder).toBe("Inner placeholder");
    expect(custom.el.querySelector(".icon-part.at-suffix")?.innerHTML).toContain(
      "zmdi-settings"
    );

    const calls: any[] = [];
    const fnSuffix = mountPicker({
      options: OPTIONS,
      input: {
        suffixIconFor: (api: any) => {
          calls.push(api);
        },
      },
    });
    await flush();
    clickLeft(fnSuffix.el.querySelector(".icon-part.at-suffix"));
    await flush();
    expect(calls).toHaveLength(1);
    expect(fnSuffix.mask()).toBeNull();

    const clearIcon = mountPicker({
      value: "a",
      options: OPTIONS,
      input: { suffixIconFor: "clear" },
    });
    await flush();
    clickLeft(clearIcon.el.querySelector(".icon-part.at-suffix"));
    await flush();
    expect(clearIcon.changes).toEqual([""]);
    expect(clearIcon.mask()).toBeNull();
  });

  it("normalizes manual typing via TiInput change for str and array", async () => {
    const s = mountPicker({ value: "a", options: OPTIONS });
    await flush();
    const input = s.innerInput();
    for (const v of ["xyz", "Gamma", ""]) {
      input.value = v;
      input.dispatchEvent(new Event("change", { bubbles: true }));
      await flush(10);
    }
    expect(s.changes).toEqual(["xyz", "c", ""]);

    const arr = mountPicker({ value: [], valueType: "array", options: OPTIONS });
    await flush();
    const ai = arr.innerInput();
    ai.value = "manual";
    ai.dispatchEvent(new Event("change", { bubbles: true }));
    await flush(10);
    expect(arr.changes).toEqual([["manual"]]);
  });

  it("supports list/table/pager/dialog custom props and auto table mode", async () => {
    const lst = mountPicker({
      options: OPTIONS,
      list: {
        showIndexFrom: 5,
        textFormat: "<b>${text}</b>",
        data: [{ value: "bad", text: "Bogus" }],
      },
    });
    await flush();
    await lst.open();
    expect(lst.listItems()).toHaveLength(3);
    expect(lst.listItems()[0].querySelector(".as-index")?.textContent?.trim()).toBe(
      "5"
    );
    expect(lst.listItems()[0].innerHTML).toContain("<b>Alpha</b>");
    expect(lst.listItems()[0].textContent).not.toContain("Bogus");
    clickLeft(lst.cancel());
    await flush();

    const rows = [
      { code: "CN", name: "China", category: "Asia" },
      { code: "JP", name: "Japan", category: "Asia" },
    ];
    const tbl = mountPicker({
      options: rows,
      getValue: "code",
      getText: "name",
      multi: true,
      valueType: "array",
      table: {
        columns: [
          { name: "code", title: "Code" },
          { name: "name", title: "Name" },
          { name: "category", title: "Category" },
        ],
      },
      dialog: { title: "Pick country", width: "640px" },
    });
    await flush();
    await tbl.open();
    expect(document.querySelector(".ti-table")).toBeTruthy();
    expect(document.querySelector(".part-view .ti-list")).toBeNull();
    expect(
      document.querySelector(".ti-input-picker-dialog .part-title")?.textContent
    ).toBe("Pick country");
    expect(
      (document.querySelector(".ti-input-picker-dialog") as HTMLElement).style
        .width
    ).toBe("640px");
    const headTexts = Array.from(
      document.querySelectorAll(".ti-table .head-text")
    ).map((el) => el.textContent);
    expect(headTexts).toEqual(["Code", "Name", "Category"]);
    const row0 = document.querySelector(
      '.ti-table [row-index="0"]'
    ) as HTMLElement;
    const row1 = document.querySelector(
      '.ti-table [row-index="1"]'
    ) as HTMLElement;
    clickLeft(row0);
    clickLeft(row1);
    await flush();
    clickLeft(tbl.ok());
    await flush();
    expect(tbl.changes).toEqual([["CN", "JP"]]);
    expect(tbl.selects[0]).toEqual([rows[0], rows[1]]);

    // 表格未传 columns 时使用兜底列
    const autoCols = mountPicker({
      options: rows,
      viewMode: "table",
    });
    await flush();
    await autoCols.open();
    expect(document.querySelector(".ti-table")).toBeTruthy();
    expect(
      document.querySelectorAll(".ti-table .head-text").length
    ).toBeGreaterThan(0);
  });
});

describe("TiInputPicker remote query mode", () => {
  const page1 = [
    { value: "p1a", text: "Page1 Alpha" },
    { value: "p1b", text: "Page1 Beta" },
  ];
  const page2 = [
    { value: "p2a", text: "Page2 Alpha" },
    { value: "p2b", text: "Page2 Beta" },
  ];

  it("runs immediate initial query with vars, renders pager, debounces keyword to 300ms and resets page to 1", async () => {
    vi.useFakeTimers();
    const calls: InputPickerQuery[] = [];
    const query = vi.fn(async (q: InputPickerQuery) => {
      calls.push({ ...q });
      return { data: page1, totalCount: 45, count: 2 };
    });
    const m = mountPicker({
      query,
      queryVars: { scope: "demo" },
      pager: { mode: "button", brief: false },
    });
    await flush();
    await m.open();
    expect(query).toHaveBeenCalledTimes(1);
    expect(calls[0]).toStrictEqual({
      keyword: "",
      pageNumber: 1,
      pageSize: 20,
      vars: { scope: "demo" },
    });
    expect(document.querySelector(".ti-pager")).toBeTruthy();
    expect(document.querySelector(".ti-pager.mode-button")).toBeTruthy();
    await flush();

    // 翻第 2 页
    clickLeft(document.querySelector(".ti-pager .part.tail a.b"));
    await flush();
    expect(calls.at(-1)?.pageNumber).toBe(2);

    // 防抖 300ms 且重置第 1 页
    const s = m.search()!;
    s.value = "a";
    s.dispatchEvent(new Event("input", { bubbles: true }));
    s.value = "al";
    s.dispatchEvent(new Event("input", { bubbles: true }));
    await flush();
    expect(query).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(299);
    expect(query).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(1);
    await flush();
    expect(query).toHaveBeenCalledTimes(3);
    expect(calls.at(-1)?.keyword).toBe("al");
    expect(calls.at(-1)?.pageNumber).toBe(1);
    expect(calls.at(-1)?.pageSize).toBe(20);

    // 修改页大小重置页码为 1（先翻页再改页大小）
    clickLeft(document.querySelector(".ti-pager .part.tail a.b"));
    await flush();
    expect(calls.at(-1)?.pageNumber).toBe(2);
    const pagerVm = (document.querySelector(".ti-pager") as any)
      .__vueParentComponent;
    pagerVm.emit("change-page-size", 50);
    await flush();
    expect(calls.at(-1)).toMatchObject({ pageNumber: 1, pageSize: 50 });
  });

  it("drops out-of-order slow responses and ignores responses after dialog closes", async () => {
    vi.useFakeTimers();
    const d1 = deferred<InputPickerQueryResult>();
    const d2 = deferred<InputPickerQueryResult>();
    const query = vi
      .fn()
      .mockImplementationOnce(() => d1.promise)
      .mockImplementationOnce(() => d2.promise)
      .mockImplementation(() =>
        Promise.resolve({ data: page1, totalCount: 2 })
      );
    const m = mountPicker({ query });
    await flush();
    await m.open();
    expect(document.querySelector(".part-loading")).toBeTruthy();

    const s = m.search()!;
    s.value = "fast";
    s.dispatchEvent(new Event("input", { bubbles: true }));
    vi.advanceTimersByTime(300);
    expect(query).toHaveBeenCalledTimes(2);

    d2.resolve({ data: page2, totalCount: 2 });
    await flush(12);
    expect(document.querySelector(".part-view")?.textContent).toContain(
      "Page2 Alpha"
    );
    expect(document.querySelector(".part-loading")).toBeNull();

    d1.resolve({ data: [{ value: "slow", text: "SLOW_OLD" }], totalCount: 99 });
    await flush(12);
    expect(document.querySelector(".part-view")?.textContent).toContain(
      "Page2 Alpha"
    );
    expect(document.querySelector(".part-view")?.textContent).not.toContain(
      "SLOW_OLD"
    );

    // 关闭后迟到响应不写入
    await m.open();
    // open 会复用 mockImplementation 的 page1，关闭后不再发请求验证 DOM 无残留
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
    );
    await flush();
    expect(m.mask()).toBeNull();
  });

  it("invalidates an in-flight first response when dialog closes before resolving", async () => {
    const d = deferred<InputPickerQueryResult>();
    const query = vi.fn().mockImplementationOnce(() => d.promise);
    const m = mountPicker({ query, value: "a" });
    await flush();
    await m.open();
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
    );
    await flush();
    d.resolve({ data: [{ value: "late", text: "LATE_ROW" }], totalCount: 1 });
    await flush(10);
    expect(m.mask()).toBeNull();
    expect(document.body.textContent).not.toContain("LATE_ROW");
    expect(m.changes).toEqual([]);
  });

  it("shows error state on reject and recovers via retry without unhandled rejection", async () => {
    const query = vi
      .fn()
      .mockRejectedValueOnce(new Error("network boom"))
      .mockResolvedValueOnce({ data: page1, totalCount: 2 });
    const m = mountPicker({ query });
    await flush();
    await m.open();
    await flush(12);
    expect(document.querySelector(".part-error")?.textContent).toContain(
      "Query failed"
    );
    const retry = document.querySelector("a.part-retry") as HTMLElement;
    expect(retry).toBeTruthy();
    clickLeft(retry);
    await flush(12);
    expect(query).toHaveBeenCalledTimes(2);
    expect(document.querySelector(".part-error")).toBeNull();
    expect(document.querySelector(".part-view")?.textContent).toContain(
      "Page1 Alpha"
    );
    clickLeft(m.cancel());
    await flush();
  });

  it("keeps cross-page multi selections, caches raw rows and encodes str and array", async () => {
    for (const valueType of ["str", "array"] as const) {
      const query = vi.fn(async (q: InputPickerQuery) => {
        return q.pageNumber === 1
          ? { data: page1, totalCount: 4, pageCount: 2, count: 2 }
          : { data: page2, totalCount: 4, pageCount: 2, count: 2 };
      });
      const state = reactive<any>({ value: valueType === "str" ? "" : [] });
      const m = mountPicker(() => ({
        query,
        multi: true,
        valueType,
        value: state.value,
        onChange: (v: any) => {
          state.value = v;
        },
      }));
      await flush();
      await m.open();
      await flush(12);
      expect(document.querySelector(".ti-pager")).toBeTruthy();
      clickLeft(m.listItems()[0]); // p1a
      await flush();
      clickLeft(document.querySelector(".ti-pager .part.tail a.b"));
      await flush(12);
      expect(m.listItems()[0].textContent).toContain("Page2 Alpha");
      clickLeft(m.listItems()[0]); // p2a 跨页保留
      await flush();
      clickLeft(m.ok());
      await flush();
      expect(m.changes[0]).toEqual(
        valueType === "str" ? "p1a,p2a" : ["p1a", "p2a"]
      );
      expect(m.selects[0]).toEqual([page1[0], page2[0]]);
      await flush(10);
      expect(m.innerInput().value).toBe("Page1 Alpha, Page2 Alpha");
    }
  });

  it("passes dynamic pager props overriding static pager totalCount/pageNumber", async () => {
    const query = vi.fn(async () => ({
      data: page1,
      totalCount: 45,
      count: 2,
    }));
    const m = mountPicker({
      query,
      pager: { totalCount: 999, pageNumber: 99, brief: false },
    });
    await flush();
    await m.open();
    await flush(10);
    const pagerProps = (document.querySelector(".ti-pager") as any)
      .__vueParentComponent.props;
    expect(pagerProps.totalCount).toBe(45);
    expect(pagerProps.pageNumber).toBe(1);
    expect(pagerProps.pageCount).toBe(3);
  });
});

describe("TiInputPicker metadata examples", () => {
  it("removes scaffold tag and provides >=4 independent renderable examples", async () => {
    expect((TiInputPickerInfo.tags ?? [])).not.toContain("scaffold");
    expect(TiInputPickerInfo.group).toBe("form-select");
    const examples = TiInputPickerInfo.exampleProps ?? [];
    expect(examples.length).toBeGreaterThanOrEqual(4);
    const names = examples.map((e) => e.name);
    expect(names).toContain(TiInputPickerInfo.defaultProps);

    for (const ex of examples) {
      const c1 = typeof ex.comConf === "function" ? ex.comConf() : ex.comConf;
      const c2 = typeof ex.comConf === "function" ? ex.comConf() : ex.comConf;
      if (typeof ex.comConf === "function") {
        expect(c1).not.toBe(c2);
        if ((c1 as InputPickerProps).query) {
          expect((c1 as InputPickerProps).query).not.toBe(
            (c2 as InputPickerProps).query
          );
        }
      }
      const el = document.createElement("div");
      document.body.appendChild(el);
      const app = createApp({
        render: () => h(TiInputPicker as any, c1 as InputPickerProps),
      });
      installTiComponents(app);
      app.mount(el);
      await flush();
      expect(el.querySelector(".ti-input-picker")).toBeTruthy();
      expect(el.querySelector(".ti-input-box")).toBeTruthy();
      app.unmount();
      el.remove();
    }
  });
});


//-----------------------------------------------------
// 审核回归：行内交互控件不被祖先捕获吞掉、pageSize 取整、根 className/style
//-----------------------------------------------------
describe("TiInputPicker review regression fixes", () => {
  const flush = async () => {
    for (let i = 0; i < 3; i++) await nextTick();
    await new Promise((r) => setTimeout(r, 0));
  };
  const fireClick = (el: Element) => {
    el.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })
    );
  };

  it("normalizePickerPageSize 先向下取整再判断下限，0.5 不会变成 0", async () => {
    const { normalizePickerPageSize } = await import(
      "../../lib/input/picker/support"
    );
    expect(normalizePickerPageSize(0.5)).toBe(20);
    expect(normalizePickerPageSize(2.7)).toBe(2);
    expect(normalizePickerPageSize(0)).toBe(20);
    expect(normalizePickerPageSize(-3)).toBe(20);
  });

  it("点击行内 button 与 .as-indicator 触发自身监听器且不改变草稿选中（确定不 emit）", async () => {
    const options = [
      { value: "a", text: "Alpha" },
      { value: "b", text: "Beta" },
    ];
    const m = mountPicker({ value: "a", options });
    await m.open();
    expect(m.listItems().length).toBe(2);

    let btnClicks = 0;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "inner-probe-btn";
    btn.textContent = "action";
    btn.addEventListener("click", () => {
      btnClicks += 1;
    });
    m.listItems()[0].appendChild(btn);
    fireClick(btn);
    await flush();
    expect(btnClicks).toBe(1);

    let indicatorClicks = 0;
    const ind = document.createElement("span");
    ind.className = "as-indicator";
    ind.addEventListener("click", () => {
      indicatorClicks += 1;
    });
    m.listItems()[0].appendChild(ind);
    fireClick(ind);
    await flush();
    expect(indicatorClicks).toBe(1);

    // 草稿未因行内按钮/箭头点击被切换为 b，点确定不应产生 change
    fireClick(m.ok()!);
    await flush();
    expect(m.changes).toEqual([]);
  });

  it("根元素合并消费 className 与 style", async () => {
    const m = mountPicker({
      value: "a",
      options: [{ value: "a", text: "Alpha" }],
      className: "picker-root-review-cls",
      style: { paddingLeft: "9px" },
    });
    const rootEl = m.el.querySelector(".ti-input-picker") as HTMLElement;
    expect(rootEl.classList.contains("picker-root-review-cls")).toBe(true);
    expect(rootEl.style.paddingLeft).toBe("9px");
  });
});
