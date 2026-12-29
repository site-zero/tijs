// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, reactive } from "vue";
import { installTiComponents, BUS_KEY } from "@site0/tijs";
import TiUploadTile from "../../lib/tile/upload/tile/TiUploadTile.vue";
import TiUploadBar from "../../lib/tile/upload/bar/TiUploadBar.vue";
import TiCrumb from "../../lib/tile/crumb/TiCrumb.vue";
let cleanups: Array<() => void> = [];
function mountC(comp: any, props: Record<string, any> = {}, listeners: Record<string, any> = {}) {
  const el = document.createElement("div");
  document.body.appendChild(el);
  const state = reactive({ ...props });
  const app = createApp({ setup: () => () => h(comp, { ...state, ...listeners }) });
  app.provide(BUS_KEY, { onName() {}, offName() {}, emit() {} } as any);
  installTiComponents(app);
  app.mount(el);
  cleanups.push(() => { app.unmount(); el.remove(); });
  return { el, state };
}
const tick = async (n = 3) => {
  for (let i = 0; i < n; i++) {
    await nextTick();
    await new Promise((r) => setTimeout(r, 0));
  }
};
function dropOn(target: Element, files: File[]) {
  const enter = new Event("dragenter", { bubbles: true, cancelable: true });
  target.dispatchEvent(enter);
  const ev = new Event("drop", { bubbles: true, cancelable: true });
  Object.defineProperty(ev, "dataTransfer", { value: { files } });
  target.dispatchEvent(ev);
}
function mockFileInput(files: File[]) {
  const counter = { clicks: 0 };
  vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (this: HTMLInputElement) {
    counter.clicks++;
    Object.defineProperty(this, "files", { value: files, configurable: true });
    this.dispatchEvent(new Event("change"));
  });
  return counter;
}

afterEach(() => {
  cleanups.forEach((f) => f());
  cleanups = [];
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("T-TILE planned source fixes (red before, green after)", () => {
  const fA = new File(["a"], "a.txt", { type: "text/plain" });
  const fB = new File(["b"], "b.txt", { type: "text/plain" });

  it("T09-F02: TiUploadTile readonly drop emits no upload and sets no drag-enter (initial + dynamic)", async () => {
    const onUpload = vi.fn();
    const m = mountC(TiUploadTile, { readonly: true, nilValue: true }, { onUpload });
    await tick();
    const main = m.el.querySelector("main")!;
    dropOn(main, [fA]);
    await tick();
    expect(onUpload).not.toHaveBeenCalled();
    expect(m.el.firstElementChild!.classList.contains("drag-enter")).toBe(false);

    m.state.readonly = false;
    await tick();
    dropOn(main, [fA]);
    await tick();
    expect(onUpload).toHaveBeenCalledTimes(1); // non-readonly legacy drop still works

    onUpload.mockClear();
    m.state.readonly = true;
    await tick();
    dropOn(main, [fB]);
    await tick();
    expect(onUpload).not.toHaveBeenCalled();
    expect(m.el.firstElementChild!.classList.contains("drag-enter")).toBe(false);
  });

  it("TiUploadTile readonly action bar stays mounted in DOM but buttons emit nothing (legacy DOM kept)", async () => {
    const input = mockFileInput([fA]);
    const evs: string[] = [];
    const m = mountC(TiUploadTile, { readonly: true, actions: [{ text: "X", action: "custom-x" }] }, {
      onUpload: () => evs.push("upload"),
      onClear: () => evs.push("clear"),
      onFire: () => evs.push("fire"),
    });
    await tick();
    expect(m.el.querySelector(".part-actions")).not.toBeNull(); // legacy: action bar still rendered
    const infos = m.el.querySelectorAll(".part-actions .bar-item .bar-item-info");
    expect(infos.length).toBe(3); // upload + clear + custom action all still rendered
    infos.forEach((n) => (n as HTMLElement).click());
    await tick(4);
    expect(input.clicks).toBe(0);
    expect(evs).toEqual([]);
  });

  it("TiUploadTile button path ignores canReplace:false/nilValue:false and emits first File only (legacy)", async () => {
    const input = mockFileInput([fA, fB]);
    const uploads: File[] = [];
    const m = mountC(TiUploadTile, { canReplace: false, nilValue: false, multi: true }, { onUpload: (f: File) => uploads.push(f) });
    await tick();
    (m.el.querySelector(".part-actions .bar-item .bar-item-info") as HTMLElement).click();
    await tick(4);
    expect(input.clicks).toBe(1);
    expect(uploads).toEqual([fA]); // only first file, despite canReplace false and multi true
    expect(m.el.querySelectorAll(".part-actions .bar-item").length).toBe(2); // default upload+clear buttons
  });

  it("TiUploadTile drop canReplace/hasValue gate and custom action fire payload + UploadTile unwired items (legacy)", async () => {
    const onUpload = vi.fn();
    const m = mountC(TiUploadTile, { canReplace: false, nilValue: false }, { onUpload });
    await tick();
    dropOn(m.el.querySelector("main")!, [fA]);
    await tick();
    expect(onUpload).not.toHaveBeenCalled();
    m.state.nilValue = true;
    await tick();
    dropOn(m.el.querySelector("main")!, [fA]);
    await tick();
    expect(onUpload).toHaveBeenCalledTimes(1);

    const firePayloads: any[] = [];
    const chooseFileSpy = vi.fn();
    const m2 = mountC(TiUploadTile, { canEmptyChooseFile: true, tip: "T-TIP", borderWidth: "9px", actions: [{ text: "O", action: "open-me", value: "PV-1" }] }, {
      onFire: (p: any) => firePayloads.push(p),
      onChooseFile: chooseFileSpy,
    });
    await tick();
    const infos = m2.el.querySelectorAll(".part-actions .bar-item .bar-item-info");
    (infos[infos.length - 1] as HTMLElement).click();
    await tick(4);
    expect(firePayloads).toEqual(["PV-1"]);
    expect(chooseFileSpy).not.toHaveBeenCalled(); // UploadTile never emits choose-file
    const root = m2.el.firstElementChild as HTMLElement;
    expect(root.getAttribute("data-tip")).not.toBe("T-TIP"); // tip not wired on root
    const main = m2.el.querySelector("main") as HTMLElement;
    expect(main.style.borderWidth).toBe(""); // borderWidth not wired inline
  });

  it("TiUploadBar readonly drop (initial & dynamic toggle) and readonly prefix actions emit nothing", async () => {
    const evs: string[] = [];
    const m = mountC(TiUploadBar, { readonly: false, nilValue: false, canEmptyChooseFile: true }, {
      onUpload: () => evs.push("upload"),
      onClear: () => evs.push("clear"),
      onChooseFile: () => evs.push("choose-file"),
    });
    await tick();
    m.state.readonly = true;
    await tick();
    (m.el.querySelector(".as-cleaner") as HTMLElement | null)?.click();
    // set nilValue true & canEmptyChooseFile true so choose branch shows if reachable
    m.state.nilValue = true;
    await tick();
    (m.el.querySelector(".as-choose") as HTMLElement | null)?.click();
    dropOn(m.el.querySelector(".bar-con")!, [fA]);
    await tick(3);
    expect(evs).toEqual([]);

    // also initial readonly true drop never uploads
    const evs2: string[] = [];
    const m2 = mountC(TiUploadBar, { readonly: true, nilValue: true }, { onUpload: () => evs2.push("upload") });
    await tick();
    dropOn(m2.el.querySelector(".bar-con")!, [fA]);
    await tick();
    expect(evs2).toEqual([]);
  });

  it("TiUploadBar non-readonly legacy prefix clear / choose-file events and two distinct choose mechanisms", async () => {
    const evs: string[] = [];
    const input = mockFileInput([fA, fB]);
    const m = mountC(TiUploadBar, { clearButton: false, nilValue: false }, {
      onClear: () => evs.push("clear"),
      onChooseFile: () => evs.push("choose-file"),
      onUpload: (f: File) => evs.push("upload:" + f.name),
    });
    await tick();
    (m.el.querySelector(".as-cleaner") as HTMLElement).click();
    await tick();
    expect(evs).toEqual(["clear"]);
    // action bar upload button -> emits upload (first file) not choose-file
    (m.el.querySelector(".part-actions .bar-item .bar-item-info") as HTMLElement).click();
    await tick(4);
    expect(input.clicks).toBe(1);
    expect(evs).toEqual(["clear", "upload:a.txt"]);

    const evs2: string[] = [];
    const m2 = mountC(TiUploadBar, { nilValue: true, canEmptyChooseFile: true }, {
      onChooseFile: () => evs2.push("choose-file"),
      onUpload: (f: File) => evs2.push("upload:" + f.name),
    });
    await tick();
    (m2.el.querySelector(".as-choose") as HTMLElement).click();
    await tick();
    expect(evs2).toEqual(["choose-file"]);
  });

  it("TiUploadBar conClass lands on .bar-con and default bar-con classes unchanged when conClass omitted", async () => {
    const m = mountC(TiUploadBar, { conClass: "my-con-cls" });
    await tick();
    expect(m.el.querySelector(".bar-con")!.classList.contains("my-con-cls")).toBe(true);
    const m2 = mountC(TiUploadBar, {});
    await tick();
    expect(m2.el.querySelector(".bar-con")!.classList.contains("my-con-cls")).toBe(false);
    expect(m2.el.querySelector(".bar-con")!.classList.contains("bar-pad-s")).toBe(true);
  });

  it("T09-F10: Crumb itemFontSize/itemPadding/itemRadius map to their own CSS vars (default unchanged)", async () => {
    const m = mountC(TiCrumb, { itemFontSize: "s", itemPadding: "b", itemRadius: "h" });
    await tick();
    const st = (m.el.firstElementChild as HTMLElement).getAttribute("style")!;
    expect(st).toContain("--item-fontsz: var(--ti-fontsz-s)");
    expect(st).toContain("--item-boxpad: var(--ti-box-pad-b)");
    expect(st).toContain("--item-radius: var(--ti-measure-r-h)");
    expect(st).not.toContain("undefined");

    const onlyPad = mountC(TiCrumb, { itemPadding: "m" });
    await tick();
    const st2 = (onlyPad.el.firstElementChild as HTMLElement).getAttribute("style")!;
    expect(st2).toContain("--item-boxpad: var(--ti-box-pad-m)");
    expect(st2).not.toContain("undefined");

    const allSame = mountC(TiCrumb, { itemFontSize: "m", itemPadding: "m", itemRadius: "m" });
    await tick();
    const st3 = (allSame.el.firstElementChild as HTMLElement).getAttribute("style")!;
    expect(st3).toContain("--item-fontsz: var(--ti-fontsz-m)");
    expect(st3).toContain("--item-boxpad: var(--ti-box-pad-m)");
    expect(st3).toContain("--item-radius: var(--ti-measure-r-m)");

    const none = mountC(TiCrumb, {});
    await tick();
    const st4 = (none.el.firstElementChild as HTMLElement).getAttribute("style") || "";
    expect(st4).not.toContain("--item-boxpad");
    expect(st4).not.toContain("--item-radius");
    expect(st4).not.toContain("--item-fontsz");
  });

  it("readonly custom function action bypasses onUploadActionFire (legacy documented boundary)", async () => {
    const fnSpy = vi.fn();
    const m = mountC(TiUploadTile, {
      readonly: true,
      value: "existing",
      actions: [{ text: "CustomFn", icon: "zmdi-star", action: fnSpy, value: "cv1" }],
    });
    await tick(4);
    const infos = m.el.querySelectorAll(".part-actions .bar-item .bar-item-info");
    expect(infos.length).toBeGreaterThan(0);
    (infos[infos.length - 1] as HTMLElement).click();
    await tick(4);
    expect(fnSpy).toHaveBeenCalledTimes(1);
    expect(fnSpy.mock.calls[0][0]).toBe("cv1");
  });

});
