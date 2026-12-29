// @vitest-environment happy-dom
import { createApp, h, nextTick, reactive } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Dicts,
  TiCheck,
  TiCheckList,
  TiDroplist,
  TiInput,
  TiInputCode,
  TiInputCodeInfo,
  TiInputMultiLines,
  TiInputNum,
  TiInputNumRange,
  TiInputNumUnit,
  TiInputPassword,
  TiInputText,
  TiRadioList,
  TiSwitcher,
  TiToggle,
  evalPasswdStrength,
} from "@site0/tijs";
import type { CheckListProps, DroplistProps, InputBoxProps } from "@site0/tijs";

// 编译期契约锁定：DroplistProps 类型层 Omit canInput / trimed / mustInOptions，但保留 tipUseHint。
// 若未来源码把 Omit 拿掉或错误改窄 tipUseHint，下面 @ts-expect-error 或正例会触发 TS 诊断。
const dropTypeOk: DroplistProps = {
  value: "cat",
  options: [{ value: "cat", text: "Cat" }],
  tipUseHint: true,
};
void dropTypeOk;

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

function mountC(comp: unknown, props: Record<string, any>, slots?: Record<string, any>) {
  const root = document.createElement("div");
  document.body.appendChild(root);
  const state = reactive({ ...props });
  const app = createApp({
    render: () => h(comp as any, state, slots),
  });
  app.mount(root);
  cleanups.push(() => {
    app.unmount();
    root.remove();
  });
  return { root, state };
}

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
function rootBarDel(root: ParentNode): Element {
  const bars = root.querySelectorAll(".ti-actionbar .bar-item .bar-item-info");
  if (bars.length < 2) throw new Error("expected add & del bar items, got " + bars.length);
  return bars[1];
}

const catDog = [
  { value: "cat", text: "Cat" },
  { value: "dog", text: "Dog" },
];

describe("T-INPUT-A legacy defaults & T07 contract snapshots", () => {
  it("type-level: DroplistProps Omit 三项但保留 tipUseHint；data 不在 CheckListProps", async () => {
    const okDrop: DroplistProps = { value: "cat", tipUseHint: false };
    // @ts-expect-error DroplistProps 类型 Omit 了 canInput
    const badCanInput: DroplistProps = { canInput: true };
    // @ts-expect-error DroplistProps 类型 Omit 了 mustInOptions
    const badMust: DroplistProps = { mustInOptions: false };
    // @ts-expect-error DroplistProps 类型 Omit 了 trimed
    const badTrim: DroplistProps = { trimed: true };
    expect(okDrop.tipUseHint).toBe(false);
    expect([badCanInput, badMust, badTrim].length).toBe(3);

    // DictInput 类型不含 DictSetup 字面量（box3 options 直传 DictSetup 对象字面量报错，应注册命名字典传字符串）
    // @ts-expect-error InputBoxProps.options 的 TS 类型 DictInput 不含 DictSetup 对象字面量
    const badSetup: InputBoxProps = { options: { data: [{ value: "a" }] } };
    void badSetup;
  });

  it("box3 value 默认 ''、keepEmptyValue 未消费且空串保持 '' 而非 null、trimed:false 仍执行 $TRIM", async () => {
    const d = mountC(TiInput, {});
    await flush();
    expect(qs<HTMLInputElement>(d.root, "input").value).toBe("");

    for (const keep of [false, true]) {
      const ch: any[] = [];
      const m = mountC(TiInput, {
        value: "abc",
        keepEmptyValue: keep,
        onChange: (v: any) => ch.push(v),
      });
      await flush();
      const input = qs<HTMLInputElement>(m.root, "input");
      input.value = "";
      input.dispatchEvent(new Event("change"));
      await flush();
      expect(ch).toEqual([""]);
    }

    // trimed 开关在 useValuePipe 中未接线：trimed:false 仍执行默认 $TRIM
    const chTrim: any[] = [];
    const mt = mountC(TiInput, {
      value: "abc",
      trimed: false,
      onChange: (v: any) => chTrim.push(v),
    });
    await flush();
    const inT = qs<HTMLInputElement>(mt.root, "input");
    inT.value = "  xyz  ";
    inT.dispatchEvent(new Event("change"));
    await flush();
    expect(chTrim).toEqual(["xyz"]);
  });

  it("box3 只 emit change 与图标 click:*；focus/blur/click 声明但不发射；head/tail 插槽位置正确", async () => {
    const evs: string[] = [];
    const { root } = mountC(
      TiInput,
      {
        value: "x",
        prefixIconFor: "click",
        suffixIconFor: "click",
        onFocus: () => evs.push("focus"),
        onBlur: () => evs.push("blur"),
        onClick: () => evs.push("click"),
        "onClick:prefix-icon": (...args: any[]) => evs.push(`pre:${args.length}`),
        "onClick:suffix-icon": (...args: any[]) => evs.push(`suf:${args.length}`),
      },
      {
        head: () => h("b", { class: "slot-head" }, "H"),
        tail: () => h("b", { class: "slot-tail" }, "T"),
      }
    );
    await flush();
    const input = qs<HTMLInputElement>(root, "input");
    input.focus();
    input.dispatchEvent(new FocusEvent("focus"));
    click(qs(root, ".part-main"));
    input.dispatchEvent(new FocusEvent("blur"));
    click(qs(root, ".icon-part.at-prefix"));
    click(qs(root, ".icon-part.at-suffix"));
    await flush();

    expect(evs).toEqual(["pre:0", "suf:0"]);
    const partMain = qs(root, ".part-main");
    const kids = Array.from(partMain.children);
    expect(kids[0].classList.contains("slot-head")).toBe(true);
    expect(kids[1].classList.contains("main-body")).toBe(true);
    expect(kids[kids.length - 1].classList.contains("slot-tail")).toBe(true);
  });

  it("box3 valueType val/std-item/raw-item 载荷与 mustInOptions 提交、初值候选外回退、autoPrefixIcon 未接线", async () => {
    const opts = [
      { value: "cat", text: "Cat", icon: "fas-cat", kind: "mammal" },
      { value: "dog", text: "Dog", icon: "fas-dog", kind: "mammal" },
    ];
    // val
    // 分别挂载三种 valueType 并收集
    for (const vt of ["val", "std-item", "raw-item"] as const) {
      const ch: any[] = [];
      const m = mountC(TiInput, {
        options: opts,
        valueType: vt,
        optionKeepRaw: true,
        onChange: (v: any) => ch.push(v),
      });
      await flush();
      click(qs(m.root, ".part-main"));
      await flush(12);
      click(m.root.querySelectorAll(".part-options .list-item .as-text")[0]);
      await flush(10);
      expect(ch).toHaveLength(1);
      if (vt === "val") {
        expect(ch[0]).toBe("cat");
      } else if (vt === "std-item") {
        expect(Object.keys(ch[0]).sort()).toEqual(["icon", "text", "tip", "value"]);
        expect(ch[0].value).toBe("cat");
        expect(ch[0].text).toBe("Cat");
      } else {
        expect(ch[0]).toEqual({ value: "cat", text: "Cat", icon: "fas-cat", kind: "mammal" });
      }
    }

    for (const [mio, expected] of [[true, null], [false, "bird"]] as const) {
      const ch: any[] = [];
      const m = mountC(TiInput, { value: "cat", options: opts, mustInOptions: mio, onChange: (v: any) => ch.push(v) });
      await flush();
      const input = qs<HTMLInputElement>(m.root, "input");
      input.value = "bird";
      input.dispatchEvent(new Event("change"));
      await flush(10);
      expect(ch).toEqual([expected]);
    }

    // 初值不在候选：_current_item 为 undefined，显示层回退裸串 'otter'，不发 change 纠正
    const chInit: any[] = [];
    const mInit = mountC(TiInput, { value: "otter", options: opts, mustInOptions: true, onChange: (v: any) => chInit.push(v) });
    await flush(10);
    expect(qs<HTMLInputElement>(mInit.root, "input").value).toBe("otter");
    expect(chInit).toEqual([]);

    // autoPrefixIcon 开关本身 box3 未读取：单独 true 不出现前缀图标；prefixIcon 非空时优先显示当前项 icon
    const ap = mountC(TiInput, { value: "cat", options: opts, mustInOptions: true, autoPrefixIcon: true });
    await flush(10);
    expect(ap.root.querySelectorAll(".icon-part.at-prefix")).toHaveLength(0);
    const ap2 = mountC(TiInput, { value: "cat", options: opts, mustInOptions: true, prefixIcon: "fas-star", autoPrefixIcon: false });
    await flush(10);
    expect(qs(ap2.root, ".icon-part.at-prefix").innerHTML).toContain("fa-cat");
  });

  it("box3 tipUseHint 默认 false，true + renderHint/hintVars 走 queryData 并烹饪 hint；forceCookHint 与空串回退", async () => {
    const qCalls: string[] = [];
    for (const nm of ["tia-lc-off", "tia-lc-on", "tia-lc-cook", "tia-lc-force", "tia-lc-force-off"]) {
      Dicts.createDict(
        Dicts.makeDictOptions({
          data: [{ value: "CN", text: "China" }, { value: "US", text: "USA" }],
          query: async (_d: any, hint: any) => {
            qCalls.push(`${nm}:${String(hint)}`);
            return [{ value: "CN", text: "China" }];
          },
          value: "value",
          text: "text",
        }),
        nm
      );
    }
    const rOff = mountC(TiInput, { options: "tia-lc-off" }); // 默认 tipUseHint: false
    await flush(8);
    click(qs(rOff.root, ".part-main"));
    await flush(10);
    expect(qCalls).toEqual([]);

    const rOn = mountC(TiInput, { options: "tia-lc-on", tipUseHint: true });
    await flush(8);
    qs<HTMLInputElement>(rOn.root, "input").value = "CN";
    click(qs(rOn.root, ".part-main"));
    await flush(12);

    const rCook = mountC(TiInput, {
      options: "tia-lc-cook",
      tipUseHint: true,
      renderHint: "${hint}:${country}",
      hintVars: { country: "US" },
    });
    await flush(8);
    qs<HTMLInputElement>(rCook.root, "input").value = "Ch";
    click(qs(rCook.root, ".part-main"));
    await flush(12);

    // forceCookHint 让空 hint 也进入 queryData，但 queryData('') 内部空串回退 getData（不调用 query）；
    // 若 renderHint 烹饪出非空串 'ALL_' 则真实调用 query('ALL_')；只开 forceCookHint 不开 tipUseHint 不走 query。
    const rForceEmpty = mountC(TiInput, { options: "tia-lc-force", tipUseHint: true, forceCookHint: true });
    await flush(8);
    click(qs(rForceEmpty.root, ".part-main"));
    await flush(12);

    const rForceOff = mountC(TiInput, { options: "tia-lc-force-off", tipUseHint: false, forceCookHint: true });
    await flush(8);
    click(qs(rForceOff.root, ".part-main"));
    await flush(12);

    expect(qCalls).toEqual(["tia-lc-on:CN", "tia-lc-cook:Ch:US"]);
  });

  it("TiDroplist 固定 canInput:false/mustInOptions:true（常规路径），非 change 事件均不外发，无插槽", async () => {
    const evs: Array<[string, any]> = [];
    const { root } = mountC(TiDroplist, {
      value: "otter",
      options: catDog,
      prefixIconFor: "click",
      suffixIconFor: "click",
      onChange: (v: any) => evs.push(["change", v]),
      onFocus: () => evs.push(["focus", 1]),
      onBlur: () => evs.push(["blur", 1]),
      onClick: () => evs.push(["click", 1]),
      "onClick:prefix-icon": () => evs.push(["click:prefix-icon", 1]),
      "onClick:suffix-icon": () => evs.push(["click:suffix-icon", 1]),
    }, {
      head: () => h("b", { class: "drop-head" }, "H"),
    });
    await flush(10);
    const input = qs<HTMLInputElement>(root, "input");
    expect(input.readOnly).toBe(true);
    expect(input.value).toBe("otter"); // 初值不在候选：回退裸串 otter，0 change
    expect(evs).toEqual([]);
    expect(root.querySelectorAll(".drop-head")).toHaveLength(0);

    click(qs(root, ".part-main"));
    await flush(12);
    click(root.querySelectorAll(".part-options .list-item .as-text")[1]);
    await flush(10);
    click(qs(root, ".icon-part.at-prefix")); // prefixIconFor: "click" 的内层事件未被 Droplist 转发
    input.focus();
    input.dispatchEvent(new FocusEvent("focus"));
    input.dispatchEvent(new FocusEvent("blur"));
    await flush();
    expect(evs).toEqual([["change", "dog"]]);
  });

  it("TiDroplist 运行时 JS 强传 Omit 字段经 $attrs fallthrough 覆盖内层绑定的 legacy 边界", async () => {
    const ch: any[] = [];
    const { root } = mountC(TiDroplist as any, {
      value: "cat",
      options: catDog,
      canInput: true,
      mustInOptions: false,
      onChange: (v: any) => ch.push(v),
    });
    await flush(10);
    const input = qs<HTMLInputElement>(root, "input");
    expect(input.readOnly).toBe(false); // $attrs 后合并覆盖 :canInput="false"
    input.value = "bird";
    input.dispatchEvent(new Event("change"));
    await flush(10);
    expect(ch).toEqual(["bird"]); // mustInOptions:false 覆盖内层固定 true 后未命中不再清 null
  });

  it("TiInputText 两种 valueType 都是 textarea；trimed 默认不 trim；list 拆行去空行", async () => {
    const chText: any[] = [];
    const t = mountC(TiInputText, { value: "hello", valueType: "text", onChange: (v: any) => chText.push(v) });
    await flush();
    expect(t.root.querySelectorAll("textarea")).toHaveLength(1);
    expect(t.root.querySelectorAll("input")).toHaveLength(0);
    const ta = qs<HTMLTextAreaElement>(t.root, "textarea");
    ta.value = "  x  ";
    ta.dispatchEvent(new Event("change"));
    await flush();
    expect(chText).toEqual(["  x  "]);

    const chTrim: any[] = [];
    const tt = mountC(TiInputText, { value: "hello", trimed: true, onChange: (v: any) => chTrim.push(v) });
    await flush();
    const ta2 = qs<HTMLTextAreaElement>(tt.root, "textarea");
    ta2.value = "  x  ";
    ta2.dispatchEvent(new Event("change"));
    await flush();
    expect(chTrim).toEqual(["x"]);

    const chList: any[] = [];
    const l = mountC(TiInputText, { value: ["a", "b"], valueType: "list", onChange: (v: any) => chList.push(v) });
    await flush();
    expect(qs<HTMLTextAreaElement>(l.root, "textarea").value).toBe("a\nb");
    const ta3 = qs<HTMLTextAreaElement>(l.root, "textarea");
    ta3.value = "  x  \n\ny  ";
    ta3.dispatchEvent(new Event("change"));
    await flush();
    expect(chList).toEqual([["x", "y"]]);
  });

  it("TiInputMultiLines autoFilterNilItem 只滤 nil 不滤空串；emptyAsNull 仅对空数组生效；未接线项", async () => {
    // DOM 受控验证 joinValue 的过滤与 emptyAsNull 边界
    const mNil = mountModel(TiInputMultiLines, ["a", "b"], { autoFilterNilItem: true });
    await flush();
    click(qs(mNil.root, ".line-del")); // 清空第 0 行 -> 空串未被 autoFilterNilItem 滤掉
    await flush();
    expect(mNil.changes).toEqual([["", "b"]]);

    const mNull = mountModel(TiInputMultiLines, ["a"], { emptyAsNull: true });
    await flush();
    click(qs(mNull.root, ".as-checker"));
    await flush();
    click(rootBarDel(mNull.root)); // removeChecked 清空数组 -> null
    await flush();
    expect(mNull.changes).toEqual([null]);

    // DOM 层：emptyRoadblock / actionBar / inputConfig 当前未接入视图
    const { root } = mountC(TiInputMultiLines, {
      value: [],
      actionBar: { items: [{ text: "CUSTOM_BAR_TXT" }] },
      emptyRoadblock: { text: "CUSTOM_ROADBLOCK_TXT" },
      inputConfig: { prefixIcon: "fas-star" },
    });
    await flush();
    expect(root.textContent).not.toContain("CUSTOM_BAR_TXT");
    expect(root.textContent).not.toContain("CUSTOM_ROADBLOCK_TXT");
    expect(root.querySelectorAll(".ti-actionbar .bar-item").length).toBeGreaterThan(3);
    expect(root.querySelector("blockquote.as-empty")).not.toBeNull();
    expect(root.querySelectorAll(".line-item .ti-input-box")).toHaveLength(0);

    // 非只读默认 newItem 是一个空格
    const ch: any[] = [];
    const r2 = mountC(TiInputMultiLines, { value: ["a"], onChange: (v: any) => ch.push(v) });
    await flush();
    click(qs(r2.root, ".ti-actionbar .bar-item .bar-item-info"));
    await flush();
    expect(ch).toEqual([["a", " "]]);
  });

  it("TiInputPassword 默认 value:null/autoSelect:true、每次 input 发 change、清空为 null、强度五档算法", async () => {
    const { root } = mountC(TiInputPassword, {});
    await flush();
    const input = qs<HTMLInputElement>(root, "input.part-input");
    expect(input.value).toBe("");
    expect(root.querySelectorAll(".part-indicator")).toHaveLength(1);
    expect(root.querySelectorAll(".part-toggle")).toHaveLength(1);

    const m = mountModel(TiInputPassword, "abc");
    await flush();
    const inp = qs<HTMLInputElement>(m.root, "input.part-input");
    for (const v of ["ab", "abcd", "", ""]) {
      inp.value = v;
      inp.dispatchEvent(new Event("input"));
      await flush();
    }
    // 受控回写下：ab、abcd 与清空为 null 各发一次，重复 '' 与当前 null 相等不再发
    expect(m.changes).toEqual(["ab", "abcd", null]);

    expect(evalPasswdStrength(null, 8)).toBe(0);
    expect(evalPasswdStrength("", 8)).toBe(0);
    expect(evalPasswdStrength("aaaa", 8)).toBe(1); // 长度 4 < weakSize 8 短路 level 1
    expect(evalPasswdStrength("abcdefgh", 8)).toBe(1); // 长度分 1 + 小写 1 = 2 -> level 1
    expect(evalPasswdStrength("abcdefghij", 8)).toBe(2); // 长度分 2 + 小写 1 = 3 -> level 2
    expect(evalPasswdStrength("ABCDEFGHIJKLMN12", 8)).toBe(3); // 长度分 3 + 大写/数字 2 = 5 -> level 3
    expect(evalPasswdStrength("a1!Abcdef", 8)).toBe(4); // 长度 1 + 四类 4 + 组合 2 = 7 -> level 4
    expect(evalPasswdStrength("a1!Abcdef1234567", 8)).toBe(5); // 长度 3 + 四类 4 + 组合 2 = 9 -> level 5
    expect(evalPasswdStrength("a1!", 8)).toBe(1);
    expect(evalPasswdStrength("a1!", 0)).toBe(2); // weakSize 0 关闭长度短路，3 类字符得分 4 -> level 2
  });

  it("TiInputNum options 不透传、录入前不过滤非数字（提交得 NaN/'NaN'）、precision/valueType/clamp legacy", async () => {
    const chNum: any[] = [];
    const n1 = mountC(TiInputNum, { value: 1, onChange: (v: any) => chNum.push(v) });
    await flush();
    qs<HTMLInputElement>(n1.root, "input");
    const i1 = qs<HTMLInputElement>(n1.root, "input");
    i1.value = "abc";
    i1.dispatchEvent(new Event("change"));
    await flush(8);
    expect(chNum).toHaveLength(1);
    expect(Number.isNaN(chNum[0])).toBe(true);

    const chStr: any[] = [];
    const n2 = mountC(TiInputNum, { value: "1", onChange: (v: any) => chStr.push(v) });
    await flush();
    const i2 = qs<HTMLInputElement>(n2.root, "input");
    i2.value = "abc";
    i2.dispatchEvent(new Event("change"));
    await flush(8);
    expect(chStr).toEqual(["NaN"]); // valueType auto：初值 string -> str 模式输出字符串 'NaN'

    for (const [pr, expected] of [[undefined, 2.5678], [0, 2.5678], [1, 3], [100, 2.57]] as const) {
      const ch: any[] = [];
      const m = mountC(TiInputNum, { value: 1, precision: pr, onChange: (v: any) => ch.push(v) });
      await flush();
      const input = qs<HTMLInputElement>(m.root, "input");
      input.value = "2.5678";
      input.dispatchEvent(new Event("change"));
      await flush(8);
      expect(ch).toEqual([expected]); // precision 默认 0 时 Num.round(n,0) 原样返回不取整
    }

    // fixed 模式用未四舍五入的 v 调 toFixed，而 num/str 用 round 后的 v2
    const chFixed: any[] = [];
    const mf = mountC(TiInputNum, { value: 1, valueType: "fixed", decimalPlaces: 2, precision: 10, onChange: (v: any) => chFixed.push(v) });
    await flush();
    const inf = qs<HTMLInputElement>(mf.root, "input");
    inf.value = "3.4567";
    inf.dispatchEvent(new Event("change"));
    await flush(8);
    expect(chFixed).toEqual(["3.46"]);

    // min/max 在 round 后夹取
    const chClamp: any[] = [];
    const mc = mountC(TiInputNum, { value: 10, maxValue: 50, onChange: (v: any) => chClamp.push(v) });
    await flush();
    const ic = qs<HTMLInputElement>(mc.root, "input");
    ic.value = "88";
    ic.dispatchEvent(new Event("change"));
    await flush(8);
    expect(chClamp).toEqual([50]);

    // options 声明了但不透传给内部 TiInput
    const mo = mountC(TiInputNum, { value: 1, options: [{ value: 1, text: "One" }, { value: 2, text: "Two" }] });
    await flush();
    click(qs(mo.root, ".part-main"));
    await flush(12);
    expect(mo.root.querySelectorAll(".part-options")).toHaveLength(0);

    // value 默认 null -> 显示空串；清空后提交 null
    const chClr: any[] = [];
    const mClr = mountC(TiInputNum, { value: 10, onChange: (v: any) => chClr.push(v) });
    await flush();
    const iClr = qs<HTMLInputElement>(mClr.root, "input");
    iClr.value = "";
    iClr.dispatchEvent(new Event("change"));
    await flush(8);
    expect(chClr).toEqual([null]);
  });

  it("TiInputNumRange 初值显示、readonly 只读文本、clearRange 发 null、max-only 被 isEmpty 误判现状", async () => {
    const d = mountC(TiInputNumRange, { value: "[1,23]" });
    await flush();
    expect(qs(d.root, ".for-val").textContent?.trim()).toBeTruthy();
    expect(d.root.querySelectorAll("a.for-del")).toHaveLength(1);

    const ch: any[] = [];
    const c = mountC(TiInputNumRange, { value: "[1,23]", onChange: (v: any) => ch.push(v) });
    await flush();
    click(qs(c.root, "a.for-del"));
    await flush();
    expect(ch).toEqual([null]);

    // useInputRangeApi isEmpty 源码写为 !hasMinValue && !hasMinValue：只有上界时被当空值并隐藏删除按钮
    const mOnly = mountC(TiInputNumRange, {
      value: { hasMinValue: false, hasMaxValue: true, maxValue: 10, maxValueIncluded: true },
      valueType: "info",
    });
    await flush();
    expect(qs(mOnly.root, ".ti-input-range-box").classList.contains("is-empty")).toBe(true);
    expect(mOnly.root.querySelectorAll("a.for-del")).toHaveLength(0);
  });

  it("TiInputNumUnit numAsStr 未实现、precise 非 Props、value 默认 undefined、valueType:'str' 与 units 行为", async () => {
    for (const extra of [{ numAsStr: true }, { valueType: "str" }]) {
      const ch: any[] = [];
      const { root } = mountC(TiInputNumUnit, {
        value: { number: 1.234, unit: "KG" },
        units: { options: [{ value: "KG", text: "KG" }] },
        ...extra,
        onChange: (v: any) => ch.push(v),
      });
      await flush();
      const numInput = qs<HTMLInputElement>(root, ".part-number input");
      numInput.value = "2.5678";
      numInput.dispatchEvent(new Event("change"));
      await flush(8);
      if ("numAsStr" in extra) {
        expect(ch).toEqual([{ number: 2.5678, unit: "KG" }]); // numAsStr:true 仍是 number
      } else {
        expect(ch).toEqual([{ number: "2.5678", unit: "KG" }]); // valueType:'str' 才得到字符串数字
      }
    }

    // 自定义 setNumber 函数可显式转字符串
    const chCus: any[] = [];
    const mCus = mountC(TiInputNumUnit, {
      value: { number: 1, unit: "KG" },
      setNumber: (vars: any, num: any) => {
        vars.number = String(num);
      },
      onChange: (v: any) => chCus.push(v),
    });
    await flush();
    const ic = qs<HTMLInputElement>(mCus.root, ".part-number input");
    ic.value = "7.5";
    ic.dispatchEvent(new Event("change"));
    await flush(8);
    expect(chCus).toEqual([{ number: "7.5", unit: "KG" }]);

    // 默认 value undefined -> 数字默认 0、单位空串；单位默认允许手输（readOnly false），unitSelectOnly:true 时 readOnly true
    const d = mountC(TiInputNumUnit, {});
    await flush();
    const inputs = d.root.querySelectorAll("input");
    expect(inputs[0].value).toBe("0");
    expect(inputs[1].value).toBe("");
    expect((inputs[1] as HTMLInputElement).readOnly).toBe(false);

    const uOnly = mountC(TiInputNumUnit, { unitSelectOnly: true });
    await flush();
    expect(qs<HTMLInputElement>(uOnly.root, ".part-unit input").readOnly).toBe(true);
    expect(qs(uOnly.root, ".part-unit").getAttribute("style")).toContain("width: 4em");
  });

  it("TiInputCode 变体默认值覆盖、valueType 被固定 std-item、描述回退、customizeStyle 的 _rawItem 时序与事件", async () => {
    const options = [
      { value: "BO", text: "Boat", tip: "T1" },
      { value: "WT", text: "Weight", tip: "T2" },
    ];
    const args: any[] = [];
    const ch: any[] = [];
    const iconClicks: string[] = [];
    const { root, state } = mountC(TiInputCode, {
      value: "BO",
      options,
      prefixIconFor: "click",
      valueType: "raw-item", // 传给 TiInputCode 会被内部固定 valueType="std-item" 覆盖
      customizeStyle: (it: any) => {
        args.push(it ? JSON.parse(JSON.stringify(it)) : it);
        return undefined;
      },
      onChange: (v: any) => ch.push(v),
      "onClick:prefix-icon": () => iconClicks.push("prefix"),
    });
    await flush(12);
    expect(qs(root, ".as-code-text .as-text").textContent).toBe("Boat"); // useRawValue:true -> text ?? tip ?? value

    click(qs(root, ".icon-part.at-prefix"));
    await flush();
    expect(iconClicks).toEqual(["prefix"]); // click:prefix-icon 未声明，经 fallthrough 到内层 TiInput 可收到

    click(qs(root, ".part-main"));
    await flush(12);
    click(root.querySelectorAll(".part-options .list-item .as-text")[1]);
    await flush(12);
    expect(ch).toEqual(["WT"]); // 输出标量编码而非 raw-item 对象
    expect(qs(root, ".as-code-text .as-text").textContent).toBe("Weight");
    // customizeStyle 参数 _rawItem 未在选择时更新：仍是上次 props.value='BO' 加载的对象
    expect(args[args.length - 1]).toMatchObject({ value: "BO" });

    state.value = "";
    await flush(12);
    expect(qs(root, ".as-code-text .as-text").textContent).toBe(""); // descriptionPlaceholder 缺省 ''
    expect(args[args.length - 1]).toMatchObject({ value: "BO" }); // _rawItem 清空 props.value 时也未刷新

    // 描述回退：useRawValue:false -> tip ?? text ?? value；getDescription 优先；descriptionPlaceholder 自定义
    const d2 = mountC(TiInputCode, {
      value: "BO",
      options: [{ value: "BO", text: "Boat", tip: "TipFirst" }],
      useRawValue: false,
    });
    await flush(12);
    expect(qs(d2.root, ".as-code-text .as-text").textContent).toBe("TipFirst");

    const d3 = mountC(TiInputCode, { value: "", options, descriptionPlaceholder: "NONE_SEL" });
    await flush(10);
    expect(qs(d3.root, ".as-code-text .as-text").textContent).toBe("NONE_SEL");

    // valueCase:'upperAll' 默认：输入小写编码命中大写候选时提交大写编码
    const chUp: any[] = [];
    const mUp = mountC(TiInputCode, { options, onChange: (v: any) => chUp.push(v) });
    await flush(10);
    const inUp = qs<HTMLInputElement>(mUp.root, "input");
    inUp.value = "wt";
    inUp.dispatchEvent(new Event("change"));
    await flush(10);
    expect(chUp).toEqual(["WT"]);

    // 注册表 simple 是 index 内联配置（#Quantities / BO），不是 example/ex-input-code-simple.ts 的 #WeightUnits / KG
    expect(TiInputCodeInfo.exampleProps).toHaveLength(1);
    expect(TiInputCodeInfo.exampleProps![0].comConf).toMatchObject({
      options: "#Quantities",
      value: "BO",
      optionKeepRaw: true,
    });
  });

  it("TiInputCode 继承的 box3 focus/blur/click 仍不发", async () => {
    const evs: string[] = [];
    const { root } = mountC(TiInputCode, {
      options: catDog,
      onFocus: () => evs.push("focus"),
      onBlur: () => evs.push("blur"),
      onClick: () => evs.push("click"),
    });
    await flush();
    const input = qs<HTMLInputElement>(root, "input");
    input.focus();
    input.dispatchEvent(new FocusEvent("focus"));
    click(qs(root, ".part-main"));
    input.dispatchEvent(new FocusEvent("blur"));
    await flush();
    expect(evs).toEqual([]);
  });

  it("TiCheck / TiToggle 真假值判定（仅 values[1]）、默认推断 values、受控/非受控 emit 次数", async () => {
    const { root: c0 } = mountC(TiCheck, { value: "N", values: ["N", "Y"] });
    await flush();
    expect(qs(c0, ".ti-check").classList.contains("is-off")).toBe(true);
    expect(qs(c0, ".ti-check").classList.contains("is-on")).toBe(false);

    const { root: c1 } = mountC(TiCheck, {
      value: "other",
      values: ["N", "Y"],
      isTrue: (v: any) => v === "other",
    });
    await flush();
    expect(qs(c1, ".ti-check").classList.contains("is-on")).toBe(true);

    // 默认 text 为 i18n:yes（setup 安装 en-us -> "Yes"），value 默认 false
    const { root: cd } = mountC(TiCheck, {});
    await flush();
    expect(qs(cd, ".ti-check").textContent?.trim()).toBe("Yes");
    expect(qs(cd, ".ti-check").classList.contains("is-off")).toBe(true);

    // 非受控固定 value:false 连续点两次各发一次 true（未因内部状态翻转）
    const ch: any[] = [];
    const f = mountC(TiCheck, { value: false, onChange: (v: any) => ch.push(v) });
    await flush();
    click(qs(f.root, ".ti-check"));
    click(qs(f.root, ".ti-check"));
    await flush();
    expect(ch).toEqual([true, true]);

    // 数字 value 推断 [0,1]
    const chNum: any[] = [];
    const cn = mountC(TiToggle, { value: 0, onChange: (v: any) => chNum.push(v) });
    await flush();
    click(qs(cn.root, "aside"));
    await flush();
    expect(chNum).toEqual([1]);
  });

  it("TiSwitcher option getters 未透传、单选点已选不取消、多选清空 []、minChecked 单/多行为、multi 示例标量初值", async () => {
    const g = mountC(TiSwitcher, {
      value: "C1",
      options: [{ code: "C1", label: "L1" }, { code: "C2", label: "L2" }],
      getOptionValue: "code",
      getOptionText: "label",
    });
    await flush(10);
    expect(g.root.querySelectorAll(".sw-item")).toHaveLength(2);
    expect(g.root.querySelectorAll(".it-text")).toHaveLength(0); // 4 个 getOption* 未传给 useOptions

    // 受控单选：点击已选按钮不发 change（toggleId 被 canCheckItem 的 multi 条件拦截），点击另一项发新值
    const singleChanges: any[] = [];
    const s = reactive({ value: "a" as any });
    const rS = document.createElement("div");
    document.body.appendChild(rS);
    const appS = createApp({
      render: () => h(TiSwitcher as any, {
        value: s.value,
        options: [{ value: "a", text: "A" }, { value: "b", text: "B" }],
        onChange: (v: any) => { singleChanges.push(v); s.value = v; },
      }),
    });
    appS.mount(rS);
    cleanups.push(() => { appS.unmount(); rS.remove(); });
    await flush(10);
    click(rS.querySelectorAll(".sw-item")[0]);
    await flush(6);
    click(rS.querySelectorAll(".sw-item")[1]);
    await flush(6);
    expect(singleChanges).toEqual(["b"]);

    // 受控多选：依次点 b、a、b 发 ['a','b']、['b']、[]（清空为数组 [] 而非 null）
    const multiChanges: any[] = [];
    const sm = reactive({ value: ["a"] as any });
    const rM = document.createElement("div");
    document.body.appendChild(rM);
    const appM = createApp({
      render: () => h(TiSwitcher as any, {
        value: sm.value,
        multi: true,
        options: [{ value: "a", text: "A" }, { value: "b", text: "B" }],
        onChange: (v: any) => { multiChanges.push(v); sm.value = v; },
      }),
    });
    appM.mount(rM);
    cleanups.push(() => { appM.unmount(); rM.remove(); });
    await flush(10);
    click(rM.querySelectorAll(".sw-item")[1]);
    await flush(6);
    click(rM.querySelectorAll(".sw-item")[0]);
    await flush(6);
    click(rM.querySelectorAll(".sw-item")[1]);
    await flush(6);
    expect(multiChanges).toEqual([["a", "b"], ["b"], []]);

    // Switcher 多选 minChecked 由 useSelectable 执行：受控 ['a'] 下点已选 'a' 被夹回，不发 change
    const mMin: any[] = [];
    const mMinState = reactive({ value: ["a"] as any });
    const rMM = document.createElement("div");
    document.body.appendChild(rMM);
    const appMM = createApp({
      render: () => h(TiSwitcher as any, {
        value: mMinState.value,
        multi: true,
        minChecked: 1,
        options: [{ value: "a", text: "A" }, { value: "b", text: "B" }],
        onChange: (v: any) => { mMin.push(v); mMinState.value = v; },
      }),
    });
    appMM.mount(rMM);
    cleanups.push(() => { appMM.unmount(); rMM.remove(); });
    await flush(10);
    click(rMM.querySelectorAll(".sw-item")[0]);
    await flush(6);
    expect(mMin).toEqual([]);
    expect(mMinState.value).toEqual(["a"]);

    // 注册表 multi 示例 value:'cow' 标量 + multi:true 也能渲染出 1 个选中按钮
    const regMulti = mountC(TiSwitcher, { value: "cow", multi: true, options: [{ value: "cow", text: "Cow" }, { value: "dog", text: "Dog" }] });
    await flush(10);
    expect(regMulti.root.querySelectorAll(".sw-item.is-checked")).toHaveLength(1);
  });

  it("TiCheckList / TiRadioList getters、minChecked、fixedValues、head/tail Props 与 data fallthrough 事实", async () => {
    const optsCustom = [
      { code: "C1", label: "L1" },
      { code: "C2", label: "L2" },
    ];
    // CheckList getValue/getText 生效；getOption* 单独不映射列表显示与 ID
    const cGet = mountC(TiCheckList, { value: ["C2"], options: optsCustom, getValue: "code", getText: "label" });
    await flush(10);
    expect(Array.from(cGet.root.querySelectorAll(".as-text")).map((e) => e.textContent)).toEqual(["L1", "L2"]);
    expect(cGet.root.querySelectorAll(".list-item.is-checked")).toHaveLength(1);

    const cOptGet = mountC(TiCheckList, { value: ["C2"], options: optsCustom, getOptionValue: "code", getOptionText: "label" });
    await flush(10);
    expect(Array.from(cOptGet.root.querySelectorAll(".as-text")).map((e) => e.textContent)).toEqual(["", ""]);

    // RadioList getValue/getText 经 toStdItems 生效；点击 row0 发 C1
    const rGetCh: any[] = [];
    const rGet = mountC(TiRadioList, { value: "C2", options: optsCustom, getValue: "code", getText: "label", onChange: (v: any) => rGetCh.push(v) });
    await flush(10);
    click(rGet.root.querySelectorAll(".list-item .as-text")[0]);
    await flush(8);
    expect(rGetCh).toEqual(["C1"]);

    // CheckList minChecked 已透传给 TiList：minChecked:1 受控 [1] 取消最后一项被夹回，不发 change
    const cMinCh: any[] = [];
    const cMinState = reactive({ value: [1] as any });
    const rCM = document.createElement("div");
    document.body.appendChild(rCM);
    const appCM = createApp({
      render: () => h(TiCheckList as any, {
        value: cMinState.value,
        minChecked: 1,
        options: [{ value: 1, text: "Cat" }, { value: 2, text: "Dog" }],
        onChange: (v: any) => { cMinCh.push(v); cMinState.value = v; },
      }),
    });
    appCM.mount(rCM);
    cleanups.push(() => { appCM.unmount(); rCM.remove(); });
    await flush(10);
    click(qs(rCM.querySelectorAll(".list-item")[0], ".as-check"));
    await flush(8);
    expect(cMinCh).toEqual([]);

    // RadioList minChecked 未接线：minChecked:1 仍可通过勾选标记清空为 null
    const rMinCh: any[] = [];
    const rMin = mountC(TiRadioList, { value: 1, minChecked: 1, options: [{ value: 1, text: "Cat" }, { value: 2, text: "Dog" }], onChange: (v: any) => rMinCh.push(v) });
    await flush(10);
    click(qs(rMin.root.querySelectorAll(".list-item")[0], ".as-check"));
    await flush(8);
    expect(rMinCh).toEqual([null]);

    // CheckList fixedValues 合并进每次 change 并去重，但不改写初始勾选显示
    const fCh: any[] = [];
    const f = mountC(TiCheckList, { value: [1], fixedValues: [3], options: listOptions, onChange: (v: any) => fCh.push(v) });
    await flush(10);
    expect(f.root.querySelectorAll(".list-item.is-checked")).toHaveLength(1);
    click(f.root.querySelectorAll(".list-item .as-text")[1]);
    await flush(8);
    expect(fCh).toEqual([[2, 3]]);

    // head/tail 是 TextFragment Props（生效），模板 #head/#tail 插槽不转发；默认行 HTML 模板；size 生效
    const ml = mountC(TiCheckList, {
      value: [1],
      size: "b",
      options: listOptions,
      head: { text: "HEAD_TXT" },
      tail: { text: "TAIL_TXT" },
    }, { head: () => h("i", { class: "custom-slot-head" }, "SLOT") });
    await flush(10);
    expect(qs(ml.root, ".as-head").textContent).toBe("HEAD_TXT");
    expect(qs(ml.root, ".as-tail").textContent).toBe("TAIL_TXT");
    expect(ml.root.querySelectorAll(".custom-slot-head")).toHaveLength(0);
    expect(qs(ml.root, ".as-text").innerHTML).toBe("<em>Cat</em><abbr></abbr>");
    expect(qs(ml.root, ".ti-list").getAttribute("style")).toContain("font-size: var(--ti-fontsz-b)");

    // 注册表源示例的 data 通过 $attrs fallthrough 到内层 TiList 可渲染与选择，但 TS 类型 CheckListProps 不含 data
    // @ts-expect-error CheckListProps 未声明 data 字段
    const badData: CheckListProps = { data: [] };
    void badData;
    const dOnlyCh: any[] = [];
    const dOnly = mountC(TiCheckList, { value: [1], data: [{ value: 1, text: "D1" }, { value: 2, text: "D2" }], onChange: (v: any) => dOnlyCh.push(v) });
    await flush(10);
    expect(dOnly.root.querySelectorAll(".list-item")).toHaveLength(2);
    click(dOnly.root.querySelectorAll(".list-item .as-text")[1]);
    await flush(8);
    expect(dOnlyCh).toEqual([[2]]);

  });

  it("外部消费兼容样本：bunya TiDroplist 真实 DroplistProps 原样挂载与选择", async () => {
    const bunyaProps = {
      value: "1j46qulejghahr2e6jhgtd17ie",
      placeholder: "Choose Address",
      options: [
        {
          id: "1j46qulejghahr2e6jhgtd17ie",
          addr_name: "123 TECH AVENUE SSSSA SYDNEY NSW AU",
          company_name: "TECHSOURCE SOLUTIONS INC.",
          addr1: "123 TECH AVENUE",
          addr2: "SSSSA",
          country: "AU",
          city: "SYDNEY",
          postcode: "4568",
          as_primary: 1,
        },
        {
          id: "2j46qulejghahr2e6jhgtd17ie",
          addr_name: "SECONDARY OFFICE",
          company_name: "TECHSOURCE SOLUTIONS INC.",
          addr1: "456 INNOVATION STREET",
          addr2: "",
          country: "AU",
          city: "Melbourne",
          postcode: "3000",
          as_primary: 0,
        },
      ],
      prefixIconFor: "clear",
      optionKeepRaw: true,
      useTextWhenFocus: true,
      getDisplayText: "addr_name",
      tipFormat: "T",
      getValue: "id",
      getText: "addr_name",
      getTip: "addr1",
      getIcon: (it: any) => (it?.as_primary ? "fas-house-user" : "zmdi-minus"),
      tipListMinWidth: "480px",
      showDebugInfo: true,
    } as DroplistProps;
    const ch: any[] = [];
    const m = mountC(TiDroplist, { ...bunyaProps, onChange: (v: any) => ch.push(v) });
    await flush(12);
    expect(qs<HTMLInputElement>(m.root, "input").value).toContain("123 TECH AVENUE");
    click(qs(m.root, ".part-main"));
    await flush(12);
    click(m.root.querySelectorAll(".part-options .list-item .as-text")[1]);
    await flush(10);
    expect(ch).toEqual(["2j46qulejghahr2e6jhgtd17ie"]);
    expect(qs<HTMLInputElement>(m.root, "input").value).toBe("SECONDARY OFFICE");
  });
});
