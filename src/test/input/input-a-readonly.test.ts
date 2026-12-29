// @vitest-environment happy-dom
import { createApp, h, nextTick, reactive } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  TiCheck,
  TiCheckList,
  TiInput,
  TiInputMultiLines,
  TiInputNum,
  TiInputNumRange,
  TiInputPassword,
  TiInputText,
  TiRadioList,
  TiSwitcher,
  TiToggle,
} from "@site0/tijs";

// happy-dom 全局构造器与 window 内实例原型可能不同，导致源码 instanceof Document 判断为 false。
// 在测试文件顶层对齐一次（不修改共享 src/test/setup.ts），并补齐下拉定位需要的视口宽高与 ResizeObserver。
(globalThis as any).Document = (document as any).constructor;
(globalThis as any).Window = (window as any).constructor;
Object.defineProperty(document.documentElement, "clientWidth", {
  value: 1024,
  configurable: true,
});
Object.defineProperty(document.documentElement, "clientHeight", {
  value: 768,
  configurable: true,
});
if (!(globalThis as any).ResizeObserver) {
  (globalThis as any).ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

const cleanups: Array<() => void> = [];

afterEach(() => {
  while (cleanups.length) cleanups.pop()!();
  vi.restoreAllMocks();
});

async function flush(n = 8) {
  for (let i = 0; i < n; i++) {
    await nextTick();
    await Promise.resolve();
  }
  await new Promise((r) => setTimeout(r, 10));
}

function qs<T extends Element = Element>(root: ParentNode, sel: string): T {
  const el = root.querySelector(sel);
  if (!el) throw new Error(`expected element not found: ${sel}`);
  return el as T;
}

function click(el: Element) {
  el.dispatchEvent(
    new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })
  );
}

/** 受控 v-model 风格挂载：onChange 同时记录事件序列并回写 value */
function mountModel(comp: unknown, initialValue: any, extra: Record<string, any> = {}) {
  const root = document.createElement("div");
  document.body.appendChild(root);
  const changes: any[] = [];
  const state: Record<string, any> = reactive({ ...extra, value: initialValue });
  const app = createApp({
    render: () =>
      h(comp as any, {
        ...state,
        onChange: (v: any) => {
          changes.push(v);
          state.value = v;
        },
      }),
  });
  app.mount(root);
  cleanups.push(() => {
    app.unmount();
    root.remove();
  });
  return { root, state, changes };
}

const listOptions = [
  { value: 1, text: "Cat" },
  { value: 2, text: "Dog" },
  { value: 3, text: "Pig" },
];

describe("T-INPUT-A readonly contract (H28 / H29 / scope-2)", () => {
  it("H28 TiInputMultiLines readonly 拦截视图、编辑、删除、勾选且不发 change；切回非只读恢复", async () => {
    const { root, state, changes } = mountModel(TiInputMultiLines, ["a", "b", "c"], {
      readonly: true,
    });
    await flush();

    expect(root.querySelectorAll(".ti-actionbar")).toHaveLength(0);
    const input0 = qs<HTMLInputElement>(root, ".line-item input");
    expect(input0.readOnly).toBe(true);

    input0.value = "HACKED";
    input0.dispatchEvent(new Event("change"));
    await flush();
    click(qs(root, ".line-del"));
    await flush();
    click(root.querySelectorAll(".as-checker")[1]);
    await flush();

    expect(changes).toEqual([]);
    expect(state.value).toEqual(["a", "b", "c"]);
    expect(root.querySelectorAll(".line-item.is-checked")).toHaveLength(0);

    state.readonly = false;
    await flush();
    const editable = qs<HTMLInputElement>(root, ".line-item input");
    expect(editable.readOnly).toBe(false);
    editable.value = "OK";
    editable.dispatchEvent(new Event("change"));
    await flush();
    expect(changes).toEqual([["OK", "b", "c"]]);
  });

  it("H28 TiInputMultiLines 非只读路径不回归：行编辑、行删除、勾选、@add 默认 newItem 空格", async () => {
    const { root, changes } = mountModel(TiInputMultiLines, ["a", "b"]);
    await flush();
    expect(root.querySelectorAll(".ti-actionbar")).toHaveLength(1);

    const input0 = qs<HTMLInputElement>(root, ".line-item input");
    input0.value = "A1";
    input0.dispatchEvent(new Event("change"));
    await flush();
    click(root.querySelectorAll(".line-del")[1]);
    await flush();
    click(root.querySelectorAll(".as-checker")[0]);
    await flush();
    expect(root.querySelectorAll(".line-item.is-checked")).toHaveLength(1);
    click(qs(root, ".ti-actionbar .bar-item .bar-item-info"));
    await flush();

    // .line-del 是清空该行为空串 ""（不是移除行）；@add 追加默认 newItem " "
    expect(changes).toEqual([["A1", "b"], ["A1", ""], ["A1", "", " "]]);
  });

  it("H29 TiCheckList readonly 点击行、勾选框、列表空白均不改值不发 change；非只读正常多选", async () => {
    const ro = mountModel(TiCheckList, [1], { readonly: true, options: listOptions });
    await flush();
    click(ro.root.querySelectorAll(".list-item .as-text")[1]);
    await flush();
    click(qs(ro.root.querySelectorAll(".list-item")[1], ".as-check"));
    await flush();
    click(qs(ro.root, ".ti-list"));
    await flush();
    expect(ro.changes).toEqual([]);
    expect(ro.state.value).toEqual([1]);

    const ed = mountModel(TiCheckList, [1], { options: listOptions });
    await flush();
    click(qs(ed.root.querySelectorAll(".list-item")[1], ".as-check"));
    await flush();
    expect(ed.changes).toEqual([[1, 2]]);
    expect(ed.state.value).toEqual([1, 2]);
  });

  it("H29 TiRadioList readonly 点击行、勾选框、列表空白均不改值不发 change；非只读单选/取消正常", async () => {
    const ro = mountModel(TiRadioList, 1, { readonly: true, options: listOptions });
    await flush();
    click(ro.root.querySelectorAll(".list-item .as-text")[1]);
    await flush();
    click(qs(ro.root.querySelectorAll(".list-item")[1], ".as-check"));
    await flush();
    click(qs(ro.root, ".ti-list"));
    await flush();
    expect(ro.changes).toEqual([]);
    expect(ro.state.value).toBe(1);

    const ed = mountModel(TiRadioList, 1, { options: listOptions });
    await flush();
    click(ed.root.querySelectorAll(".list-item .as-text")[1]);
    await flush();
    click(qs(ed.root.querySelectorAll(".list-item")[1], ".as-check"));
    await flush();
    expect(ed.changes).toEqual([2, null]);
    expect(ed.state.value).toBeNull();
  });

  it("box3 TiInput readonly 拦截原生 change、Enter/Tab 提交、清除图标与下拉打开；受控 value 更新仍显示", async () => {
    const options = [
      { value: "dog", text: "Dog" },
      { value: "cat", text: "Cat" },
    ];
    const { root, state, changes } = mountModel(TiInput, "dog", {
      readonly: true,
      options,
      mustInOptions: true,
      prefixIconFor: "clear",
    });
    await flush();
    const input = qs<HTMLInputElement>(root, "input");
    expect(input.readOnly).toBe(true);

    input.value = "hacked";
    input.dispatchEvent(new Event("change"));
    await flush();
    input.value = "hacked-enter";
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    input.dispatchEvent(new Event("change"));
    await flush();
    input.value = "hacked-tab";
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    await flush(20);

    click(qs(root, ".icon-part.at-prefix"));
    click(qs(root, ".part-main"));
    await flush();

    expect(changes).toEqual([]);
    expect(state.value).toBe("dog");

    state.value = "cat";
    await flush();
    expect(qs<HTMLInputElement>(root, "input").value).toBe("Cat");

    // 非只读路径回归：关闭只读后清除图标恢复可用；新挂载可编辑实例下拉选行正常发值
    state.readonly = false;
    await flush();
    expect(qs<HTMLInputElement>(root, "input").readOnly).toBe(false);
    click(qs(root, ".icon-part.at-prefix"));
    await flush();
    expect(changes).toEqual([null]);
    expect(state.value).toBeNull();

    const fresh = mountModel(TiInput, "cat", { options, mustInOptions: true });
    await flush();
    click(qs(fresh.root, ".part-main"));
    await flush(12);
    click(fresh.root.querySelectorAll(".part-options .list-item .as-text")[0]);
    await flush(10);
    expect(fresh.changes).toEqual(["dog"]);
  });

  it("TiInputNum readonly 内部输入提交与清除图标不改值；非只读正常提交", async () => {
    const ro = mountModel(TiInputNum, 10, { readonly: true, prefixIconFor: "clear" });
    await flush();
    const input = qs<HTMLInputElement>(ro.root, "input");
    expect(input.readOnly).toBe(true);
    input.value = "99";
    input.dispatchEvent(new Event("change"));
    await flush();
    click(qs(ro.root, ".icon-part.at-prefix"));
    await flush();
    expect(ro.changes).toEqual([]);

    const ed = mountModel(TiInputNum, 10, { prefixIconFor: "clear" });
    await flush();
    const edInput = qs<HTMLInputElement>(ed.root, "input");
    edInput.value = "20";
    edInput.dispatchEvent(new Event("change"));
    await flush();
    expect(ed.changes).toEqual([20]);
  });

  it("TiInputText readonly textarea 只读且动作条经 textApi.tryNotify 不改值；非只读动作条正常", async () => {
    const extra = {
      actionBar: {
        items: [
          {
            text: "Set",
            action: (_val: any, vars: any) => {
              vars.textApi.tryNotify("from-bar");
            },
          },
        ],
      },
    };
    const ro = mountModel(TiInputText, "orig", { ...extra, readonly: true });
    await flush();
    expect(qs<HTMLTextAreaElement>(ro.root, "textarea").readOnly).toBe(true);
    click(qs(ro.root, ".bar-item-info"));
    await flush();
    expect(ro.changes).toEqual([]);

    const ed = mountModel(TiInputText, "orig", extra);
    await flush();
    click(qs(ed.root, ".bar-item-info"));
    await flush();
    expect(ed.changes).toEqual(["from-bar"]);
  });

  it("TiInputPassword readonly 输入框 disabled+readonly、无明文按钮且不发 change；非只读每次 input 发 change", async () => {
    const ro = mountModel(TiInputPassword, "abc", { readonly: true });
    await flush();
    const input = qs<HTMLInputElement>(ro.root, "input.part-input");
    expect(input.readOnly).toBe(true);
    expect(input.disabled).toBe(true);
    expect(ro.root.querySelectorAll(".part-toggle")).toHaveLength(0);
    input.value = "hack";
    input.dispatchEvent(new Event("input"));
    await flush();
    expect(ro.changes).toEqual([]);

    const ed = mountModel(TiInputPassword, null, {});
    await flush();
    const edInput = qs<HTMLInputElement>(ed.root, "input.part-input");
    for (const v of ["a", "ab", ""]) {
      edInput.value = v;
      edInput.dispatchEvent(new Event("input"));
      await flush();
    }
    expect(ed.changes).toEqual(["a", "ab", null]);
  });

  it("TiCheck / TiToggle / TiSwitcher / TiInputNumRange readonly 入口与事件均不泄漏，非只读正常", async () => {
    const c = mountModel(TiCheck, false, { readonly: true });
    const t = mountModel(TiToggle, false, { readonly: true });
    await flush();
    click(qs(c.root, ".ti-check"));
    click(qs(t.root, "aside"));
    await flush();
    expect(c.changes).toEqual([]);
    expect(t.changes).toEqual([]);

    const sw = mountModel(TiSwitcher, "a", {
      readonly: true,
      options: [
        { value: "a", text: "A" },
        { value: "b", text: "B" },
      ],
    });
    await flush();
    click(sw.root.querySelectorAll(".sw-item")[1]);
    await flush();
    expect(sw.changes).toEqual([]);

    const nr = mountModel(TiInputNumRange, "[1,23]", { readonly: true });
    await flush();
    expect(nr.root.querySelectorAll("a.for-edit")).toHaveLength(0);
    expect(nr.root.querySelectorAll("a.for-del")).toHaveLength(0);
    click(qs(nr.root, "span"));
    await flush();
    expect(nr.changes).toEqual([]);

    const nrEd = mountModel(TiInputNumRange, "[1,23]", {});
    await flush();
    click(qs(nrEd.root, "a.for-del"));
    await flush();
    expect(nrEd.changes).toEqual([null]);
  });
});
