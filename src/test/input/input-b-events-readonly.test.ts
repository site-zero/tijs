// @vitest-environment happy-dom
import { createApp, defineComponent, h, nextTick, ref } from "vue";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  Dicts,
  TiMultiDroplist,
  TiMultiDroplistInfo,
  TiTransfer,
  TiTransferInfo,
  TiInputPicker,
  type TransferProps,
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

const MD_OPTIONS = [
  { value: "otter", text: "Otter" },
  { value: "cow", text: "Cow" },
  { value: "dove", text: "Dove" },
];

function mountMulti(props: Record<string, any>) {
  const emitted: any[] = [];
  const m = mountComp(TiMultiDroplist, {
    ...props,
    onChange: (v: any) => emitted.push(v),
  });
  const optionList = () => {
    const lists = findVnodes(
      m.rootVnode,
      (v) => v.component && v.props?.multi === true
    );
    expect(lists.length).toBe(1);
    return lists[0];
  };
  return { ...m, emitted, optionList };
}

async function openMulti(el: HTMLElement) {
  clickLeft(el.querySelector(".part-main")!);
  await flush(60);
}

function transferLists(rootVnode: any) {
  const lists = findVnodes(
    rootVnode,
    (v) => v.component && v.props?.multi === true
  );
  expect(lists).toHaveLength(2);
  return lists;
}

function transferSelBarItems(rootVnode: any) {
  const bars = findVnodes(
    rootVnode,
    (v) =>
      v.component &&
      Array.isArray(v.component.props?.items) &&
      v.component.props.items[0]?.icon === "fas-arrow-up-long"
  );
  expect(bars).toHaveLength(1);
  return bars[0].component.props.items;
}

describe("T-INPUT-B File 1: Picker, Transfer, MultiDroplist", () => {
  it("StepA Picker resolves value display text and readonly blocks suffix dialog", async () => {
    const value = ref("cow");
    const readonly = ref(false);
    const { el } = mountComp(TiInputPicker, () => ({
      value: value.value,
      options: MD_OPTIONS,
      readonly: readonly.value,
    }));
    await flush(20);
    const input = el.querySelector("input") as HTMLInputElement;
    expect(input.value).toBe("Cow");
    clickLeft(el.querySelector(".icon-part.at-suffix")!);
    await flush(20);
    const dialog = document.querySelector(".ti-input-picker-dialog");
    expect(dialog).not.toBeNull();
    (document.querySelector(".ti-input-picker-dialog a.part-cancel") as HTMLElement).click();
    await flush(20);
    expect(document.querySelector(".ti-input-picker-dialog")).toBeNull();
    readonly.value = true;
    await flush(20);
    clickLeft(el.querySelector(".icon-part.at-suffix")!);
    await flush(20);
    expect(document.querySelector(".ti-input-picker-dialog")).toBeNull();
    expect(input.readOnly).toBe(true);
  });

  it("StepA MultiDroplist cancel rolls back staged selection without change", async () => {
    const m = mountMulti({ value: ["otter"], options: MD_OPTIONS });
    await flush(20);
    await openMulti(m.el);
    m.optionList().component.emit("select", {
      checkedIds: ["cow"],
      currentId: "cow",
    });
    await flush(40);
    expect(m.emitted).toStrictEqual([]);
    expect(m.el.querySelector(".part-main")!.textContent).toContain("Cow");
    clickLeft(m.el.querySelectorAll(".part-options footer a")[1]);
    await flush(60);
    expect(m.emitted).toStrictEqual([]);
    expect(m.el.querySelector(".part-options")).toBeNull();
    expect(m.el.querySelector(".part-main")!.textContent).toContain("Otter");
    expect(m.el.querySelector(".part-main")!.textContent).not.toContain("Cow");
  });

  it("StepA MultiDroplist mask commits staged ids, empty array on uncheck-all and skips unchanged", async () => {
    const a = mountMulti({ value: ["otter"], options: MD_OPTIONS });
    await flush(20);
    await openMulti(a.el);
    a.optionList().component.emit("select", {
      checkedIds: ["cow"],
      currentId: "cow",
    });
    await flush(40);
    expect(a.emitted).toStrictEqual([]);
    clickLeft(a.el.querySelector(".part-mask")!);
    await flush(40);
    expect(a.emitted).toStrictEqual([["cow"]]);
    expect(a.el.querySelector(".part-options")).toBeNull();

    const b = mountMulti({ value: ["otter"], options: MD_OPTIONS });
    await flush(20);
    await openMulti(b.el);
    b.optionList().component.emit("select", {
      checkedIds: [],
      currentId: undefined,
    });
    await flush(40);
    clickLeft(b.el.querySelector(".part-mask")!);
    await flush(40);
    expect(b.emitted).toHaveLength(1);
    expect(b.emitted[0]).toStrictEqual([]);
    expect(b.emitted[0]).not.toBeNull();

    const c = mountMulti({ value: ["otter"], options: MD_OPTIONS });
    await flush(20);
    await openMulti(c.el);
    clickLeft(c.el.querySelector(".part-mask")!);
    await flush(40);
    expect(c.emitted).toStrictEqual([]);
    expect(c.el.querySelector(".part-options")).toBeNull();
  });

  it("StepA MultiDroplist clear emits null only when changed and keeps dropdown open", async () => {
    const a = mountMulti({ value: null, options: MD_OPTIONS });
    await flush(20);
    await openMulti(a.el);
    clickLeft(a.el.querySelectorAll(".part-options footer a")[0]);
    await flush(30);
    expect(a.emitted).toStrictEqual([]);
    expect(a.el.querySelector(".part-options")).not.toBeNull();

    const b = mountMulti({ value: undefined, options: MD_OPTIONS });
    await flush(20);
    await openMulti(b.el);
    clickLeft(b.el.querySelectorAll(".part-options footer a")[0]);
    await flush(30);
    expect(b.emitted).toStrictEqual([null]);
    expect(b.el.querySelector(".part-options")).not.toBeNull();

    const c = mountMulti({ value: ["otter"], options: MD_OPTIONS });
    await flush(20);
    await openMulti(c.el);
    clickLeft(c.el.querySelectorAll(".part-options footer a")[0]);
    await flush(30);
    expect(c.emitted).toStrictEqual([null]);
    expect(c.el.querySelector(".part-options")).not.toBeNull();
  });

  it("StepA MultiDroplist showOptionKeyword legacy precedence and boolean modes", async () => {
    const cases: Array<[Record<string, any>, number, boolean]> = [
      [{ showOptionKeyword: 7 }, 2, true],
      [{ showOptionKeyword: 7 }, 1, true],
      [{ showOptionKeyword: 0 }, 2, true],
      [{ showOptionKeyword: false }, 2, false],
      [{ showOptionKeyword: true }, 2, true],
      [{}, 2, true],
      [{ showOptionKeyword: 7 }, 0, false],
    ];
    for (const [conf, count, expected] of cases) {
      const m = mountMulti({
        options: MD_OPTIONS.slice(0, count),
        ...conf,
      });
      await flush(20);
      await openMulti(m.el);
      expect(!!m.el.querySelector(".part-options header .keyword input")).toBe(
        expected
      );
    }
  });

  it("StepA MultiDroplist remote flags load full data because open passes no hint", async () => {
    const qHints: any[] = [];
    const d = Dicts.createDict(
      Dicts.makeDictOptions({
        data: [
          { value: "CN", text: "China" },
          { value: "US", text: "USA" },
        ],
        query: async (_d: any, hint: any) => {
          qHints.push(hint);
          return [{ value: "CN", text: "China" }];
        },
        value: "value",
        text: "text",
      }),
      "t-input-b-md-remote-dict"
    );
    const qSpy = vi.spyOn(d, "queryData");
    const gSpy = vi.spyOn(d, "getData");

    const run = async (flags: Record<string, any>) => {
      qSpy.mockClear();
      gSpy.mockClear();
      qHints.length = 0;
      const m = mountMulti({ options: "t-input-b-md-remote-dict", ...flags });
      await flush(20);
      await openMulti(m.el);
      return {
        queryCalls: qSpy.mock.calls.length,
        firstHint: qSpy.mock.calls[0]?.[0],
        getDataCalls: gSpy.mock.calls.length,
        customHints: [...qHints],
      };
    };

    expect(await run({})).toStrictEqual({
      queryCalls: 0,
      firstHint: undefined,
      getDataCalls: 1,
      customHints: [],
    });
    expect(await run({ tipUseHint: true })).toStrictEqual({
      queryCalls: 0,
      firstHint: undefined,
      getDataCalls: 1,
      customHints: [],
    });
    const forced = await run({ tipUseHint: true, forceCookHint: true });
    expect(forced.queryCalls).toBe(1);
    expect(forced.firstHint).toBeUndefined();
    expect(forced.getDataCalls).toBe(1);
    expect(forced.customHints).toStrictEqual([]);
  });

  it("StepA MultiDroplist registry exampleProps matches enabled simple/with_icon/with_tip", () => {
    const names = (TiMultiDroplistInfo.exampleProps ?? []).map((e: any) => e.name);
    expect(names).toStrictEqual(["simple", "with_icon", "with_tip"]);
  });

  it("StepA Transfer non-readonly assign, remove, move and clear emit expected arrays", async () => {
    const changes: any[] = [];
    const ok2 = mountComp(TiTransfer, {
      value: ["cow", "dove"],
      options: [
        { value: "hippo", text: "Hippo" },
        { value: "cow", text: "Cow" },
        { value: "dove", text: "Dove" },
      ],
      onChange: (v: any) => changes.push(v),
    });
    await flush(60);
    const lists = transferLists(ok2.rootVnode);
    lists[0].component.emit("select", { checkedIds: ["hippo"] });
    await flush(10);
    clickLeft(ok2.el.querySelectorAll(".part-actions a")[0]);
    await flush(10);
    expect(changes).toStrictEqual([["cow", "dove", "hippo"]]);

    const moveOut: any[] = [];
    const m2 = mountComp(TiTransfer, {
      value: ["a", "b", "c"],
      options: [
        { value: "a", text: "A" },
        { value: "b", text: "B" },
        { value: "c", text: "C" },
      ],
      onChange: (v: any) => moveOut.push(v),
    });
    await flush(60);
    const ml2 = transferLists(m2.rootVnode);
    ml2[1].component.emit("select", { checkedIds: ["c"] });
    await flush(10);
    clickLeft(m2.el.querySelectorAll(".part-actions a")[1]);
    await flush(10);
    expect(moveOut).toStrictEqual([["a", "b"]]);

    const sortOut: any[] = [];
    const m3 = mountComp(TiTransfer, {
      value: ["a", "b", "c"],
      options: [
        { value: "a", text: "A" },
        { value: "b", text: "B" },
        { value: "c", text: "C" },
      ],
      onChange: (v: any) => sortOut.push(v),
    });
    await flush(60);
    const ml3 = transferLists(m3.rootVnode);
    ml3[1].component.emit("select", { checkedIds: ["c"] });
    await flush(10);
    const items = transferSelBarItems(m3.rootVnode);
    items[0].action();
    await flush(10);
    items[1].action();
    await flush(10);
    items[2].action();
    await flush(10);
    expect(sortOut).toStrictEqual([["a", "c", "b"], ["a", "b", "c"], []]);
  });

  it("StepB Picker normalizes manual change into encoded value contract", async () => {
    const changes: any[] = [];
    const { el } = mountComp(TiInputPicker, {
      value: "abc",
      valueType: "str",
      onChange: (v: any) => changes.push(v),
    });
    await flush(20);
    const input = el.querySelector("input") as HTMLInputElement;
    for (const v of ["xyz", "", "42"]) {
      input.value = v;
      input.dispatchEvent(new Event("change", { bubbles: true }));
      await flush(20);
    }
    expect(changes).toStrictEqual(["xyz", "", "42"]);

    const arrChanges: any[] = [];
    const arr = mountComp(TiInputPicker, {
      value: [],
      valueType: "array",
      multi: true,
      onChange: (v: any) => arrChanges.push(v),
    });
    await flush(20);
    const arrInput = arr.el.querySelector("input") as HTMLInputElement;
    arrInput.value = "a, b";
    arrInput.dispatchEvent(new Event("change", { bubbles: true }));
    await flush(20);
    expect(arrChanges).toStrictEqual([["a, b"]]);
  });

  it("StepB Transfer readonly blocks every mutation entry and reacts to dynamic toggle", async () => {
    const emitted: any[] = [];
    const ro = ref(true);
    const { el, rootVnode } = mountComp(TiTransfer, () => ({
      value: ["cow", "dove"],
      options: [
        { value: "hippo", text: "Hippo" },
        { value: "cow", text: "Cow" },
        { value: "dove", text: "Dove" },
      ],
      readonly: ro.value,
      onChange: (v: any) => emitted.push(v),
    }));
    await flush(60);
    const lists = transferLists(rootVnode);
    lists[0].component.emit("select", { checkedIds: ["hippo"] });
    lists[1].component.emit("select", { checkedIds: ["cow"] });
    await flush(10);
    const btns = el.querySelectorAll(".part-actions a");
    clickLeft(btns[0]);
    clickLeft(btns[1]);
    lists[0].component.emit("open", { value: "hippo" });
    lists[1].component.emit("open", { value: "cow" });
    await flush(10);
    for (const item of transferSelBarItems(rootVnode)) item.action();
    await flush(10);
    expect(emitted).toStrictEqual([]);
    expect(btns[0].classList.contains("is-disabled")).toBe(true);
    expect(btns[0].classList.contains("is-enabled")).toBe(false);

    ro.value = false;
    await flush(20);
    lists[0].component.emit("select", { checkedIds: ["hippo"] });
    await flush(10);
    clickLeft(el.querySelectorAll(".part-actions a")[0]);
    await flush(10);
    expect(emitted).toStrictEqual([["cow", "dove", "hippo"]]);

    ro.value = true;
    await flush(20);
    for (const item of transferSelBarItems(rootVnode)) item.action();
    await flush(10);
    expect(emitted).toStrictEqual([["cow", "dove", "hippo"]]);
  });

  it("StepB Transfer icon_tip source example has real icon/tip options and renders them", async () => {
    const ex = (TiTransferInfo.exampleProps ?? []).find(
      (e: any) => e.name === "icon_tip"
    );
    expect(ex).toBeTruthy();
    const conf = ex!.comConf as TransferProps;
    expect(conf.value).toStrictEqual(["cow"]);
    expect(conf.options).toHaveLength(3);
    for (const item of conf.options as any[]) {
      expect(typeof item.icon).toBe("string");
      expect(typeof item.tip).toBe("string");
    }
    const { el } = mountComp(TiTransfer, conf as Record<string, any>);
    await flush(80);
    const canText = el.querySelector(".part-list.as-can")!.textContent;
    const selText = el.querySelector(".part-list.as-sel")!.textContent;
    expect(canText).toContain("Hippo");
    expect(canText).toContain("Spider");
    expect(canText).not.toContain("Cow");
    expect(selText).toContain("Cow");
  });
});
