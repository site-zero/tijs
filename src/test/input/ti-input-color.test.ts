// @vitest-environment happy-dom
import { createApp, h, nextTick, reactive, type App } from "vue";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import TiInputColor from "../../lib/input/color/TiInputColor.vue";
import { TiInputColorMeta } from "../../lib/input/color/ti-input-color-meta";
import type { InputColorProps } from "../../lib/input/color/ti-input-color-types";
import {
  COLOR_SWATCH_MATRIX,
  PURE_COLOR_SWATCHES,
  colorToCss,
  formatColorValue,
  grayFromRgb,
  parseColorInput,
  resolveValueType,
  roundAlpha,
  type NormalizedColor,
} from "../../lib/input/color/support";

beforeAll(() => {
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
});

async function flush(n = 5) {
  for (let i = 0; i < n; i++) {
    await nextTick();
    await Promise.resolve();
  }
  await new Promise((r) => setTimeout(r, 0));
}

function leftClick(el: Element) {
  el.dispatchEvent(
    new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })
  );
}

const cleanups: Array<() => void> = [];
afterEach(() => {
  while (cleanups.length) cleanups.pop()!();
});

type MountOptions = {
  props?: Partial<InputColorProps>;
  vModel?: boolean;
};

function mountColor(options: MountOptions = {}) {
  const changes: Array<string | number | number[] | null> = [];
  const state = reactive<Record<string, any>>({ ...(options.props || {}) });
  const root = document.createElement("div");
  document.body.appendChild(root);
  const app: App = createApp({
    render: () =>
      h(TiInputColor, {
        ...state,
        onChange: (val: any) => {
          changes.push(val);
          if (options.vModel) {
            state.value = val;
          }
        },
      }),
  });
  app.mount(root);
  cleanups.push(() => {
    app.unmount();
    root.remove();
  });
  const query = <T extends Element = Element>(sel: string): T =>
    root.querySelector<T>(sel)!;
  const queryAll = (sel: string) =>
    Array.from(root.querySelectorAll(sel));
  const openPanel = async () => {
    leftClick(query(".ti-input-color .at-suffix"));
    await flush();
  };
  return { root, state, changes, query, queryAll, openPanel };
}

describe("TiInputColor support/color-value 纯函数契约", () => {
  const sample: NormalizedColor = { r: 51, g: 170, b: 255, a: 0.6 };

  it("8 种输出类型精确格式（小写无空格、hex 大写、元组新数组、alpha 两位小数）", () => {
    expect(formatColorValue(sample, "rgb")).toBe("rgb(51,170,255)");
    expect(formatColorValue(sample, "rgba")).toBe("rgba(51,170,255,0.6)");
    expect(formatColorValue(sample, "rgba")).not.toContain(" ");
    expect(formatColorValue({ r: 0, g: 0, b: 0, a: 1 }, "rgba")).toBe(
      "rgba(0,0,0,1)"
    );
    const t3 = formatColorValue(sample, "rgb-tuple") as number[];
    expect(t3).toEqual([51, 170, 255]);
    expect(t3).not.toBe(sample);
    expect(formatColorValue(sample, "rgba-tuple")).toEqual([51, 170, 255, 0.6]);
    expect(formatColorValue(sample, "alpha")).toBe(0.6);
    expect(formatColorValue({ r: 128, g: 128, b: 128, a: 1 }, "gray")).toBe(
      128
    );
    expect(formatColorValue({ r: 255, g: 0, b: 170, a: 1 }, "gray")).toBe(
      Math.round(0.299 * 255 + 0.114 * 170)
    );
    expect(formatColorValue(sample, "hex3")).toBe("#3AF");
    expect(formatColorValue(sample, "hex6")).toBe("#33AAFF");
    expect(formatColorValue({ r: 255, g: 255, b: 255, a: 1 }, "hex6")).toBe(
      "#FFFFFF"
    );
  });

  it("alpha 浮点长尾消除：0.1+0.2、0.30000000000000004 输出 0.3", () => {
    expect(roundAlpha(0.1 + 0.2)).toBe(0.3);
    expect(formatColorValue({ r: 0, g: 0, b: 0, a: 0.1 + 0.2 }, "rgba")).toBe(
      "rgba(0,0,0,0.3)"
    );
    expect(roundAlpha(0.555)).toBe(0.56);
    expect(roundAlpha(0)).toBe(0);
    expect(roundAlpha(1)).toBe(1);
  });

  it("hex3 量化：非 17 整数倍通道格式化后严格匹配 /^#[0-9A-F]{3}$/", () => {
    const v = formatColorValue({ r: 18, g: 130, b: 200, a: 0.5 }, "hex3");
    expect(v).toMatch(/^#[0-9A-F]{3}$/);
    // 18/17≈1.06 -> 17('1')；130/17≈7.65 -> 136('8')；200/17≈11.76 -> 204('C')
    expect(v).toBe("#18C");
    // 解析回 hex6 通道全部是 17 的倍数
    const back = parseColorInput(v)!;
    expect(back.r % 17).toBe(0);
    expect(back.g % 17).toBe(0);
    expect(back.b % 17).toBe(0);
  });

  it("grayFromRgb 灰度亮度公式与整数结果", () => {
    expect(grayFromRgb({ r: 0, g: 0, b: 0 })).toBe(0);
    expect(grayFromRgb({ r: 255, g: 255, b: 255 })).toBe(255);
    expect(grayFromRgb({ r: 255, g: 0, b: 0 })).toBe(76);
    expect(Number.isInteger(grayFromRgb({ r: 12, g: 56, b: 199 }))).toBe(true);
  });

  it("8 种 valueType 解析→格式化往返一致", () => {
    const cases: Array<[any, any]> = [
      ["rgb(51,170,255)", "rgb"],
      ["rgba(51,170,255,0.6)", "rgba"],
      [[51, 170, 255], "rgb-tuple"],
      [[51, 170, 255, 0.6], "rgba-tuple"],
      [0.6, "alpha"],
      [128, "gray"],
      ["#3AF", "hex3"],
      ["#33AAFF", "hex6"],
    ];
    for (const [input, type] of cases) {
      const parsed = parseColorInput(input);
      expect(parsed, JSON.stringify(input)).not.toBeNull();
      const out = formatColorValue(parsed!, type);
      expect(out, `${input} -> ${type}`).toEqual(
        formatColorValue(parseColorInput(out)!, type)
      );
    }
  });

  it("字符串空白与大小写容错", () => {
    expect(parseColorInput("  #aBc\n")).toEqual({ r: 170, g: 187, b: 204, a: 1 });
    expect(parseColorInput("#FfFfFf")).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseColorInput(" RGB( 10 , 20 , 30 ) ")).toEqual({
      r: 10,
      g: 20,
      b: 30,
      a: 1,
    });
    expect(parseColorInput("RGBA(1, 2, 3, 0.25)")).toEqual({
      r: 1,
      g: 2,
      b: 3,
      a: 0.25,
    });
  });

  it("auto 数字边界：0/1 为灰度、0<n<1 为 alpha、越界/NaN 非法", () => {
    expect(resolveValueType(0, "auto")).toBe("gray");
    expect(parseColorInput(0)).toEqual({ r: 0, g: 0, b: 0, a: 1 });
    expect(resolveValueType(0.5, "auto")).toBe("alpha");
    expect(parseColorInput(0.5)).toEqual({ r: 0, g: 0, b: 0, a: 0.5 });
    expect(resolveValueType(1, "auto")).toBe("gray");
    expect(parseColorInput(1)).toEqual({ r: 1, g: 1, b: 1, a: 1 });
    expect(parseColorInput(128)).toEqual({ r: 128, g: 128, b: 128, a: 1 });
    expect(parseColorInput(255)).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    for (const bad of [-1, 256, -0.5, NaN, Infinity, -Infinity]) {
      expect(parseColorInput(bad)).toBeNull();
    }
    // 显式 alpha 精确表达 0 / 1
    expect(resolveValueType(0, "alpha")).toBe("alpha");
    expect(formatColorValue({ r: 0, g: 0, b: 0, a: 0 }, "alpha")).toBe(0);
    expect(formatColorValue({ r: 0, g: 0, b: 0, a: 1 }, "alpha")).toBe(1);
  });

  it("非法输入不抛错一律返回 null（越界字符串、错误数组长度、坏 hex 等）", () => {
    const badInputs: any[] = [
      "#12",
      "#12345",
      "123456",
      "#GGGGGG",
      "#12345678",
      "rgb(256,0,0)",
      "rgb(-1,0,0)",
      "rgb(0,0)",
      "rgb(1,2,3,4)",
      "rgba(0,0,0,1.5)",
      "rgba(0,0,0,-0.1)",
      "red",
      "",
      "   ",
      null,
      undefined,
      true,
      {},
      [1, 2],
      [1, 2, 3, 4, 5],
      [NaN, 0, 0],
      [Infinity, 0, 0],
      ["1", 2, 3],
    ];
    for (const input of badInputs) {
      expect(() => parseColorInput(input)).not.toThrow();
      expect(parseColorInput(input), String(input)).toBeNull();
    }
  });

  it("元组有限数字通道钳制到合法范围，格式化返回新数组", () => {
    const c = parseColorInput([300, -10, 10.4, 2])!;
    expect(c).toEqual({ r: 255, g: 0, b: 10, a: 1 });
    const out = formatColorValue(c, "rgba-tuple") as number[];
    out[0] = 1;
    expect(c.r).toBe(255);
  });

  it("resolveValueType 显式优先、auto 推断与空值回退 hex6", () => {
    expect(resolveValueType("#FFF", "hex6")).toBe("hex6");
    expect(resolveValueType("#FFF", "auto")).toBe("hex3");
    expect(resolveValueType("#AABBCC", "auto")).toBe("hex6");
    expect(resolveValueType("rgb(1,2,3)", "auto")).toBe("rgb");
    expect(resolveValueType("rgba(1,2,3,0.5)", "auto")).toBe("rgba");
    expect(resolveValueType([1, 2, 3], "auto")).toBe("rgb-tuple");
    expect(resolveValueType([1, 2, 3, 0.5], "auto")).toBe("rgba-tuple");
    expect(resolveValueType(null, "auto")).toBe("hex6");
    expect(resolveValueType("", "auto")).toBe("hex6");
    expect(resolveValueType(null, "auto", "rgba")).toBe("rgba");
  });

  it("colorToCss 与色板常量结构（10 纯色 + 10列×8行矩阵，全部合法 hex）", () => {
    expect(colorToCss({ r: 10, g: 20, b: 30, a: 0.30000000000000004 })).toBe(
      "rgba(10,20,30,0.3)"
    );
    expect(PURE_COLOR_SWATCHES).toHaveLength(10);
    expect(COLOR_SWATCH_MATRIX).toHaveLength(8);
    for (const hex of PURE_COLOR_SWATCHES) {
      expect(hex).toMatch(/^#[0-9A-F]{6}$/);
    }
    for (const row of COLOR_SWATCH_MATRIX) {
      expect(row).toHaveLength(10);
      for (const hex of row) {
        expect(hex).toMatch(/^#[0-9A-F]{6}$/);
      }
    }
  });
});

describe("TiInputColor 元数据与公开导出契约", () => {
  it("去掉 scaffold 标签、保持 group=form-select、defaultProps 与示例真实有效", () => {
    expect(TiInputColorMeta.name).toBe("TiInputColor");
    expect(TiInputColorMeta.race).toBe("INPUT");
    expect(TiInputColorMeta.group).toBe("form-select");
    expect(TiInputColorMeta.tags || []).not.toContain("scaffold");
    expect(TiInputColorMeta.exampleModel).toEqual({ change: "value" });
    const eps = TiInputColorMeta.exampleProps || [];
    expect(eps.length).toBeGreaterThanOrEqual(4);
    const names = eps.map((e) => e.name);
    expect(names).toContain(TiInputColorMeta.defaultProps);
    const confs = eps.map((e) => e.comConf as InputColorProps);
    expect(confs.some((c) => c.valueType === "auto" || !c.valueType)).toBe(true);
    expect(confs.some((c) => c.valueType === "rgba")).toBe(true);
    expect(confs.some((c) => c.valueType === "rgb-tuple" || c.valueType === "gray")).toBe(true);
    const alphaEx = confs.find((c) => c.valueType === "alpha");
    expect(alphaEx && alphaEx.value).toBe(0.6);
    // i18n 键 parity 与 kebab-case
    expect(TiInputColorMeta.i18n?.en_uk).toBe(TiInputColorMeta.i18n?.en_us);
    expect(TiInputColorMeta.i18n?.zh_hk).toBe(TiInputColorMeta.i18n?.zh_cn);
    expect(Object.keys(TiInputColorMeta.i18n!.en_us).sort()).toEqual(
      Object.keys(TiInputColorMeta.i18n!.zh_cn).sort()
    );
    for (const k of Object.keys(TiInputColorMeta.i18n!.en_us)) {
      expect(k).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    }
  });
});

describe("TiInputColor 组件挂载交互契约", () => {
  it("注册表全部 exampleProps 均可真实挂载出输入框与预览色块（smoke）", async () => {
    for (const ep of TiInputColorMeta.exampleProps || []) {
      const conf = typeof ep.comConf === "function" ? ep.comConf() : ep.comConf;
      const m = mountColor({ props: conf });
      await flush();
      expect(m.query(".ti-input-box input"), ep.name).toBeTruthy();
      expect(m.query(".part-preview"), ep.name).toBeTruthy();
    }
  });

  it("外部 value/valueType 同步与空值/非法外部值空态不抛错", async () => {
    const { root, state, query } = mountColor({
      props: { value: [255, 0, 0], valueType: "rgb-tuple" },
    });
    await flush();
    const mainInput = () => query<HTMLInputElement>(".ti-input-box .main-body input");
    expect(mainInput().value).toBe("[255,0,0]");

    state.value = "#0f0";
    state.valueType = "auto";
    await flush();
    expect(mainInput().value).toBe("#0F0");

    state.valueType = "rgb";
    await flush();
    expect(mainInput().value).toBe("rgb(0,255,0)");

    state.value = "not-a-color";
    await flush();
    expect(mainInput().value).toBe("");

    state.value = null;
    state.valueType = "auto";
    await flush();
    expect(mainInput().value).toBe("");
    expect(root.querySelector(".part-preview")).toBeTruthy();
  });

  it("点击后缀打开浮层且结构完整（10 纯色 + 80 色板 + R/G/B/透明度 + 清除 + Hex），遮罩点击关闭", async () => {
    const { root, query, openPanel } = mountColor({
      props: { value: "#336699" },
    });
    await openPanel();
    expect(query(".ti-input-color-panel")).toBeTruthy();
    expect(root.querySelectorAll(".part-hues .part-swatch")).toHaveLength(10);
    expect(root.querySelectorAll(".part-matrix .part-swatch")).toHaveLength(80);
    for (const sel of [".part-r", ".part-g", ".part-b", ".part-alpha", ".part-hex", ".part-clear"]) {
      expect(query(sel)).toBeTruthy();
    }
    leftClick(query(".ti-input-color-popmask"));
    await flush();
    expect(root.querySelector(".ti-input-color-panel")).toBeNull();
  });

  it("点色板更新值、浮层保持打开、同值不重复 emit；auto 保持当前 _autoType", async () => {
    const { root, changes, query, queryAll, openPanel } = mountColor({
      props: { value: "#000000", valueType: "auto" },
    });
    await openPanel();
    const swatch = query('.part-hues .part-swatch[data-color="#FF0000"]');
    leftClick(swatch);
    await flush();
    expect(changes).toEqual(["#FF0000"]);
    expect(root.querySelector(".ti-input-color-panel")).toBeTruthy();

    // 再点一次相同色块：值未变化不再重复 emit
    leftClick(swatch);
    await flush();
    expect(changes).toEqual(["#FF0000"]);

    // auto 下内部仍是 hex6 时透明度输入 disabled
    expect(query<HTMLInputElement>(".part-alpha").disabled).toBe(true);
    // 色板矩阵点击也保持打开
    leftClick(queryAll(".part-matrix .part-swatch")[11]);
    await flush();
    expect(changes).toHaveLength(2);
    expect(root.querySelector(".ti-input-color-panel")).toBeTruthy();
  });

  it("auto 下外部 value 为空回退 hex6 首次选色输出 #RRGGBB；数字 0 推断 gray", async () => {
    const emptyCase = mountColor({ props: { value: null, valueType: "auto" } });
    await emptyCase.openPanel();
    leftClick(emptyCase.query('.part-swatch[data-color="#FF0000"]'));
    await flush();
    expect(emptyCase.changes).toEqual(["#FF0000"]);

    const grayCase = mountColor({ props: { value: 0, valueType: "auto" } });
    await grayCase.openPanel();
    // gray 非带 alpha 类型，透明度 disabled，色板可用
    expect(grayCase.query<HTMLInputElement>(".part-alpha").disabled).toBe(true);
    expect(grayCase.query<HTMLInputElement>(".part-r").disabled).toBe(false);
    leftClick(grayCase.query('.part-swatch[data-color="#FF0000"]'));
    await flush();
    expect(grayCase.changes).toEqual([76]);
  });

  it("valueType='alpha'：只启用透明度与清除，其余 disabled；输入 50 输出 0.5 且浮层不关闭", async () => {
    const { root, changes, query, openPanel } = mountColor({
      props: { value: 0.6, valueType: "alpha" },
    });
    await openPanel();
    for (const sw of root.querySelectorAll<HTMLButtonElement>(".part-swatch")) {
      expect(sw.disabled).toBe(true);
    }
    for (const sel of [".part-r", ".part-g", ".part-b", ".part-hex"]) {
      expect(query<HTMLInputElement>(sel).disabled).toBe(true);
    }
    expect(query<HTMLButtonElement>(".part-clear").disabled).toBe(false);
    const alpha = query<HTMLInputElement>(".part-alpha");
    expect(alpha.disabled).toBe(false);
    expect(alpha.value).toBe("60");

    alpha.value = "50";
    alpha.dispatchEvent(new Event("change", { bubbles: true }));
    await flush();
    expect(changes).toEqual([0.5]);
    expect(root.querySelector(".ti-input-color-panel")).toBeTruthy();
  });

  it("面板控件可用性矩阵覆盖全部 valueType 与 auto 推断 rgba", async () => {
    const expectations: Array<[string, any, boolean, boolean]> = [
      // [label, props, expectSwatchEnabled, expectAlphaEnabled]
      ["rgb", { valueType: "rgb", value: "rgb(0,0,0)" }, true, false],
      ["rgba", { valueType: "rgba", value: "rgba(0,0,0,1)" }, true, true],
      ["rgb-tuple", { valueType: "rgb-tuple", value: [0, 0, 0] }, true, false],
      ["rgba-tuple", { valueType: "rgba-tuple", value: [0, 0, 0, 1] }, true, true],
      ["alpha", { valueType: "alpha", value: 0.5 }, false, true],
      ["gray", { valueType: "gray", value: 10 }, true, false],
      ["hex3", { valueType: "hex3", value: "#FFF" }, true, false],
      ["hex6", { valueType: "hex6", value: "#FFFFFF" }, true, false],
      ["auto-rgba", { valueType: "auto", value: "rgba(0,0,0,0.5)" }, true, true],
      ["auto-alpha", { valueType: "auto", value: 0.5 }, false, true],
    ];
    for (const [, props, swEnabled, alphaEnabled] of expectations) {
      const m = mountColor({ props });
      await m.openPanel();
      expect(
        m.query<HTMLInputElement>(".part-r").disabled,
        JSON.stringify(props)
      ).toBe(!swEnabled);
      expect(m.query<HTMLInputElement>(".part-hex").disabled).toBe(!swEnabled);
      expect(m.query<HTMLInputElement>(".part-alpha").disabled).toBe(
        !alphaEnabled
      );
    }
  });

  it("RGB 通道与 Hex 3/6 位输入：合法提交、非法恢复原值不 emit", async () => {
    const { changes, query, openPanel } = mountColor({
      props: { value: "#102030", valueType: "hex6" },
    });
    await openPanel();

    const r = query<HTMLInputElement>(".part-r");
    r.value = "200";
    r.dispatchEvent(new Event("change", { bubbles: true }));
    await flush();
    expect(changes).toEqual(["#C82030"]);

    r.value = "300";
    r.dispatchEvent(new Event("change", { bubbles: true }));
    await flush();
    expect(changes).toHaveLength(1);
    expect(r.value).toBe("200");

    r.value = "";
    r.dispatchEvent(new Event("change", { bubbles: true }));
    await flush();
    expect(changes).toHaveLength(1);
    expect(r.value).toBe("200");

    const hex = query<HTMLInputElement>(".part-hex");
    hex.value = "1a2";
    hex.dispatchEvent(new Event("change", { bubbles: true }));
    await flush();
    expect(changes).toEqual(["#C82030", "#11AA22"]);
    expect(hex.value).toBe("11AA22");

    hex.value = "#A1B2C3";
    hex.dispatchEvent(new Event("change", { bubbles: true }));
    await flush();
    expect(changes[2]).toBe("#A1B2C3");

    hex.value = "zzzz";
    hex.dispatchEvent(new Event("change", { bubbles: true }));
    await flush();
    expect(changes).toHaveLength(3);
    expect(hex.value).toBe("A1B2C3");
  });

  it("auto 下 Hex 输入位数切换 hex3/hex6；保留内部 alpha 于非 hex 输出", async () => {
    const { changes, query, openPanel } = mountColor({
      props: { value: "rgba(0,0,0,0.5)", valueType: "auto" },
    });
    await openPanel();
    const hex = query<HTMLInputElement>(".part-hex");
    hex.value = "0f0";
    hex.dispatchEvent(new Event("change", { bubbles: true }));
    await flush();
    // auto 下用户主动输入 hex，切到 hex3（丢弃 alpha 显示位，内部 a 保留但 hex 格式不含 alpha）
    expect(changes[0]).toBe("#0F0");

    const rgbaCase = mountColor({
      props: { value: "rgba(0,0,0,0.5)", valueType: "rgba" },
    });
    await rgbaCase.openPanel();
    const rh = rgbaCase.query<HTMLInputElement>(".part-hex");
    rh.value = "FF0000";
    rh.dispatchEvent(new Event("change", { bubbles: true }));
    await flush();
    expect(rgbaCase.changes[0]).toBe("rgba(255,0,0,0.5)");
  });

  it("透明度输入仅在带 alpha 输出时修改并输出正确格式（rgba / rgba-tuple / alpha）", async () => {
    const rgba = mountColor({
      props: { value: "rgba(10,20,30,1)", valueType: "rgba" },
    });
    await rgba.openPanel();
    const a = rgba.query<HTMLInputElement>(".part-alpha");
    a.value = "25";
    a.dispatchEvent(new Event("change", { bubbles: true }));
    await flush();
    expect(rgba.changes).toEqual(["rgba(10,20,30,0.25)"]);

    a.value = "150";
    a.dispatchEvent(new Event("change", { bubbles: true }));
    await flush();
    expect(rgba.changes).toHaveLength(1);
    expect(a.value).toBe("25");

    const rt = mountColor({
      props: { value: [10, 20, 30, 1], valueType: "rgba-tuple" },
    });
    await rt.openPanel();
    const ra = rt.query<HTMLInputElement>(".part-alpha");
    ra.value = "10";
    ra.dispatchEvent(new Event("change", { bubbles: true }));
    await flush();
    expect(rt.changes).toEqual([[10, 20, 30, 0.1]]);
  });

  it("主输入框直接键入：auto 按输入形态更新 _autoType；非法恢复原值不 emit", async () => {
    const { changes, query } = mountColor({
      props: { value: "#FFFFFF", valueType: "auto" },
    });
    const main = query<HTMLInputElement>(".ti-input-box .main-body input");

    main.value = "rgb(10,20,30)";
    main.dispatchEvent(new Event("change", { bubbles: true }));
    await flush();
    expect(changes).toEqual(["rgb(10,20,30)"]);
    expect(main.value).toBe("rgb(10,20,30)");

    // auto 保持刚推断出的 rgb 类型
    const suffix = query(".ti-input-color .at-suffix");
    leftClick(suffix);
    await flush();
    leftClick(query('.part-hues .part-swatch[data-color="#FF0000"]'));
    await flush();
    expect(changes[1]).toBe("rgb(255,0,0)");

    main.value = "#1A2B3C";
    main.dispatchEvent(new Event("change", { bubbles: true }));
    await flush();
    expect(changes[2]).toBe("#1A2B3C");

    main.value = "rgba(1, 2, 3, 0.5)";
    main.dispatchEvent(new Event("change", { bubbles: true }));
    await flush();
    expect(changes[3]).toBe("rgba(1,2,3,0.5)");

    main.value = "not-a-color";
    main.dispatchEvent(new Event("change", { bubbles: true }));
    await flush();
    expect(changes).toHaveLength(4);
    expect(main.value).toBe("rgba(1,2,3,0.5)");

    main.value = "";
    main.dispatchEvent(new Event("change", { bubbles: true }));
    await flush();
    expect(changes).toHaveLength(4);
    expect(main.value).toBe("rgba(1,2,3,0.5)");
  });

  it("显式 valueType 覆盖手输形态编码", async () => {
    const { changes, query } = mountColor({
      props: { value: "rgb(0,0,0)", valueType: "rgb" },
    });
    const main = query<HTMLInputElement>(".ti-input-box .main-body input");
    main.value = "#FFFFFF";
    main.dispatchEvent(new Event("change", { bubbles: true }));
    await flush();
    expect(changes).toEqual(["rgb(255,255,255)"]);
  });

  it("canInput=false 时原生输入框只读但仍可开面板；readonly 完全不可改且不开面板", async () => {
    const ci = mountColor({ props: { value: "#112233", canInput: false } });
    await flush();
    expect(ci.query<HTMLInputElement>(".main-body input").readOnly).toBe(true);
    await ci.openPanel();
    expect(ci.root.querySelector(".ti-input-color-panel")).toBeTruthy();
    leftClick(ci.query('.part-swatch[data-color="#FF0000"]'));
    await flush();
    expect(ci.changes).toEqual(["#FF0000"]);

    const ro = mountColor({ props: { value: "#112233", readonly: true } });
    await ro.openPanel();
    expect(ro.root.querySelector(".ti-input-color-panel")).toBeNull();
    expect(ro.query<HTMLInputElement>(".main-body input").readOnly).toBe(true);
  });

  it("清除颜色统一 emit null 并关闭浮层；clearable=false 时清除禁用", async () => {
    const m = mountColor({ props: { value: 0.5, valueType: "rgba-tuple" } });
    await m.openPanel();
    leftClick(m.query(".part-clear"));
    await flush();
    expect(m.changes).toEqual([null]);
    expect(m.root.querySelector(".ti-input-color-panel")).toBeNull();

    const nc = mountColor({ props: { value: "#FF0000", clearable: false } });
    await nc.openPanel();
    const btn = nc.query<HTMLButtonElement>(".part-clear");
    expect(btn.disabled).toBe(true);
    leftClick(btn);
    await flush();
    expect(nc.changes).toEqual([]);
  });

  it("Escape 键关闭浮层并移除 document 监听", async () => {
    const { root, openPanel } = mountColor({ props: { value: "#FF0000" } });
    await openPanel();
    expect(root.querySelector(".ti-input-color-panel")).toBeTruthy();
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
    );
    await flush();
    expect(root.querySelector(".ti-input-color-panel")).toBeNull();
  });

  it("v-model 回写（exampleModel change->value）不循环多发、alpha 回写不丢内部 RGB", async () => {
    const { state, changes, query, openPanel } = mountColor({
      props: { value: "#336699", valueType: "auto" },
      vModel: true,
    });
    await openPanel();
    leftClick(query('.part-swatch[data-color="#FF0000"]'));
    await flush(8);
    expect(changes).toEqual(["#FF0000"]);
    expect(state.value).toBe("#FF0000");

    // 切到 alpha 类型并修改透明度，回写 0.5 后内部 RGB 不丢
    state.valueType = "alpha";
    await flush();
    const a = query<HTMLInputElement>(".part-alpha");
    a.value = "30";
    a.dispatchEvent(new Event("change", { bubbles: true }));
    await flush(8);
    expect(changes).toEqual(["#FF0000", 0.3]);
    expect(state.value).toBe(0.3);
    // 面板保持打开且 r 值仍是 255
    expect(query<HTMLInputElement>(".part-r").value).toBe("255");
  });

  it("className 与 style 合并到根元素", async () => {
    const { root } = mountColor({
      props: {
        value: "#FF0000",
        className: "my-custom-color",
        style: { marginTop: "12px" },
        width: "240px",
      },
    });
    await flush();
    const top = root.querySelector<HTMLElement>(".ti-input-color")!;
    expect(top.classList.contains("my-custom-color")).toBe(true);
    expect(top.classList.contains("ti-input-color")).toBe(true);
    expect(top.style.marginTop).toBe("12px");
    expect(top.style.width).toBe("240px");
  });

  it("preview 色块叠加上层 rgba 背景反映 alpha", async () => {
    const { root } = mountColor({
      props: { value: "rgba(255,0,0,0.5)", valueType: "rgba" },
    });
    await flush();
    const overlay = root.querySelector<HTMLElement>(".part-preview-color")!;
    expect(overlay.style.backgroundColor.replace(/\s+/g, "")).toBe(
      "rgba(255,0,0,0.5)"
    );
  });
});


//-----------------------------------------------------
// 审核回归：显式 valueType='alpha' 下精确表达 alpha 0 与 1
//-----------------------------------------------------
describe("TiInputColor alpha=0/1 explicit valueType sync regression", () => {
  const tick = async () => {
    for (let i = 0; i < 4; i++) await nextTick();
  };

  it("parseColorInput 仅在显式 alpha 下把 0 与 1 解析为透明度，auto 仍为灰度", () => {
    expect(parseColorInput(0, "alpha")).toEqual({ r: 0, g: 0, b: 0, a: 0 });
    expect(parseColorInput(1, "alpha")).toEqual({ r: 0, g: 0, b: 0, a: 1 });
    expect(parseColorInput(1.2, "alpha")).toBeNull();
    expect(parseColorInput(0)).toEqual({ r: 0, g: 0, b: 0, a: 1 });
    expect(parseColorInput(1)).toEqual({ r: 1, g: 1, b: 1, a: 1 });
  });

  it("挂载 value=0 valueType=alpha 显示 0 与面板透明度 0，外部 value 从 0.5 改到 0 同步", async () => {
    const m = mountColor({ props: { value: 0, valueType: "alpha" } });
    await m.openPanel();
    await tick();
    expect(m.query<HTMLInputElement>(".ti-input-box .main-body input").value).toBe("0");
    expect(m.query<HTMLInputElement>(".part-alpha").value).toBe("0");

    m.state.value = 0.5;
    await tick();
    expect(m.query<HTMLInputElement>(".ti-input-box .main-body input").value).toBe("0.5");
    expect(m.query<HTMLInputElement>(".part-alpha").value).toBe("50");

    m.state.value = 0;
    await tick();
    expect(m.query<HTMLInputElement>(".ti-input-box .main-body input").value).toBe("0");
    expect(m.query<HTMLInputElement>(".part-alpha").value).toBe("0");
  });
});
