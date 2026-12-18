// @vitest-environment happy-dom
import { createApp, h, nextTick } from "vue";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import TiInput from "../../lib/input/box3/TiInputBox3.vue";

beforeAll(() => {
  // happy-dom 还没有 ResizeObserver；TiInput 的尺寸计算会用到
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

function leftClick(el: Element) {
  el.dispatchEvent(
    new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })
  );
}

describe("TiInput box3: readonly icon actions", () => {
  let app: ReturnType<typeof createApp> | undefined;
  let root: HTMLDivElement | undefined;

  afterEach(() => {
    app?.unmount();
    root?.remove();
    app = undefined;
    root = undefined;
    vi.restoreAllMocks();
  });

  function mountInput(props: Record<string, any>, onChange?: (val: any) => void) {
    root = document.createElement("div");
    document.body.appendChild(root);
    app = createApp({
      render: () => h(TiInput, { ...props, onChange }),
    });
    app.mount(root);
    return root;
  }

  /**
   * 复现 bunya#222：只读的 TiInput（BP 字段）仍然可以点左侧清除图标，
   * 发出 change(null)。只读时清除不应有任何动作。
   */
  it("does not clear via the prefix icon when readonly", async () => {
    const changes: any[] = [];
    const el = mountInput(
      { value: "BP001", readonly: true, prefixIconFor: "clear" },
      (val) => changes.push(val)
    );
    await flush();
    const prefix = el.querySelector(".icon-part.at-prefix");
    expect(prefix).toBeTruthy();

    leftClick(prefix!);
    await flush();

    expect(changes).toEqual([]);
  });

  /** 只读时右侧「展开」仍应正常工作（用户明确说这是正常的）。 */
  it("still opens the link via the suffix icon when readonly", async () => {
    vi.useFakeTimers();
    const submit = vi
      .spyOn(HTMLFormElement.prototype, "submit")
      .mockImplementation(() => {});
    try {
      const el = mountInput({
        value: "BP001",
        readonly: true,
        suffixIconFor: "open",
        openLink: "/bp/${value}",
      });
      await flush();
      const suffix = el.querySelector(".icon-part.at-suffix");
      expect(suffix).toBeTruthy();

      leftClick(suffix!);
      const form = document.body.querySelector("form");
      expect(form?.getAttribute("action")).toBe("/bp/BP001");
      vi.advanceTimersByTime(200);
      expect(submit).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  /** 可编辑状态下，清除图标仍应照常清空值。 */
  it("still clears via the prefix icon when editable", async () => {
    const changes: any[] = [];
    const el = mountInput(
      { value: "BP001", prefixIconFor: "clear" },
      (val) => changes.push(val)
    );
    await flush();

    leftClick(el.querySelector(".icon-part.at-prefix")!);
    await flush();

    expect(changes).toEqual([null]);
  });
});
