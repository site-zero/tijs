// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, createSSRApp, defineComponent, h, nextTick, reactive } from "vue";
import { renderToString } from "vue/server-renderer";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { I18n, Icons, installTiComponents, useFieldCom, BUS_KEY, TiThumb, TiImage } from "@site0/tijs";
import { BUS_KEY as SRC_BUS_KEY } from "../../_type/core-types";
import { tiPutComponents } from "../../core/ti-coms";
import TiUploadTile from "../../lib/tile/upload/tile/TiUploadTile.vue";
import TiUploadBar from "../../lib/tile/upload/bar/TiUploadBar.vue";
import TiTextSnippet from "../../lib/tile/text-snippet/TiTextSnippet.vue";
import TiTags from "../../lib/tile/tags/TiTags.vue";
import TiLabel from "../../lib/tile/label/TiLabel.vue";
import TiLabelTags from "../../lib/tile/label-tags/TiLabelTags.vue";
import TiProgressBar from "../../lib/tile/progress-bar/TiProgressBar.vue";
import TiIcon from "../../lib/tile/icon/TiIcon.vue";
import TiHtmlSnippet from "../../lib/tile/html-snippet/TiHtmlSnippet.vue";
import TiCrumb from "../../lib/tile/crumb/TiCrumb.vue";
import TiWall from "../../lib/view/wall/TiWall.vue";
import TiList from "../../lib/view/list/TiList.vue";
import TiRoadblock from "../../lib/view/roadblock/TiRoadblock.vue";
// TiThumb/TiImage (and their use-thumb/use-image composables) are NOT modified by this task's 12 source
// replacements. Source TiThumb.vue imports TiImage via relative barrel `../all-tiles` (bypassing the
// `@site0/tijs` test alias), which triggers the unbundled source star-export cycle where `Icons` is
// undefined at setup. Load these two unpatched components from the package barrel (`@site0/tijs`, dist)
// so they share one module instance and real Icons, exactly as consumers mounting them do; all patched
// components under test below still mount their source SFCs directly.

let cleanups: Array<() => void> = [];
function mountC(comp: any, props: Record<string, any> = {}, listeners: Record<string, any> = {}, slots?: any) {
  const el = document.createElement("div");
  document.body.appendChild(el);
  const state = reactive({ ...props });
  const errors: any[] = [];
  const app = createApp({ setup: () => () => h(comp, { ...state, ...listeners }, slots) });
  app.config.errorHandler = (e) => errors.push(e);
  app.provide(BUS_KEY, { onName() {}, offName() {}, emit() {} } as any);
  app.provide(SRC_BUS_KEY, { onName() {}, offName() {}, emit() {} } as any);
  installTiComponents(app);
  app.component(PROBE_COM_TYPE, ProbeBox);
  app.mount(el);
  cleanups.push(() => { app.unmount(); el.remove(); });
  return { el, state, app, errors };
}
const tick = async (n = 3) => {
  for (let i = 0; i < n; i++) {
    await nextTick();
    await new Promise((r) => setTimeout(r, 0));
  }
};
function dropOn(target: Element, files: File[]) {
  const ev = new Event("drop", { bubbles: true, cancelable: true });
  Object.defineProperty(ev, "dataTransfer", { value: { files } });
  target.dispatchEvent(ev);
}
function mockClipboard() {
  const writes: string[] = [];
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: (s: string) => { writes.push(s); return Promise.resolve(); } },
  });
  return writes;
}

// Lightweight custom component for FieldCom / registry branches (avoids source SFC barrel cycles).
const ProbeBox = defineComponent({
  name: "TiTileProbeBox",
  props: { text: { type: String, default: "" }, value: { type: null, default: undefined }, content: { type: String, default: "" } },
  emits: ["click", "change"],
  setup(props, { emit }) {
    return () => h("button", {
      type: "button",
      class: "probe-box-btn",
      onClick: () => emit("click", props.value),
    }, [
      h("span", { class: "probe-text" }, props.text || props.content || ""),
      h("span", { class: "probe-value" }, props.value === undefined ? "<undef>" : String(props.value)),
    ]);
  },
});
const PROBE_COM_TYPE = "TiTileProbeBox";
tiPutComponents({
  [PROBE_COM_TYPE]: {
    icon: "zmdi-widgets",
    race: "TILE" as any,
    name: PROBE_COM_TYPE,
    com: ProbeBox,
    install: (app: any) => app.component(PROBE_COM_TYPE, ProbeBox),
  },
});

afterEach(() => {
  cleanups.forEach((f) => f());
  cleanups = [];
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("TiLabel contracts (HO-LABEL-1 / HO-LABEL-2 + remaining props)", () => {
  it("pipe -> dict -> getDisplayText order; useRawValue not consumed; no dict icon rendering", async () => {
    const options = [{ value: "A", text: "Alpha", tip: "TipA", icon: "zmdi-cat" }];
    const m = mountC(TiLabel, { value: " A ", options, useRawValue: true, autoPrefixIcon: true });
    await tick(5);
    expect(m.el.querySelector(".value-part")!.textContent).toBe("Alpha"); // pipe trimmed then dict hit; useRawValue ignored
    expect(m.el.querySelector(".at-prefix")).toBeNull(); // icon from dict/autoPrefixIcon not wired to view

    m.state.getDisplayText = "value|text";
    // changing getDisplayText alone is NOT in watch [value, options]; trigger value change or remount
    m.state.value = "A";
    await tick(5);
    expect(m.el.querySelector(".value-part")!.textContent).toBe("A");

    const m2 = mountC(TiLabel, { value: "a", options, valuePiping: "$UP", pipeProcessers: { $UP: (v: any) => String(v).toUpperCase() } });
    await tick(5);
    expect(m2.el.querySelector(".value-part")!.textContent).toBe("Alpha"); // custom pipe before getStdItem

    const m3 = mountC(TiLabel, { value: "ZZ", options, getDisplayText: "tip|text" });
    await tick(5);
    expect(m3.el.querySelector(".value-part")!.textContent).toBe("ZZ"); // dict miss -> Str.anyToStr(piped value)
  });

  it("placeholder/autoI18n/tip/LabelTipText/href override and clear/prefix/suffix events", async () => {
    const m = mountC(TiLabel, { value: "K1", tip: "root-tip", placeholder: "PH", href: "https://x.test/${value}?from=${from}", vars: { from: "v", value: "WRONG" }, prefixIconFor: "clear", suffixIcon: "zmdi-a", suffixIconFor: "click" });
    await tick(4);
    const root = m.el.firstElementChild as HTMLElement;
    expect(root.getAttribute("data-tip")).toBe("root-tip");
    const a = m.el.querySelector("a") as HTMLAnchorElement;
    expect(a.getAttribute("target")).toBe("_blank");
    expect(a.getAttribute("href")).toBe("https://x.test/K1?from=v");
    expect(a.getAttribute("data-tip")).toBeNull(); // value == LabelText -> LabelTipText is null
    const mDict = mountC(TiLabel, { value: "A", options: [{ value: "A", text: "Alpha" }] });
    await tick(5);
    expect(mDict.el.querySelector("span[data-tip], a[data-tip]")?.getAttribute("data-tip")).toBe("A: Alpha");

    // hasValue custom & empty placeholder autoI18n
    const mEmpty = mountC(TiLabel, { value: "", placeholder: "i18n:nil", autoI18n: true });
    await tick(3);
    expect(mEmpty.el.firstElementChild!.classList.contains("nil-value")).toBe(true);
    expect(mEmpty.el.querySelector(".value-part")!.textContent).toBe(I18n.text("i18n:nil"));

    // clear emits change with null; suffix click emits LabelApi without native bubbling to parent div
    const evs: any[] = [];
    let outerClicks = 0;
    const hostEl = document.createElement("div");
    hostEl.addEventListener("click", () => outerClicks++);
    document.body.appendChild(hostEl);
    cleanups.push(() => hostEl.remove());
    const app = createApp({ setup: () => () => h("div", [h(TiLabel, {
      value: "abc",
      captureClick: true,
      prefixIconFor: "clear",
      prefixIcon: "zmdi-x",
      suffixIcon: "zmdi-y",
      suffixIconFor: "click",
      onChange: (p: any) => evs.push(["change", p]),
      onClickSuffixIcon: (api: any) => evs.push(["suf", api.RawValue.value, api.DisplayValue.value]),
    })]) });
    installTiComponents(app);
  app.component(PROBE_COM_TYPE, ProbeBox);
    app.mount(hostEl);
    cleanups.push(() => app.unmount());
    await tick(4);
    (hostEl.querySelector(".at-prefix") as HTMLElement).click();
    await tick();
    (hostEl.querySelector(".at-suffix") as HTMLElement).click();
    await tick();
    expect(evs).toEqual([["change", null], ["suf", "abc", "abc"]]);
    expect(outerClicks).toBe(0); // captureClick stops native bubbling from prefix path; suffix .stop also stops
  });

  it("clickForCopy default ctrl / ctrl+shift and empty-string edge", async () => {
    const writes = mockClipboard();
    const m = mountC(TiLabel, { value: "RAW", placeholder: "PH" }, {});
    await tick(4);
    const root = m.el.firstElementChild as HTMLElement;
    root.dispatchEvent(new MouseEvent("click", { bubbles: true, button: 0 }));
    expect(writes).toEqual([]); // plain click with default does not copy
    root.dispatchEvent(new MouseEvent("click", { bubbles: true, button: 0, ctrlKey: true }));
    expect(writes).toEqual(["RAW"]); // _state.text when no dict = piped value
    root.dispatchEvent(new MouseEvent("click", { bubbles: true, button: 0, ctrlKey: true, shiftKey: true }));
    expect(writes).toEqual(["RAW", "RAW"]);

    const writes2 = mockClipboard();
    const m2 = mountC(TiLabel, { value: "X", clickForCopy: "" });
    await tick(4);
    (m2.el.firstElementChild as HTMLElement).dispatchEvent(new MouseEvent("click", { bubbles: true, button: 0 }));
    expect(writes2).toEqual(["X"]); // clickForCopy "" makes unmodified click match "" modifier
  });
});

describe("TiTags & TiLabelTags contracts (F24, HO-TAGS-1 and neighbors)", () => {
  it("F24 click matrix: click scope and payloads are exact and non-overlapping", async () => {
    const ev: any[] = [];
    const m = mountC(TiTags, { value: [{ value: "a", text: "A", icon: "zmdi-star" }], tagClickable: false }, {
      onClick: () => ev.push("click"),
      "onClick-tag": (it: any) => ev.push(["tag", it.value]),
    });
    await tick(4);
    (m.el.querySelector(".ti-label .value-part") as HTMLElement).click();
    (m.el.querySelector(".ti-label .at-prefix") as HTMLElement).click();
    await tick();
    expect(ev).toEqual(["click", "click"]); // tag body & prefix icon -> click when tagClickable false, each once
    ev.length = 0;
    m.state.tagClickable = true;
    await tick();
    (m.el.querySelector(".ti-label .value-part") as HTMLElement).click();
    await tick();
    expect(ev).toEqual([["tag", "a"]]); // click-tag once, no extra group click (captureClick)
    ev.length = 0;
    (m.el.querySelector(".ti-tags") as HTMLElement).click();
    expect(ev).toEqual(["click"]); // blank/root click

    // editable array remove emits remove, not click, and parent value not mutated
    const rm: any[] = [];
    const arr = [{ value: "a", text: "A" }, { value: "b", text: "B" }];
    const m2 = mountC(TiTags, { editable: true, value: arr }, { onRemove: (it: any) => rm.push(it.value), onClick: () => rm.push("click") });
    await tick(4);
    (m2.el.querySelector(".at-suffix") as HTMLElement).click();
    await tick();
    expect(rm).toEqual(["a"]);
    expect(arr.length).toBe(2);
  });

  it("object value change payload omits key and emits new object without mutating props.value", async () => {
    const ch: any[] = [];
    const m = mountC(TiTags, {
      value: { name: "Blue Tiger", speed: 200 }, editable: true, valueIsMatcher: false,
      nameTranslator: { name: "Name", speed: "Speed" },
    }, { onChange: (v: any) => ch.push(v) });
    await tick(5);
    (m.el.querySelectorAll(".at-suffix")[0] as HTMLElement).click();
    await tick(3);
    expect(ch.length).toBe(1);
    expect(ch[0]).toEqual({ speed: 200 });
    expect(m.state.value).toEqual({ name: "Blue Tiger", speed: 200 });
  });

  it("actions undefined vs {items:[]} and fire payload shape (full ActionBarEvent)", async () => {
    const m0 = mountC(TiTags, { value: ["x"] as any });
    // note: array of strings -> useTags it.value on string undefined? mount with proper TagItem[] instead
    cleanups.push(() => {});
    const m1 = mountC(TiTags, { value: [{ value: "x" }] });
    await tick(4);
    expect(m1.el.querySelector(".ti-actionbar")).toBeNull();

    const m2 = mountC(TiTags, { value: [{ value: "x" }], actions: { items: [] } });
    await tick(4);
    expect(m2.el.querySelector(".ti-actionbar")).not.toBeNull(); // {items:[]} renders empty TiActionBar shell

    const fires: any[] = [];
    const m3 = mountC(TiTags, { value: [{ value: "x" }], actions: { items: [{ text: "Do", action: "my-cmd", value: "PV" }] } }, { onFire: (p: any) => fires.push(p) });
    await tick(4);
    (m3.el.querySelector(".ti-actionbar .bar-item .bar-item-info") as HTMLElement).click();
    await tick(4);
    expect(fires.length).toBe(1);
    expect(fires[0]).toHaveProperty("name", "my-cmd"); // TiTags forwards entire ActionBarEvent
    expect(fires[0]).toHaveProperty("payload");
  });

  it("TiLabelTags split/dict/startCase/numeric edge and passthrough events", async () => {
    const m = mountC(TiLabelTags, { value: " foo_bar , abc-def " });
    await tick(5);
    expect(Array.from(m.el.querySelectorAll(".ti-label")).map((x) => x.textContent)).toEqual(["Foo Bar", "Abc Def"]);

    const dictM = mountC(TiLabelTags, { value: "A,C", options: [{ value: "A", text: "Option A", icon: "zmdi-a" }] });
    await tick(6);
    expect(Array.from(dictM.el.querySelectorAll(".ti-label")).map((x) => x.textContent)).toEqual(["Option A", "C"]);

    const clickEv: string[] = [];
    const ct = mountC(TiLabelTags, { value: "A,B", tagClickable: true }, { "onClick-tag": () => clickEv.push("tag"), onClick: () => clickEv.push("click") });
    await tick(5);
    (ct.el.querySelector(".ti-label .value-part") as HTMLElement).click();
    await tick();
    expect(clickEv).toEqual(["tag"]);

    const ed = mountC(TiLabelTags, { value: "A,B", editable: true }, { onRemove: () => clickEv.push("remove") });
    await tick(6);
    (ed.el.querySelector(".at-suffix") as HTMLElement).click();
    await tick(3);
    expect(clickEv).toContain("remove"); // runtime fallthrough listener reaches inner TiTags remove
    expect(ed.el.querySelectorAll(".ti-label").length).toBe(2); // LabelTags does not auto-apply removal to _tag_items
  });
});

describe("Thumb, ProgressBar, Icon, HtmlSnippet contracts", () => {
  it("Thumb indicator tip unconsumed, icon side by position, progress style merge", async () => {
    const m = mountC(TiThumb, {
      textSize: "m", textPadding: "s", moreSize: "s", morePadding: "s",
      flexGrow: "more",
      indicators: [
        { position: "left-top", text: "L", icon: "zmdi-a", tip: "TIP-L", type: "info" },
        { position: "center", text: "C", icon: "zmdi-b" },
        { position: "bottom-left", text: "BL" },
      ],
      progress: { value: 0.5 },
    });
    await tick(4);
    expect(m.el.firstElementChild!.classList.contains("flex-grow-more")).toBe(true);
    const items = Array.from(m.el.querySelectorAll(".thumb-indicator-item"));
    expect(items.length).toBe(3);
    expect(items[0].querySelector(".at-prefix")).not.toBeNull();
    expect(items[1].querySelector(".at-suffix")).not.toBeNull(); // center -> suffix side
    expect(items.every((it) => it.getAttribute("data-tip") === null)).toBe(true); // tip dropped
    expect(items[0].getAttribute("title")).not.toBe("TIP-L");
    expect(m.el.querySelector(".part-progress")).not.toBeNull();
  });

  it("ProgressBar defaults, range clamp, toPercent, style precedence and tipAt", async () => {
    const m = mountC(TiProgressBar, { value: 50, range: [0, 200], indicatorStyle: { width: "3px", height: "3px", opacity: 0.5 }, trackStyle: { height: "22px" } });
    await tick();
    const root = m.el.firstElementChild as HTMLElement;
    expect(root.classList.contains("is-undefined")).toBe(true); // type not defaulted to info
    expect(root.getAttribute("bar-mode")).toBe("H");
    expect(root.getAttribute("data-bar-tip")).toBe("25%");
    const ind = m.el.querySelector(".bar-indicator") as HTMLElement;
    expect(ind.style.width).toBe("25%"); // computed dims override indicatorStyle
    expect(ind.style.height).toBe("100%");
    expect(ind.style.opacity).toBe("0.5");
    const track = m.el.querySelector(".bar-track") as HTMLElement;
    expect(track.style.height).toBe("22px"); // trackStyle overrides default 10px
    expect(m.el.querySelector(".bar-tip")!.textContent).toBe("25%");

    const v = mountC(TiProgressBar, { value: 0.8, mode: "V", tipAt: "none" });
    await tick();
    expect(v.el.querySelector(".bar-tip")).toBeNull();
    expect((v.el.querySelector(".bar-indicator") as HTMLElement).style.height).toBe("80%");
  });

  it("Icon toIconObj string/object rules, defaultValue ?? fallback, color precedence, click payload", async () => {
    const ic = mountC(TiIcon, { value: "" as any, defaultValue: "zmdi-home" });
    await tick();
    expect(ic.el.querySelector("i")!.className).toContain("zmdi-cake"); // '' -> toIconObj('') default cake, not defaultValue

    const ic2 = mountC(TiIcon, { value: { type: "font", value: "zmdi-star", className: "custom-only" } as any });
    await tick();
    const iEl = ic2.el.querySelector("i")!;
    expect(iEl.className).toBe("zmdi zmdi-star");
    expect(iEl.className).not.toContain("custom-only"); // object className stored in topClass, template ignores topClass

    const ic3 = mountC(TiIcon, { defaultValue: { type: "font", value: "zmdi-home", logicType: "info" } as any, logicType: "warn" });
    await tick();
    // TopStyle reads props.logicType unless props.value is non-string with logicType; defaultValue.logicType ignored
    expect((ic3.el.firstElementChild as HTMLElement).style.color).toBe("var(--ti-color-warn)");

    const clicks: any[] = [];
    const ic4 = mountC(TiIcon, { value: "zmdi-home" }, { onClick: (p: any) => clicks.push(p) });
    await tick();
    (ic4.el.firstElementChild as HTMLElement).click();
    expect(clicks[0]).toMatchObject({ type: "font", value: "zmdi-home" });

    const ic5 = mountC(TiIcon, { value: "zmdi-home", vars: { tag: 7 } }, { onClick: (p: any) => clicks.push(p) });
    (ic5.el.firstElementChild as HTMLElement).click();
    expect(clicks[1]).toEqual({ tag: 7 });
  });

  it("HtmlSnippet content fallback, function content, handler+emitName order, styleSheet and delegation root guard", async () => {
    const m0 = mountC(TiHtmlSnippet, {});
    await tick(3);
    expect(m0.el.querySelector(".ti-html-snippet")!.innerHTML).toBe("<strong>HTML <em>snippet</em></strong>");

    const events: any[] = [];
    const callOrder: string[] = [];
    const m = mountC(TiHtmlSnippet, {
      content: "<div class='row'><span class='lbl'>Hi</span></div>",
      styleSheet: ".row { color: red; }",
      listenners: [
        { selector: ".row", eventName: "click", emitName: "picked", emitPayload: { n: 1 }, handler: () => callOrder.push("handler") },
      ],
    }, { onPicked: (p: any) => { events.push(p); callOrder.push("emit"); } });
    await tick(4);
    expect(m.el.querySelector(".ti-html-snippet")!.innerHTML.startsWith("<style>")).toBe(true);
    (m.el.querySelector(".lbl") as HTMLElement).click();
    await tick();
    expect(callOrder).toEqual(["handler", "emit"]); // handler first, then emit, both run
    expect(events.length).toBe(1);
    expect(events[0].data).toEqual({ n: 1 });
    expect(events[0].event).toBeInstanceOf(Event);
    // click on root itself ignored
    (m.el.querySelector(".ti-html-snippet") as HTMLElement).click();
    await tick();
    expect(events.length).toBe(1);

    const mf = mountC(TiHtmlSnippet, { content: () => "" });
    await tick(3);
    expect(mf.el.querySelector(".ti-html-snippet")!.innerHTML).toBe(""); // function returning '' pushes '', not fallback
  });
});

describe("TextSnippet contracts incl. T09-Q02 explainOptions verified", () => {
  it("tagName, textType, empty text, autoI18n default false, attrs/props prefixes, dynamic Tmpl", async () => {
    const m = mountC(TiTextSnippet, { text: "i18n:nil", attrs: { myData: "v", already: "x" }, tagName: "section" });
    await tick();
    const el = m.el.querySelector("section.ti-text-snippet, section") as HTMLElement;
    expect(el.tagName).toBe("SECTION"); // tagName default div overridden to section
    expect(el.getAttribute("data-tip")).toBeNull(); // ctrlTip undefined
    expect(el.querySelector(".as-snippet-text")!.textContent).toBe("i18n:nil"); // autoI18n undefined -> raw

    const m2 = mountC(TiTextSnippet, { text: "i18n:nil", autoI18n: true, textType: "html" });
    await tick();
    expect(m2.el.querySelector(".as-snippet-text")!.innerHTML).toBe(I18n.text("i18n:nil"));

    const m3 = mountC(TiTextSnippet, { text: "", prefixIcon: "zmdi-a" });
    await tick();
    expect(m3.el.querySelector(".as-snippet-text")).toBeNull(); // empty text hides text node
    expect(m3.el.querySelector(".at-prefix")).not.toBeNull();

    const m4 = mountC(TiTextSnippet, { text: "Hello ${who}", dynamic: true, vars: { who: "Ada" } });
    await tick();
    expect(m4.el.querySelector(".as-snippet-text")!.textContent).toBe("Hello Ada");
  });

  it("custom comType rendering, events adapter (boolean/string/function & native Event swallow)", async () => {
    const evs: any[] = [];
    const customFnCalls: any[] = [];
    const m = mountC(TiTextSnippet, {
      comType: PROBE_COM_TYPE,
      comConf: { text: "CustomBtn", value: "CV" },
      prefixIcon: "zmdi-should-not-render",
      events: { click: "renamed", change: true },
    }, {
      onRenamed: (p: any) => evs.push(["renamed", p]),
      onChange: (p: any) => evs.push(["change", p]),
    });
    await tick(4);
    expect(m.el.querySelector(".probe-box-btn")).not.toBeNull();
    expect(m.el.querySelector(".at-prefix")).toBeNull(); // built-in icons suppressed in customized mode
    (m.el.querySelector(".probe-box-btn") as HTMLElement).click();
    await tick();
    expect(evs).toEqual([["renamed", "CV"]]); // click payload CV non-Event -> renamed forwarded once

    // string/function custom adaptor behavior via useEmitAdaptor-level runtime on TiTextSnippet
    const fnAdapted = mountC(TiTextSnippet, {
      comType: PROBE_COM_TYPE, comConf: { value: "FV" },
      events: { click: (info: any) => customFnCalls.push(info) },
    }, { onClick: (p: any) => customFnCalls.push(["componentClickEmit", p]) });
    await tick(4);
    (fnAdapted.el.querySelector(".probe-box-btn") as HTMLElement).click();
    await tick();
    expect(customFnCalls[0]).toEqual({ eventName: "click", orginName: "click", data: "FV" });
    // Fallthrough quirk: TextSnippetEmitter runtime emits is not concrete names, so outer onClick falls through to ProbeBox and also fires.
    expect(customFnCalls[1]).toEqual(["componentClickEmit", "FV"]);
  });

  it("T09-Q02: explainOptions IS consumed for comType + dynamic:true (iteratee and evalFunc verified)", async () => {
    const m = mountC(TiTextSnippet, {
      comType: PROBE_COM_TYPE,
      dynamic: true,
      vars: { label: "FromVars" },
      text: "FALLBACK-VAL",
      comConf: { text: "=label" },
      explainOptions: { iteratee: (cfg: any) => ({ ...cfg, text: cfg.text + "-ITERATED" }) },
    });
    await tick(4);
    expect(m.el.querySelector(".probe-text")!.textContent).toBe("FromVars-ITERATED"); // explainOptions.iteratee reached
    expect(m.el.querySelector(".probe-value")!.textContent).toBe("FALLBACK-VAL"); // autoValue default value <- props.text (val)

    const m2 = mountC(TiTextSnippet, {
      comType: PROBE_COM_TYPE, comConf: { text: "T" }, autoValue: null, text: "SHOULD-NOT-INJECT",
    });
    await tick(4);
    expect(m2.el.querySelector(".probe-value")!.textContent).toBe("<undef>"); // autoValue null disables injection

    const fnA = () => "computed-fn";
    const evalTrue = useFieldCom({ dynamic: true, explainOptions: {}, comConf: { text: fnA } }).getComConf({}, "v");
    const evalFalse = useFieldCom({ dynamic: true, explainOptions: { evalFunc: false }, comConf: { text: fnA } }).getComConf({}, "v");
    expect(evalTrue.text).toBe("computed-fn");
    expect(evalFalse.text).toBe(fnA);
  });
});

describe("Image, Crumb, Wall, List, Roadblock contracts", () => {
  it("Image canDropFile default false, non-image file icon, src reset, IconObj value field, style precedence", async () => {
    const ch: File[] = [];
    const m = mountC(TiImage, { canDropFile: false }, { onChange: (f: File) => ch.push(f) });
    await tick(3);
    const txtFile = new File(["abc"], "note.txt", { type: "text/plain" });
    dropOn(m.el.firstElementChild!, [txtFile]);
    await tick(3);
    expect(ch.length).toBe(0); // canDropFile false -> no change

    m.state.canDropFile = true;
    await tick(2);
    dropOn(m.el.firstElementChild!, [txtFile]);
    await tick(6);
    expect(ch.length).toBe(1);
    expect(ch[0]).toBe(txtFile);
    expect(m.el.querySelector(".as-icon")).not.toBeNull(); // non-image -> file type icon

    // src prop change clears local_file preview
    m.state.src = "/new.png";
    await tick(4);
    expect(m.el.querySelector("img")?.getAttribute("src")).toBe("/new.png");

    const imIcon = mountC(TiImage, { src: { type: "image", src: "/only-src.png", value: "/real-value.png" } });
    await tick(3);
    expect(imIcon.el.querySelector("img")?.getAttribute("src")).toBe("/real-value.png");

    const imStyle = mountC(TiImage, { width: 100, style: { width: "222px" } });
    await tick(3);
    expect((imStyle.el.firstElementChild as HTMLElement).style.width).toBe("222px");
  });

  it("Crumb F09 ID order, isStdOptionItem passthrough, loose current, emitValueType, sep and unwired props", async () => {
    const changes: any[] = [];
    const data = [
      { id: "ID1", value: "V1", text: "Both" },
      { value: "V2", text: "StdOnly" },
      { id: "ID3", text: "IdOnly" },
      { text: "Neither" },
    ];
    const m = mountC(TiCrumb, { data, value: "ID1", separator: ">", sepType: "text" }, { onChange: (v: any) => changes.push(v) });
    await tick(3);
    expect(m.el.querySelectorAll(".crumb-sep").length).toBe(3); // last item has no separator
    expect(m.el.querySelector(".crumb-sep")!.textContent).toBe(">");
    for (let i = 0; i < 4; i++) (m.el.querySelectorAll("a.crumb-item")[i] as HTMLElement).click();
    expect(changes).toEqual(["ID1", "V2", "ID3", 3]);

    // loose equality current: '1' == 1
    const loose = mountC(TiCrumb, { data: [{ id: 1, text: "One" }], value: "1" });
    await tick(2);
    expect(loose.el.querySelector(".crumb-item")!.classList.contains("is-current")).toBe(true);

    // emitValueType raw-item clone and std-item clone
    const rawEmit: any[] = [];
    const raw = [{ code: "c1", text: "Raw1", extra: { a: 1 } }];
    const mr = mountC(TiCrumb, { data: raw, getValue: "code", emitValueType: "raw-item" }, { onChange: (v: any) => rawEmit.push(v) });
    await tick(2);
    (mr.el.querySelector("a.crumb-item") as HTMLElement).click();
    expect(rawEmit[0]).toEqual(raw[0]);
    expect(rawEmit[0]).not.toBe(raw[0]);

    // currentItemClass and emptyRoadblock unconsumed; className prop not merged on root class
    const m2 = mountC(TiCrumb, { data: raw, getValue: "code", currentItemClass: "my-cur-cls", value: "c1", className: "my-top-cls" });
    await tick(2);
    expect(m2.el.querySelector("a.crumb-item")!.className).not.toContain("my-cur-cls");
    expect((m2.el.firstElementChild as HTMLElement).className).toBe("ti-crumb"); // className prop ignored on root class
    const empty = mountC(TiCrumb, { data: [], emptyRoadblock: { text: "EMPTY-PH" } });
    await tick(2);
    expect(empty.el.textContent).not.toContain("EMPTY-PH");
  });

  it("Wall F11 <120> boundary, default roadblock, selection/fuse, showChecker no built-in cell, head/tail", async () => {
    // <120> pure layout math via source useGridLayout
    const { useGridLayout } = await import("../../lib/_features/use-grid-layout");
    expect(useGridLayout({ layoutHint: "<120>" } as any, 119).layoutCss.gridTemplateColumns).toBe("");
    expect(useGridLayout({ layoutHint: "<120>" } as any, 120).layoutCss.gridTemplateColumns).toBe("1fr");
    expect(useGridLayout({ layoutHint: "<120>" } as any, 250).layoutCss.gridTemplateColumns).toBe("1fr 1fr");
    expect(useGridLayout({ layoutHint: "<120>", layout: { gridTemplateColumns: "200px 1fr" } } as any, 50).layoutCss.gridTemplateColumns).toBe("200px 1fr");
    expect(() => useGridLayout({ layoutHint: "<120" } as any, 300)).toThrow(SyntaxError);

    const sel: any[] = [];
    const m = mountC(TiWall, {
      data: [{ id: "a", name: "Alpha", icon: "fas-cat" }, { id: "b", name: "Beta", icon: "fas-dog" }],
      canSelect: true, multi: true, showChecker: true,
      comConf: { text: { text: "=item.name" }, preview: { src: { type: "font", value: "=item.icon" } } },
    }, { onSelect: (p: any) => sel.push(p), onOpen: (w: any) => sel.push(["open", w.rawData.name]) });
    await tick(5);
    expect(m.el.querySelectorAll(".wall-item").length).toBe(2);
    expect(m.el.querySelector(".wall-item")!.textContent).toBe("Alpha"); // =item.name explained against item context
    expect(m.el.querySelector(".wall-item i")?.className).toContain("fas fa-cat");
    expect(m.el.querySelector(".as-check")).toBeNull(); // showChecker does not render built-in checkbox cell in TiWall

    (m.el.querySelector(".wall-item-con") as HTMLElement).click();
    await tick();
    expect(sel.length).toBe(1);
    expect(sel[0].currentId).toBe("a");
    sel.length = 0;
    // click blank root resets selection & emits select
    (m.el.firstElementChild as HTMLElement).dispatchEvent(new MouseEvent("click", { bubbles: true, button: 0 }));
    await tick();
    expect(sel.length).toBe(1);

    // double click emits open with WallItem (id/rawData/comConf)
    (m.el.querySelector(".wall-item-con") as HTMLElement).dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    await tick();
    expect(sel[sel.length - 1][0]).toBe("open");

    const empty = mountC(TiWall, { data: [] });
    await tick(3);
    expect(empty.el.querySelector(".ti-roadblock, .roadblock")).not.toBeNull();
    expect(empty.el.textContent).toContain(I18n.text("i18n:nil-content"));

    // mode list sets data-mode="list" only
    const ml = mountC(TiWall, { mode: "list", data: [{ name: "x" }] });
    await tick(3);
    expect((ml.el.firstElementChild as HTMLElement).getAttribute("data-mode")).toBe("list");
  });

  it("List defaults, ID/getRowType/textFormat/marker rules and events incl. toggle:status", async () => {
    const listEv: any[] = [];
    const m = mountC(TiList, {
      data: [
        { id: "row-1", value: "v1", text: "<b>X</b>", tip: "t1" },
        { value: "v2", text: "Y" },
      ],
      canSelect: true, multi: true, showChecker: true,
      getRowType: (row: any) => (row.value === "v2" ? "danger" : undefined),
    }, {
      onSelect: (p: any) => listEv.push(p),
      onOpen: (p: any) => listEv.push(["open", p.value]),
    });
    await tick(5);
    expect(m.el.querySelectorAll(".as-check").length).toBe(2); // multi + showChecker default icons -> check cells
    expect(m.el.querySelector(".as-text")!.innerHTML).toBe("<em>&lt;b&gt;X&lt;/b&gt;</em><abbr>t1</abbr>");
    expect(m.el.querySelectorAll(".list-item")[1].className).toContain("is-danger");
    // default row ID uses id first (row-1), then value (v2)
    (m.el.querySelectorAll(".list-item .as-text")[1] as HTMLElement).click();
    await tick();
    expect(listEv[0].currentId).toBe("v2"); // ListItem.value == row ID (getDataId), not raw value when id differs
    listEv.length = 0;
    (m.el.querySelector(".list-item") as HTMLElement).dispatchEvent(new MouseEvent("dblclick", { bubbles: true, button: 0 }));
    expect(listEv).toEqual([["open", "row-1"]]);

    // single-select canCheckItem default false -> no .as-check even with showChecker:true
    const single = mountC(TiList, { data: [{ value: 1, text: "A" }], showChecker: true, multi: false });
    await tick(4);
    expect(single.el.querySelector(".as-check")).toBeNull();

    // rowIndents + rowStauts Map + rowIndicators -> toggle:status payload
    const tog: any[] = [];
    const tr = mountC(TiList, {
      data: [{ value: 10, text: "Parent" }],
      rowStauts: new Map([[10, "closed" as const]]),
      rowIndents: new Map([[10, 1]]),
      rowIndicators: { open: "<b>O</b>", closed: "<b>C</b>" },
    }, { "onToggle:status": (p: any) => tog.push(p) });
    await tick(4);
    expect(tr.el.querySelector(".as-indents b")).not.toBeNull();
    (tr.el.querySelector(".as-indicator.for-node") as HTMLElement).click();
    expect(tog).toEqual([{ id: 10, currentStatus: "closed" }]); // note id = it.id (raw? ListItem spread order: it has no id so RowIndentation.id = it.value = 10)

    // blank click emits select even when empty
    const blankEv: any[] = [];
    const bl = mountC(TiList, { data: [] }, { onSelect: (p: any) => blankEv.push(p) });
    await tick(4);
    // List empty renders roadblock inside root; root click not inside .list-item triggers OnItemCancel
    (bl.el.firstElementChild as HTMLElement).dispatchEvent(new MouseEvent("click", { bubbles: true, button: 0 }));
    expect(blankEv.length).toBe(1);
  });

  it("Roadblock F13/F25 empty always-render, icon showIcon rule, link I18n regardless of autoI18n, click gating & external size strings", async () => {
    const evs: string[] = [];
    const m = mountC(TiRoadblock, {
      icon: "", text: "", autoI18n: false, iconClickable: true, textClickable: true,
      links: [{ text: "i18n:nil", href: "https://a.test", target: "_blank" }],
    }, { "onClick-icon": () => evs.push("icon"), "onClick-text": () => evs.push("text") });
    await tick(3);
    expect(m.el.querySelector("main.roadblock")).not.toBeNull(); // root main always rendered
    expect(m.el.querySelector(".part-icon")).toBeNull(); // showIcon = !_.isEmpty(props.icon) -> false for ''
    expect(m.el.querySelector(".part-text")).not.toBeNull(); // part-text section always rendered
    expect(m.el.querySelector(".part-text span")!.textContent).toBe(I18n.text("i18n:nil")); // DisplayText fallback via I18n.text(defaultText)
    // click on fallback text does not emit click-text because showText false
    (m.el.querySelector(".part-text span") as HTMLElement).click();
    expect(evs).toEqual([]);
    // link text always I18n.text despite autoI18n false
    expect(m.el.querySelector(".link-text")!.textContent).toBe(I18n.text("i18n:nil"));

    // clickable normal icon & text emit with 0 args; hover switch only when clickable
    const m2 = mountC(TiRoadblock, { icon: "fas-star", text: "Hello", hoverIcon: "fas-dog", hoverText: "World", iconClickable: true, textClickable: true }, { "onClick-icon": (...a: any[]) => evs.push("i" + a.length), "onClick-text": (...a: any[]) => evs.push("t" + a.length) });
    await tick(2);
    (m2.el.querySelector(".part-icon .ti-icon") as HTMLElement).click();
    (m2.el.querySelector(".part-text span") as HTMLElement).click();
    expect(evs).toEqual(["i0", "t0"]); // no business payload

    // external wn-hub style size strings legacy runtime preserved
    for (const sz of ["large", "normal"]) {
      const rb = mountC(TiRoadblock, { size: sz as any, text: "Ext", icon: "fas-star", mode: "fit" });
      await tick();
      expect((rb.el.firstElementChild as HTMLElement).classList.contains("mode-fit")).toBe(true);
      expect((rb.el.querySelector(".part-text span") as HTMLElement)).not.toBeNull();
    }
  });

  it("external comType samples: wn-hub 4 Roadblock configs and ti-demo TiHtmlSnippet config render unchanged", async () => {
    const wnConfigs = [
      { className: "is-primary", style: { color: "var(--ti-color-primary)" }, mode: "fit", size: "large", icon: "fas-gauge", text: "This this a Welcome Page" },
      { style: { color: "var(--ti-color-info)" }, mode: "fit", size: "normal", icon: "fas-qrcode", text: "You can customiezed any information here" },
      { className: "is-success", mode: "fit", icon: "fas-chart-area", text: "And put some Charts here" },
      { className: "is-warn", mode: "fit", icon: "fas-rocket", text: "And qucik operation here" },
    ];
    for (const cfg of wnConfigs) {
      const m = mountC(TiRoadblock, cfg as any);
      await tick(2);
      expect(m.el.textContent).toContain(cfg.text);
    }
    const demoHtml = "<strong>Hello</strong>: <em style='color:red'>center</em>";
    const hs = mountC(TiHtmlSnippet, { content: demoHtml });
    await tick(3);
    const em = hs.el.querySelector(".ti-html-snippet em") as HTMLElement;
    expect(em.textContent).toBe("center");
    expect(em.style.color).toBe("red");
    expect(hs.el.querySelector(".ti-html-snippet strong")!.textContent).toBe("Hello");
  });
});

describe("Extra boundary probes for plan accuracy", () => {
  it("UploadTile custom function action in actions bypasses onUploadActionFire readonly guard", async () => {
    const fnSpy = vi.fn();
    const m = mountC(TiUploadTile, {
      readonly: true,
      value: "existing",
      actions: [{ text: "CustomFn", icon: "zmdi-star", action: fnSpy, value: "cv1" }],
    });
    await tick(4);
    const items = m.el.querySelectorAll(".bar-item-info");
    expect(items.length).toBeGreaterThan(0);
    (items[items.length - 1] as HTMLElement).click();
    await tick(3);
    expect(fnSpy).toHaveBeenCalledTimes(1);
    expect(fnSpy.mock.calls[0][0]).toBe("cv1"); // ItemAsAction passes [val, state.vars, bus]
  });

  it("Crumb emitValueType raw-item / std-item payloads and #head slot button click", async () => {
    const data = [
      { id: "ID1", value: "V1", text: "Both" },
      { id: "ID1", value: "V1-dup", text: "Dup" },
    ];
    const rawChanges: any[] = [];
    const r1 = mountC(TiCrumb, { data, emitValueType: "raw-item" }, { onChange: (p: any) => rawChanges.push(p) });
    await tick(3);
    (r1.el.querySelector(".crumb-item") as HTMLElement).click();
    await tick(2);
    expect(rawChanges[0].id).toBe("ID1");
    expect(rawChanges[0].text).toBe("Both"); // first match by _get_id (id), deep clone

    const stdChanges: any[] = [];
    const r2 = mountC(TiCrumb, { data, emitValueType: "std-item" }, { onChange: (p: any) => stdChanges.push(p) });
    await tick(3);
    (r2.el.querySelectorAll(".crumb-item")[1] as HTMLElement).click();
    await tick(2);
    expect(stdChanges[0].value).toBe("ID1"); // CrumbItem.value is id -> matched CrumbItem
    expect(typeof stdChanges[0].index).toBe("number");

    const headClicks = vi.fn();
    const rh = mountC(TiCrumb, { data, head: { comType: "TiButton", comConf: { text: "SlotHead" } } }, {}, {
      head: () => h("button", { class: "slot-head-btn", onClick: headClicks }, "SlotHead"),
    });
    await tick(3);
    (rh.el.querySelector(".slot-head-btn") as HTMLElement).click();
    await tick();
    expect(headClicks).toHaveBeenCalledTimes(1);
  });

  it("TextSnippet attrs/props prefixes and events native click on plain div", async () => {
    let nativeClickP: any = undefined;
    let renamedP: any = undefined;
    const m = mountC(TiTextSnippet, {
      text: "Hi", attrs: { dataFoo: "bar", title: null }, props: { myProp: "p1" },
      events: { click: "renamed" },
    }, { onClick: (p: any) => { nativeClickP = p; }, onRenamed: (p: any) => { renamedP = p; } });
    await tick(3);
    const root = m.el.firstElementChild as HTMLElement;
    expect(root.getAttribute("data-foo")).toBe("bar");
    expect(root.getAttribute("title")).toBeNull(); // nil skipped
    expect(root.getAttribute("^data-foo")).toBeNull();
    (root as HTMLElement).click();
    await tick();
    // events click:'renamed' on plain div: payload is native Event -> swallowed by adaptor (renamed undefined)
    expect(renamedP).toBeUndefined();
    // outer onClick as fallthrough native listener on root div DOES receive native Event
    expect(nativeClickP instanceof Event).toBe(true);
  });

  it("LabelTags passes all non-DictProps to TiTags and remove reaches outer fallthrough listener", async () => {
    const removedItems: any[] = [];
    const m = mountC(TiLabelTags, { value: "A,B", editable: true }, { onRemove: (it: any) => removedItems.push(it) });
    await tick(4);
    expect(m.el.querySelectorAll(".ti-label").length).toBe(2);
    (m.el.querySelector(".at-suffix") as HTMLElement).click();
    await tick(3);
    expect(removedItems[0]?.value).toBe("A");
    expect(m.el.querySelectorAll(".ti-label").length).toBe(2); // _tag_items not auto-reduced
  });
});

describe("SSR smoke with pure TS h() root wrapper (no string template)", () => {
  const minimalCases: Array<[string, any, Record<string, any>]> = [
    ["TiUploadTile", TiUploadTile, { preview: { src: { type: "font", value: "fas-briefcase" } }, text: "Gift For You" }],
    ["TiUploadBar", TiUploadBar, { preview: { src: { type: "font", value: "fas-briefcase" } }, text: "Gift For You" }],
    ["TiThumb", TiThumb, { width: 100, text: "Gift For You" }],
    ["TiTextSnippet", TiTextSnippet, { text: "Hello" }],
    ["TiTags", TiTags, { value: [{ value: "red", text: "red" }] }],
    ["TiLabel", TiLabel, { value: "待处理", type: "info" }],
    ["TiLabelTags", TiLabelTags, { value: "A,B,C" }],
    ["TiProgressBar", TiProgressBar, { value: 0.4 }],
    ["TiIcon", TiIcon, { value: "zmdi-slideshare" }],
    ["TiImage", TiImage, { src: "/dna.svg", width: 200, height: 120 }],
    ["TiHtmlSnippet", TiHtmlSnippet, { content: "<b>Hello</b>" }],
    ["TiCrumb", TiCrumb, { data: [{ value: "a", text: "A" }], value: "a" }],
    ["TiWall", TiWall, { layoutHint: "<120>", data: [{ name: "Alpha" }] }],
    ["TiList", TiList, { size: "b", currentId: 1, data: [{ value: 1, text: "A" }] }],
    ["TiRoadblock", TiRoadblock, { text: "Attention please" }],
  ];
  for (const [name, comp, conf] of minimalCases) {
    it(`SSR renderToString: ${name}`, async () => {
      const Root = () => h(comp, conf); // pure TS function component, no string template
      const app = createSSRApp(Root);
      app.provide(BUS_KEY, { onName() {}, offName() {}, emit() {} } as any);
  app.provide(SRC_BUS_KEY, { onName() {}, offName() {}, emit() {} } as any);
      installTiComponents(app);
  app.component(PROBE_COM_TYPE, ProbeBox);
      const html = await renderToString(app);
      expect(typeof html).toBe("string");
      expect(html.length).toBeGreaterThan(20);
      expect(html).not.toContain("<ti-thumb"); // global TiThumb resolved via installTiComponents
    });
  }
});


describe("15 planned minimal doc examples client mount smoke", () => {
  const compByTag: Record<string, any> = { TiUploadTile, TiUploadBar, TiThumb, TiTextSnippet, TiTags, TiLabel, TiLabelTags, TiProgressBar, TiIcon, TiImage, TiHtmlSnippet, TiCrumb, TiWall, TiList, TiRoadblock };
  const cases: Array<[string, Record<string, any>]> = [
  ["TiUploadTile", {"preview": {"src": {"type": "font", "value": "fas-briefcase"}}, "text": "Gift For You", "width": "140px", "height": "140px"}],
  ["TiUploadBar", {"preview": {"src": {"type": "font", "value": "fas-briefcase"}}, "text": "Gift For You"}],
  ["TiThumb", {"width": "120px", "preview": {"src": {"type": "font", "value": "fas-image"}}, "text": "缩略图"}],
  ["TiTextSnippet", {"text": "Hello TiJS", "prefixIcon": "zmdi-format-quote"}],
  ["TiTags", {"value": [{"value": "red", "text": "红色"}, {"value": "green", "text": "绿色"}]}],
  ["TiLabel", {"value": "待处理", "type": "info", "showBorder": true}],
  ["TiLabelTags", {"value": "red,green,blue", "options": [{"value": "red", "text": "红色"}, {"value": "green", "text": "绿色"}, {"value": "blue", "text": "蓝色"}]}],
  ["TiProgressBar", {"value": 0.64, "type": "info"}],
  ["TiIcon", {"value": "zmdi-slideshare", "className": "s64", "color": "#1976d2"}],
  ["TiImage", {"src": "/dna.svg", "width": 200, "height": 120}],
  ["TiHtmlSnippet", {"content": "<strong>Hello</strong> <em style='color:#c00'>HTML</em>"}],
  ["TiCrumb", {"data": [{"value": "home", "text": "首页"}, {"value": "docs", "text": "文档"}, {"value": "api", "text": "API"}], "value": "docs"}],
  ["TiWall", {"layoutHint": "<120>", "data": [{"id": "a", "name": "Alpha", "icon": "fas-cat"}, {"id": "b", "name": "Bravo", "icon": "fas-dog"}], "comConf": {"preview": {"src": {"type": "font", "value": "=item.icon", "style": {"fontSize": "48px"}}, "height": "64px"}, "text": {"text": "=item.name"}}}],
  ["TiList", {"size": "b", "currentId": 2, "data": [{"value": 1, "text": "第一行"}, {"value": 2, "text": "第二行"}]}],
  ["TiRoadblock", {"text": "Attention please", "icon": "fas-exclamation-triangle"}],
  ];
  for (const [name, conf] of cases) {
    it(`minimal doc example mounts cleanly: ${name}`, async () => {
      const m = mountC(compByTag[name], conf);
      await tick(4);
      expect(m.errors).toEqual([]);
      expect((m.el.firstElementChild as HTMLElement)?.outerHTML.length || 0).toBeGreaterThan(20);
    });
  }
  it("Tags sortable legacy source invariants (swap positions + snapshot enabled)", () => {
    const sortSrc = readFileSync(resolve(process.cwd(), "src/lib/tile/tags/use-tags-sortable.ts"), "utf8");
    const typeSrc = readFileSync(resolve(process.cwd(), "src/lib/tile/tags/ti-tags-types.ts"), "utf8");
    expect(sortSrc).toContain("items[oldIndex] = it_ta;");
    expect(sortSrc).toContain("items[newIndex] = it_me;");
    expect(sortSrc).toContain("if (!setup.enabled) {");
    expect(typeSrc).toContain('(event: "sorted", payload: TagItem[]): void;');
  });
});
