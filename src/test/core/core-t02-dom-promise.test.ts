// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import * as Ti from "@site0/tijs";
import { TiStorage } from "../../core/storage/ti-storage";
import { chooseFiles } from "../../core/web/behaviors/be-upload-file";
import { readImageFile } from "../../core/web/behaviors/be-clipboard";
import {
  getFromClipBoard,
  getImageDataFromClipBoard,
} from "../../core/web/web-dom";
import { importESModule } from "../../core/net/ti-net";

function createMemoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    key(index: number) {
      return Array.from(data.keys())[index] ?? null;
    },
    getItem(key: string) {
      return data.has(key) ? data.get(key)! : null;
    },
    setItem(key: string, value: string) {
      data.set(String(key), String(value));
    },
    removeItem(key: string) {
      data.delete(key);
    },
    clear() {
      data.clear();
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  document.body.innerHTML = "";
  if (Object.prototype.hasOwnProperty.call(navigator, "clipboard")) {
    Reflect.deleteProperty(navigator, "clipboard");
  }
});

describe("T02-F01 package root fuse flat exports", () => {
  beforeEach(() => {
    Ti.__getAllFuseData().clear();
  });

  test("package root exports useFuse flat and no fuse namespace", async () => {
    expect(typeof Ti.useFuse).toBe("function");
    expect("fuse" in Ti).toBe(false);

    const f = Ti.useFuse();
    const api = f.getOrCreate("t-core-doc-block1");
    api.add("dirty-check", async () => true);
    const fired = await f.fire("t-core-doc-block1");
    expect(fired).toBe(true);
    expect(
      fired ? "已熔断，中止本次切换" : "未熔断，继续执行选中切换"
    ).toBe("已熔断，中止本次切换");

    api.clear();
    api.add("dirty-check", async () => false);
    const firedSecond = await f.fire("t-core-doc-block1");
    expect(firedSecond).toBe(false);
    expect(
      firedSecond ? "已熔断，中止本次切换" : "未熔断，继续执行选中切换"
    ).toBe("未熔断，继续执行选中切换");

    await expect(f.fire()).resolves.toBe(false);
    expect(typeof Ti.__getAllFuseData).toBe("function");
  });
});

describe("140-web doc example return values", () => {
  test("CssUtils and Dom example subset matches documented outputs", () => {
    const { CssUtils, Dom } = Ti;
    expect(
      CssUtils.mergeClassName("btn primary", { disabled: true }, "large")
    ).toEqual({ btn: true, primary: true, disabled: true, large: true });
    expect(CssUtils.joinClassNames("a b", ["c", "d"])).toBe("a b c d");
    expect(CssUtils.toStyle({ width: 100, opacity: 0.5 })).toEqual({
      width: "100px",
      opacity: 0.5,
    });
    expect(CssUtils.parseCssRule("color:red; padding:2px;")).toEqual({
      color: "red",
      padding: "2px",
    });
    expect(CssUtils.renderCssRule({ color: "red", width: 100 })).toBe(
      "color:red;width:100px"
    );

    const $el = Dom.createElement({
      tagName: "div",
      className: "my-box",
      style: { width: 100, height: 40 },
      attrs: { "data-role": "tip" },
    });
    Dom.appendToBody($el);
    expect($el.isConnected).toBe(true);
    expect(Dom.getData($el)).toEqual({ role: "tip" });
    Dom.setData($el, { role: "ok" });
    expect(Dom.getData($el)).toEqual({ role: "ok" });
  });
});

describe("T02-F05 TiStorage all 12 methods with custom Storage", () => {
  test("get / getString / getObject / getStrArray", () => {
    const store = new TiStorage(createMemoryStorage());
    expect(store.get("missing", 42, (s) => Number(s))).toBe(42);
    expect(store.get("missing", 42, Number)).toBe(42);
    expect(store.getString("name")).toBe("");
    expect(store.getString("name", "D")).toBe("D");
    store.set("name", "alice");
    expect(store.get("name", "dft", (s) => s.toUpperCase())).toBe("ALICE");
    expect(store.getString("name")).toBe("alice");
    expect(store.getObject("obj")).toEqual({});
    store.setObject("obj", { a: 1, b: "two" });
    expect(store.getObject("obj")).toEqual({ a: 1, b: "two" });
    expect(store.getStrArray("arr")).toEqual([]);
    // getStrArray 走 JSON5.parse，而 set 对数组用 anyToStr 逗号拼接；写入 JSON 文本才是合法输入
    (store as unknown as { storage: Storage }).storage.setItem(
      "arr",
      JSON.stringify(["x", "y"])
    );
    expect(store.getStrArray("arr")).toEqual(["x", "y"]);
  });

  test("getInt / getNumber defaults and getBoolean case-sensitive true set", () => {
    const store = new TiStorage(createMemoryStorage());
    expect(store.getInt("age")).toBe(-1);
    expect(store.getNumber("age")).toBe(-1);
    store.set("age", "17.5");
    expect(store.getInt("age")).toBe(17);
    expect(store.getNumber("age")).toBe(17.5);
    store.set("age", "20");
    expect(store.getInt("age", 5)).toBe(20);

    for (const s of ["true", "yes", "on", "ok"]) {
      store.set("b", s);
      expect(store.getBoolean("b")).toBe(true);
    }
    for (const s of ["True", "1", "YES", "false"]) {
      store.set("b", s);
      expect(store.getBoolean("b")).toBe(false);
    }
    expect(store.getBoolean("missing", true)).toBe(true);
  });

  test("set serializes values and set(k, null) removes without setItem write-back", () => {
    const raw = createMemoryStorage();
    const setSpy = vi.spyOn(raw, "setItem");
    const removeSpy = vi.spyOn(raw, "removeItem");
    const store = new TiStorage(raw);

    store.set("n", 12);
    expect(raw.getItem("n")).toBe("12");
    setSpy.mockClear();
    store.set("n", null);
    expect(removeSpy).toHaveBeenCalledWith("n");
    expect(setSpy).not.toHaveBeenCalled();
    expect(raw.getItem("n")).toBeNull();
  });

  test("setObject legacy leaves 'undefined' and 'null' strings after remove", () => {
    const raw = createMemoryStorage();
    const store = new TiStorage(raw);
    store.set("k", { old: true });
    store.setObject("k", undefined);
    expect(raw.getItem("k")).toBe("undefined");
    expect(raw.getItem("k")).not.toBeNull();

    store.set("k", { old: true });
    store.setObject("k", JSON.parse("null"));
    expect(raw.getItem("k")).toBe("null");
    expect(raw.getItem("k")).not.toBeNull();
  });

  test("mergeObject skips empty object, deep merges non-empty, remove and clear", () => {
    const raw = createMemoryStorage();
    const setSpy = vi.spyOn(raw, "setItem");
    const store = new TiStorage(raw);
    store.setObject("k", { a: { x: 1 }, keep: true });
    setSpy.mockClear();
    store.mergeObject("k", {});
    expect(setSpy).not.toHaveBeenCalled();

    store.mergeObject("k", { a: { y: 2 } });
    expect(store.getObject("k")).toEqual({
      a: { x: 1, y: 2 },
      keep: true,
    });

    store.remove("k");
    expect(raw.getItem("k")).toBeNull();
    store.set("z", "1");
    store.clear();
    expect(raw.length).toBe(0);
  });
});

describe("T02-F11 chooseFiles change / cancel pending / sync reject legacy", () => {
  test("change with empty files resolves []", async () => {
    let captured: HTMLInputElement | undefined;
    const spy = vi
      .spyOn(HTMLInputElement.prototype, "click")
      .mockImplementation(function (this: HTMLInputElement) {
        captured = this;
      });
    const p = chooseFiles({ accept: "image/*", multi: true });
    expect(captured).toBeDefined();
    expect(captured!.getAttribute("accept")).toBe("image/*");
    expect(captured!.multiple).toBe(true);
    expect(captured!.isConnected).toBe(false);
    Object.defineProperty(captured!, "files", {
      configurable: true,
      value: [] as unknown as FileList,
    });
    captured!.dispatchEvent(new Event("change"));
    await expect(p).resolves.toEqual([]);
    spy.mockRestore();
  }, 2000);

  test("change with non-empty files resolves File[]", async () => {
    let captured: HTMLInputElement | undefined;
    vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (
      this: HTMLInputElement
    ) {
      captured = this;
    });
    const p = chooseFiles();
    const file = new File(["hi"], "a.txt", { type: "text/plain" });
    Object.defineProperty(captured!, "files", {
      configurable: true,
      value: [file] as unknown as FileList,
    });
    captured!.dispatchEvent(new Event("change"));
    const files = await p;
    expect(files).toHaveLength(1);
    expect(files[0]).toBe(file);
    expect(files[0].name).toBe("a.txt");
  }, 2000);

  test("cancel event alone stays pending, then empty change settles promise cleanly", async () => {
    let captured: HTMLInputElement | undefined;
    vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (
      this: HTMLInputElement
    ) {
      captured = this;
    });
    const p = chooseFiles();
    let settled = false;
    void p.then(() => {
      settled = true;
    });
    captured!.dispatchEvent(new Event("cancel"));
    await new Promise((r) => setTimeout(r, 20));
    expect(settled).toBe(false);

    Object.defineProperty(captured!, "files", {
      configurable: true,
      value: [] as unknown as FileList,
    });
    captured!.dispatchEvent(new Event("change"));
    await expect(p).resolves.toEqual([]);
    expect(settled).toBe(true);
  }, 2000);

  test("synchronous click throw rejects promise", async () => {
    vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {
      throw new Error("boom");
    });
    await expect(chooseFiles()).rejects.toThrow("boom");
  }, 2000);
});

describe("T02-F12 readImageFile resolve undefined vs reject branches", () => {
  function setClipboard(value: unknown) {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value,
    });
  }

  test("clipboard undefined resolves undefined", async () => {
    setClipboard(undefined);
    await expect(readImageFile("shot")).resolves.toBeUndefined();
  });

  test("clipboard.read missing resolves undefined", async () => {
    setClipboard({ read: undefined });
    await expect(readImageFile("shot")).resolves.toBeUndefined();
  });

  test("clipboard.read permission rejection propagates reject", async () => {
    setClipboard({
      read: vi.fn().mockRejectedValue(new DOMException("denied", "NotAllowedError")),
    });
    await expect(readImageFile("shot")).rejects.toMatchObject({
      name: "NotAllowedError",
    });
  });

  test("getType failure propagates reject", async () => {
    setClipboard({
      read: async () => [
        {
          types: ["image/png"],
          getType: async () => {
            throw new Error("getType fail");
          },
        },
      ],
    });
    await expect(readImageFile("shot")).rejects.toThrow("getType fail");
  });

  test("no image items resolves undefined", async () => {
    setClipboard({
      read: async () => [{ types: ["text/plain"], getType: async () => new Blob([]) }],
    });
    await expect(readImageFile("shot")).resolves.toBeUndefined();
  });

  test("image item resolves File with .png suffix", async () => {
    const blob = new Blob(["png-bytes"], { type: "image/png" });
    setClipboard({
      read: async () => [
        { types: ["image/png"], getType: async () => blob },
      ],
    });
    const file = await readImageFile("my-shot");
    expect(file).toBeInstanceOf(File);
    expect(file!.name).toBe("my-shot.png");
  });
});

describe("T02-F13 importESModule error path", () => {
  test("script onerror rejects with URL message and cleans up script element", async () => {
    let inserted: HTMLScriptElement | undefined;
    const origAppend = document.head.appendChild.bind(document.head);
    vi.spyOn(document.head, "appendChild").mockImplementation(function <
      T extends Node,
    >(this: HTMLHeadElement, node: T): T {
      origAppend(node);
      if (node instanceof HTMLScriptElement) {
        inserted = node;
      }
      queueMicrotask(() => {
        inserted?.onerror?.(new Event("error"));
      });
      return node;
    });

    await expect(importESModule("https://cdn.example.com/m.mjs")).rejects.toThrow(
      "Failed to import: https://cdn.example.com/m.mjs"
    );
    expect(inserted).toBeDefined();
    expect(inserted!.isConnected).toBe(false);
    expect(inserted!.getAttribute("src")).toBe("");
  }, 2000);
});

describe("T02-F15 clipboardData helpers never touch navigator.clipboard", () => {
  test("getImageDataFromClipBoard reads clipboardData.items with zero navigator.clipboard reads", () => {
    let reads = 0;
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      get() {
        reads++;
        throw new Error("must not read navigator.clipboard");
      },
    });
    const fakeFile = new File(["img"], "f.png", { type: "image/png" });
    const out = getImageDataFromClipBoard({
      items: [
        { type: "text/plain", getAsFile: () => null },
        { type: "image/png", getAsFile: () => fakeFile },
      ],
    });
    expect(out).toBe(fakeFile);
    expect(reads).toBe(0);
  });

  test("getFromClipBoard custom filter and empty items", () => {
    let reads = 0;
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      get() {
        reads++;
        throw new Error("must not read navigator.clipboard");
      },
    });
    const a = { tag: "A" };
    const b = { tag: "B" };
    expect(
      getFromClipBoard({ items: [a, b] }, (it: { tag: string }) =>
        it.tag === "B" ? it : undefined
      )
    ).toBe(b);
    expect(getFromClipBoard({ items: [] }, () => "x")).toBeUndefined();
    expect(getImageDataFromClipBoard({ items: [] })).toBeUndefined();
    expect(reads).toBe(0);
  });
});

describe("T02-F16 EditIt listener wiring legacy", () => {
  test("EditIt registers resize but not scroll and Escape cancels cleanly", async () => {
    // 直接用包根 dist 的 Be.EditIt，避免单独 import 源码深文件时经 src/index.ts 桶文件产生循环依赖
    const editIt = Ti.Be.EditIt;
    vi.spyOn(console, "log").mockImplementation(() => {});
    const host = document.createElement("div");
    host.textContent = "orig";
    document.body.appendChild(host);

    const win = host.ownerDocument.defaultView ?? window;
    const addSpy = vi.spyOn(win, "addEventListener");
    const rafSpy = vi
      .spyOn(win, "requestAnimationFrame")
      .mockReturnValue(1 as unknown as number);
    const cafSpy = vi
      .spyOn(win, "cancelAnimationFrame")
      .mockImplementation(() => {});

    const p = editIt(host, { text: "orig" });
    await Promise.resolve();

    const events = addSpy.mock.calls.map((c) => c[0]);
    expect(events).toContain("resize");
    expect(events).not.toContain("scroll");
    expect(rafSpy).toHaveBeenCalled();

    const field = document.body.querySelector("input");
    expect(field).not.toBeNull();
    expect(host.style.visibility).toBe("hidden");

    field!.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
    );
    await expect(p).resolves.toBeUndefined();
    expect(host.style.visibility).not.toBe("hidden");
    expect(field!.isConnected).toBe(false);
    expect(cafSpy).toHaveBeenCalledWith(1);
  }, 2000);
});
