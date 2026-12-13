// @vitest-environment happy-dom
import { createApp, h, nextTick } from "vue";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import TiInput from "../../lib/input/box3/TiInputBox3.vue";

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

type PendingQuery = {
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

describe("TiInput box3: async options vs typing", () => {
  let app: ReturnType<typeof createApp> | undefined;
  let root: HTMLDivElement | undefined;

  afterEach(() => {
    app?.unmount();
    root?.remove();
    app = undefined;
    root = undefined;
  });

  /**
   * 复现：keyup 之后发起异步 options 查询；用户在下一次 keyup 之前
   * 已经敲进了下一个字符。查询响应回来触发 re-render 时，受控的
   * `:value` 仍然指向旧的 lastHint，于是把新字符回退掉。
   *
   * 当前会失败：expected '9' to be '96'。修复后应通过。
   */
  it(
    "keeps the character typed before keyup while an options response arrives",
    async () => {
      const pending: PendingQuery[] = [];
      // DictSetup 运行期支持，但 DictInput 类型没有收进去；这里直接当字典配置用
      const options: any = {
        data: async () => [],
        query: (_dict: any, hint: string) =>
          new Promise<any[]>((resolve) => {
            pending.push({ hint, resolve });
          }),
      };

      root = document.createElement("div");
      document.body.appendChild(root);
      app = createApp({
        render: () =>
          h(TiInput, {
            options,
            tipUseHint: true,
            tipShowTime: "auto",
            value: "",
            valueType: "val",
            autoSelect: false,
            mustInOptions: false,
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

      // keyup 触发了远程查询；此时先不返回
      expect(pending.map((p) => p.hint)).toEqual(["9"]);

      // 第二个字符：已经进 DOM，但还没有 keyup
      fireKey(input, "keydown", "6");
      fireBeforeInput(input, "6");
      input.value = "96";
      fire(input, "input");
      await flush();
      expect(input.value).toBe("96");

      // 第一个字符的查询现在返回，触发 re-render
      // 用空结果，避免 happy-dom 下展开下拉框的 docking 计算
      pending[0].resolve([]);
      await flush();

      // 期望：用户刚敲的 "6" 不能被异步响应抹掉
      expect(input.value).toBe("96");
    }
  );
});
