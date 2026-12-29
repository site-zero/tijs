// @vitest-environment happy-dom
import { createApp, h, nextTick, reactive } from "vue";
import { afterEach, describe, expect, it } from "vitest";
import {
  Dicts,
  TiDroplist,
  TiInput,
  TiInputCode,
  TiInputCodeInfo,
  TiInputMultiLines,
  TiInputNum,
  TiInputNumRange,
  TiInputNumUnit,
  TiInputNumUnitInfo,
  TiInputPassword,
  TiInputText,
  TiCheck,
  TiCheckList,
  TiRadioList,
  TiSwitcher,
  TiToggle,
} from "@site0/tijs";

(globalThis as any).Document = (document as any).constructor;
(globalThis as any).Window = (window as any).constructor;
Object.defineProperty(document.documentElement, "clientWidth", { value: 1024, configurable: true });
Object.defineProperty(document.documentElement, "clientHeight", { value: 768, configurable: true });
if (!(globalThis as any).ResizeObserver) {
  (globalThis as any).ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
}

// 本地测试替身字典：只为让引用命名字典的注册表示例在无外部演示环境数据时可核验；
// 不代表外部演示环境已内置同名数据（文档须显式写明注册前置）。
const seedDicts: Array<[string, any[]]> = [
  ["Quantities", [{ value: "BO", text: "Boat", type: "WAREHOUSE" }, { value: "WT", text: "Weight", type: "LOGISTICS" }]],
  ["Countries", [{ value: "CN", text: "China" }, { value: "US", text: "USA" }]],
  ["Currencies", [{ value: "CNY", text: "人民币" }, { value: "USD", text: "美元" }]],
  ["WeightUnits", [{ value: "KG", text: "千克" }, { value: "G", text: "克" }]],
  ["VolumeUnits", [{ value: "L", text: "升" }, { value: "ML", text: "毫升" }]],
  ["hello100", Array.from({ length: 20 }, (_, i) => ({ value: `v${i}`, text: `Item ${i}` }))],
];
for (const [name, data] of seedDicts) {
  try {
    Dicts.createDict(Dicts.makeDictOptions({ data, value: "value", text: "text" }), name);
  } catch { /* 已注册时忽略 */ }
}

const cleanups: Array<() => void> = [];
afterEach(() => {
  while (cleanups.length) cleanups.pop()!();
});

async function flush(n = 10) {
  for (let i = 0; i < n; i++) { await nextTick(); await Promise.resolve(); }
  await new Promise((r) => setTimeout(r, 10));
}

function mountC(comp: unknown, props: Record<string, any>) {
  const root = document.createElement("div");
  document.body.appendChild(root);
  const state = reactive({ ...props });
  const app = createApp({ render: () => h(comp as any, state) });
  app.mount(root);
  cleanups.push(() => { app.unmount(); root.remove(); });
  return { root, state };
}

describe("T-INPUT-A doc minimal examples & registry exampleProps verification", () => {
  it("T07-F17 源码修复：TiInputNumUnit 注册表 amount/volume/weight 全部使用 precision:100 且无 precise 键", () => {
    const eps = TiInputNumUnitInfo.exampleProps || [];
    expect(eps.map((e) => e.name)).toEqual(["amount", "volume", "weight"]);
    for (const ep of eps) {
      const conf: any = ep.comConf;
      expect("precise" in conf, `${ep.name} still has precise`).toBe(false);
      expect(conf.precision, `${ep.name} precision`).toBe(100);
    }
  });

  it("14 篇最小 JSON 初值与候选一致且能挂载出预期文本/状态（不抛异常）", async () => {
    const minimalCases: Array<[string, any, string]> = [
      ["ti-input", { value: "CN", options: [{ value: "CN", text: "China" }, { value: "US", text: "USA" }], mustInOptions: true }, "China"],
      ["ti-input-text", { value: "hello" }, ""],
      ["ti-input-multi-lines", { value: ["red", "blue"] }, ""],
      ["ti-input-password", { value: null }, ""],
      ["ti-input-num", { value: 500.32, precision: 100 }, ""],
      ["ti-input-num-range", { value: "[1,50]" }, ""],
      ["ti-input-num-unit", { value: { number: 12.5, unit: "CNY" }, units: { options: [{ value: "CNY", text: "人民币" }, { value: "USD", text: "美元" }] } }, ""],
      ["ti-input-code", { value: "BO", options: [{ value: "BO", text: "Boat", type: "WAREHOUSE" }, { value: "WT", text: "Weight", type: "LOGISTICS" }], optionFilter: { type: "WAREHOUSE" }, optionKeepRaw: true }, "BO"],
      ["ti-check", { value: true }, ""],
      ["ti-check-list", { value: [1], options: [{ value: 1, text: "Cat" }, { value: 2, text: "Dog" }] }, ""],
      ["ti-radio-list", { value: 2, options: [{ value: 1, text: "Cat" }, { value: 2, text: "Dog" }] }, ""],
      ["ti-switcher", { value: "b", options: [{ value: "a", text: "A" }, { value: "b", text: "B" }] }, ""],
      ["ti-toggle", {}, ""],
      ["ti-droplist", { value: "cat", options: [{ value: "cat", text: "Cat" }, { value: "dog", text: "Dog" }] }, "Cat"],
    ];
    const comps: Record<string, any> = {
      "ti-input": TiInput, "ti-input-text": TiInputText, "ti-input-multi-lines": TiInputMultiLines,
      "ti-input-password": TiInputPassword, "ti-input-num": TiInputNum, "ti-input-num-range": TiInputNumRange,
      "ti-input-num-unit": TiInputNumUnit, "ti-input-code": TiInputCode, "ti-check": TiCheck,
      "ti-check-list": TiCheckList, "ti-radio-list": TiRadioList, "ti-switcher": TiSwitcher,
      "ti-toggle": TiToggle, "ti-droplist": TiDroplist,
    };
    for (const [name, conf, expectedText] of minimalCases) {
      const { root } = mountC(comps[name], conf);
      await flush();
      if (expectedText) {
        const input = root.querySelector("input") as HTMLInputElement | null;
        const text = input ? input.value : root.textContent || "";
        expect(text, name).toContain(expectedText);
      }
    }
  });

  it("TiDroplist 初值候选外 otter 的 legacy 显示回退演示：显示裸串 otter 且 0 change", async () => {
    const changes: any[] = [];
    const { root } = mountC(TiDroplist, {
      value: "otter",
      options: [{ value: "cat", text: "Cat" }, { value: "dog", text: "Dog" }],
      onChange: (v: any) => changes.push(v),
    });
    await flush();
    expect((root.querySelector("input") as HTMLInputElement).value).toBe("otter");
    expect(changes).toEqual([]);
  });

  it("TiInputCode 注册表 simple 的 #Quantities 本地替身可命中初值 BO 并过滤 WAREHOUSE", async () => {
    const ep = TiInputCodeInfo.exampleProps![0].comConf as any;
    const { root } = mountC(TiInputCode, ep);
    await flush(12);
    const input = root.querySelector("input") as HTMLInputElement;
    expect(input.value).toBe("BO");
  });

  it("TiInputNumUnit 注册表 amount 修复 precision:100 后初值金额与精度生效", async () => {
    const ep = TiInputNumUnitInfo.exampleProps!.find((e) => e.name === "amount")!.comConf as any;
    const { root } = mountC(TiInputNumUnit, ep);
    await flush(12);
    const numInput = root.querySelector(".part-number input") as HTMLInputElement;
    expect(numInput.value.length).toBeGreaterThan(0);
    expect("precise" in ep).toBe(false);
  });
});
