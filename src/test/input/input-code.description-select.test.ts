// @vitest-environment happy-dom
import { createApp, h, nextTick } from "vue";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import TiInputCode from "../../lib/input/code/TiInputCode.vue";

beforeAll(() => {
  // happy-dom 还没有 ResizeObserver；TiList 的 viewport 逻辑会用到
  if (!(globalThis as any).ResizeObserver) {
    (globalThis as any).ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

async function flush() {
  await nextTick();
  await Promise.resolve();
  await nextTick();
}

async function waitFor(cond: () => boolean, max = 50) {
  for (let i = 0; i < max; i++) {
    if (cond()) return;
    await flush();
    await new Promise((resolve) => setTimeout(resolve, 1));
  }
}

describe("TiInputCode: description text selection", () => {
  let app: ReturnType<typeof createApp> | undefined;
  let root: HTMLDivElement | undefined;

  afterEach(() => {
    app?.unmount();
    root?.remove();
    window.getSelection()?.removeAllRanges();
    app = undefined;
    root = undefined;
  });

  function mountCode() {
    root = document.createElement("div");
    document.body.appendChild(root);
    app = createApp({
      render: () =>
        h(TiInputCode, {
          options: [{ value: "9619402", text: "EVER UNITY" }],
          value: "9619402",
          autoSelect: true,
          useRawValue: true,
          tipShowTime: "auto",
        }),
    });
    app.mount(root);
    return {
      input: root.querySelector("input") as HTMLInputElement,
      desc: root.querySelector(".as-code-text") as HTMLElement,
    };
  }

  it("keeps the user's text selection when the description is clicked", async () => {
    const { input, desc } = mountCode();
    await waitFor(() => !!desc.textContent?.trim());
    expect(desc.textContent?.trim()).toBe("EVER UNITY");

    // 模拟用户拖选了船名（description 文本）
    const range = document.createRange();
    range.selectNodeContents(desc);
    const sel = window.getSelection()!;
    sel.removeAllRanges();
    sel.addRange(range);
    expect(sel.toString()).toBe("EVER UNITY");

    desc.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    await flush();

    // 点击描述文字不应把选区抢走（原来会 setFocused -> input.select()）
    expect(window.getSelection()?.toString()).toBe("EVER UNITY");
    expect(document.activeElement).not.toBe(input);
  });

  it("still focuses the input on a plain click of the description", async () => {
    const { input, desc } = mountCode();
    await waitFor(() => !!desc.textContent?.trim());

    window.getSelection()?.removeAllRanges();
    desc.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    await flush();

    expect(document.activeElement).toBe(input);
  });

  it("copies the description text via the copy icon", async () => {
    const written: string[] = [];
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          written.push(text);
        },
      },
    });

    const { desc } = mountCode();
    await waitFor(() => !!desc.textContent?.trim());

    const copy = desc.querySelector(".as-copy") as HTMLElement;
    expect(copy).toBeTruthy();

    copy.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    await flush();

    expect(written).toEqual(["EVER UNITY"]);
  });
});
