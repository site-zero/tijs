// @vitest-environment happy-dom
import { createApp, h, nextTick } from "vue";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import TiInputCombo from "../../lib/input/combo/TiInputCombo.vue";

beforeAll(() => {
  // happy-dom 的 document 和全局 Document 不是同一个构造器；
  // tijs 的 `isDocument()` 用 `instanceof Document`，展开下拉框时
  // 会把它当成 RectInfo，导致 docking 计算报错。这里对齐构造器。
  if (
    typeof document !== "undefined" &&
    !((document as any) instanceof Document)
  ) {
    (globalThis as any).Document = (document as any).constructor;
  }

  // happy-dom 还没有 ResizeObserver；TiList 的 viewport 逻辑会用到
  if (!(globalThis as any).ResizeObserver) {
    (globalThis as any).ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

type PendingLoad = {
  hint: string;
  resolve: (rows: any[]) => void;
};

function fire(el: HTMLElement, type: string, init: Record<string, any> = {}) {
  const ev = new Event(type, { bubbles: true, cancelable: true });
  for (const [k, v] of Object.entries(init)) {
    Object.defineProperty(ev, k, { value: v });
  }
  el.dispatchEvent(ev);
}

function fireKey(el: HTMLElement, type: "keydown" | "keyup", key: string) {
  fire(el, type, { key });
}

function fireBeforeInput(el: HTMLElement, data: string) {
  fire(el, "beforeinput", { data });
}

async function flush() {
  await nextTick();
  await Promise.resolve();
  await nextTick();
}

describe("TiInputCombo: async options vs typing", () => {
  let app: ReturnType<typeof createApp> | undefined;
  let root: HTMLDivElement | undefined;

  afterEach(() => {
    app?.unmount();
    root?.remove();
    app = undefined;
    root = undefined;
  });

  /**
   * 与 box3 同构的竞态：keyup 触发异步 loadOptions；用户在下一次
   * keyup 之前已经敲进下一个字符。响应回来触发 re-render 时，
   * 受控的 `:value` 仍然指向旧的 lastHint，把新字符回退掉。
   *
   * 当前会失败：expected '9' to be '96'。修复后应通过。
   */
  it(
    "keeps the character typed before keyup while loadOptions resolves",
    async () => {
      const pending: PendingLoad[] = [];
      const loadOptions = (hint?: string | null) =>
        new Promise<any[]>((resolve) => {
          pending.push({ hint: hint ?? "", resolve });
        });

      root = document.createElement("div");
      document.body.appendChild(root);
      app = createApp({
        render: () =>
          h(TiInputCombo, {
            loadOptions,
            value: null,
            valueType: "raw-item",
            autoSelect: false,
          }),
      });
      app.mount(root);

      const input = root.querySelector("input") as HTMLInputElement;
      expect(input).toBeTruthy();

      input.focus();
      await flush();

      // 第一个字符：完整走一遍 keydown -> input -> keyup
      fireKey(input, "keydown", "9");
      fireBeforeInput(input, "9");
      input.value = "9";
      fire(input, "input");
      fireKey(input, "keyup", "9");
      await flush();

      // keyup 触发了异步 loadOptions；此时先不返回
      expect(pending.map((p) => p.hint)).toEqual(["9"]);

      // 第二个字符：已经进 DOM，但还没有 keyup
      fireKey(input, "keydown", "6");
      fireBeforeInput(input, "6");
      input.value = "96";
      fire(input, "input");
      await flush();
      expect(input.value).toBe("96");

      // 第一个字符的加载现在返回，触发 re-render
      pending[0].resolve([{ value: "9", text: "VESSEL NINE" }]);
      await flush();

      // 期望：用户刚敲的 "6" 不能被异步响应抹掉
      expect(input.value).toBe("96");
    }
  );
});
