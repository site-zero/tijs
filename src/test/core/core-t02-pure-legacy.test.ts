import _ from "lodash";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { __getAllFuseData, useFuse } from "../../core/fuse";
import * as numMath from "../../core/num/num-math";
import * as numUtil from "../../core/num/num-util";
import { parse as parseDate, format as formatDate } from "../../core/time/datetime";
import * as Match from "../../core/match/ti-match";
import * as Tmpl from "../../core/tmpl/ti-tmpl";
import { base64ToU8Bytes, toJsValue } from "../../core/text/ti-str";
import { explainObj } from "../../core/util/util-explain";
import { genItemGetter, genItemPathGetter } from "../../core/util/util-getter";
import { parseCssRule } from "../../core/web/web-css-utils";
import { getRandomS36, getRandomStr } from "../../core/_top/ti-random";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("T02-F01 fuse legacy snapshots (source module)", () => {
  beforeEach(() => {
    __getAllFuseData().clear();
  });

  test("two useFuse() closures share module-level _FUSES map and default key", () => {
    const f1 = useFuse();
    const f2 = useFuse();
    const api = f1.getOrCreate("k");
    expect(f2.getOrCreate("k")).toBe(api);
    expect(f1.get("k")).toBe(api);
    expect(f2.get("missing")).toBeUndefined();
    expect(f1.getOrCreate()).toBe(f2.getOrCreate("_dft_fuse_key"));
    expect(f1.remove("_dft_fuse_key")).toBe(true);
  });

  test("fire short-circuits on first truthy detonator and returns false otherwise", async () => {
    const f = useFuse();
    const api = f.getOrCreate("short-circuit");
    const calls: string[] = [];
    api.add("a", async () => {
      calls.push("a");
      return false;
    });
    api.add("b", async () => {
      calls.push("b");
      return true;
    });
    api.add("c", async () => {
      calls.push("c");
      return true;
    });
    await expect(f.fire("short-circuit")).resolves.toBe(true);
    expect(calls).toEqual(["a", "b"]);

    api.clear();
    api.add("u", async () => undefined);
    api.add("f", async () => false);
    await expect(f.fire("short-circuit")).resolves.toBe(false);
    await expect(f.fire()).resolves.toBe(false);
  });

  test("fuse api add overwrite / remove / clear / keys and factory remove", async () => {
    const f = useFuse();
    const api = f.getOrCreate("ops");
    api.add("one", async () => false);
    api.add("two", async () => true);
    expect(api.keys()).toEqual(["one", "two"]);

    api.add("one", async () => true);
    expect(api.keys()).toEqual(["one", "two"]);
    await expect(api.fire()).resolves.toBe(true);

    expect(api.remove("one")).toBeUndefined();
    expect(api.keys()).toEqual(["two"]);
    api.add("three", async () => true);
    api.clear(["three"]);
    expect(api.keys()).toEqual(["two"]);
    api.clear();
    expect(api.keys()).toEqual([]);
    expect(await api.fire()).toBe(false);

    expect(f.remove("ops")).toBe(true);
    expect(f.remove("ops")).toBe(false);
    expect(f.get("ops")).toBeUndefined();
    expect(__getAllFuseData().clear()).toBeUndefined();
  });
});

describe("T02-F02 base64ToU8Bytes legacy UTF-16 code unit encoding", () => {
  test("converts UTF-16 code units, not Base64 and not full UTF-8 for surrogates", () => {
    expect(base64ToU8Bytes("A")).toBeInstanceOf(Uint8Array);
    expect(Array.from(base64ToU8Bytes("A"))).toEqual([65]);
    expect(Array.from(base64ToU8Bytes("QQ=="))).toEqual([81, 81, 61, 61]);
    expect(Array.from(base64ToU8Bytes("中"))).toEqual([228, 184, 173]);
    expect(Array.from(base64ToU8Bytes("é"))).toEqual([195, 169]);
    const emojiBytes = Array.from(base64ToU8Bytes("😀"));
    expect(emojiBytes).toEqual([237, 160, 189, 237, 184, 128]);
    expect(emojiBytes.length).toBe(6);
    expect(emojiBytes).not.toEqual(
      Array.from(new TextEncoder().encode("😀"))
    );
    expect(new TextEncoder().encode("😀").length).toBe(4);
    expect(Array.from(base64ToU8Bytes(""))).toEqual([]);
  });
});

describe("T02-F03/F04 Num all 14 exported functions legacy snapshots", () => {
  test("precise legacy Math.round on float scaling", () => {
    expect(1.005 * 100).toBe(100.49999999999999);
    expect(numUtil.precise(1.005, 2)).toBe(1);
    expect(numUtil.precise(0.1 + 0.2, 2)).toBe(0.3);
    expect(numUtil.precise(1.234, 2)).toBe(1.23);
    expect(numUtil.precise(123.456, -1)).toBe(123.456);
    expect(numUtil.precise(1.5, 0)).toBe(2);
  });

  test("round legacy snapshots", () => {
    expect(numUtil.round(1.005, 100)).toBe(1);
    expect(numUtil.round(1.234)).toBe(1.23);
    expect(numUtil.round(1.5, 1)).toBe(2);
    expect(numUtil.round(1.234, 0)).toBe(1.234);
  });

  test("floor/ceil/padTo/ceilUnit/floorUnit including unit<=1 pass-through", () => {
    expect(numUtil.floor(1.239)).toBe(1.23);
    expect(numUtil.ceil(1.201)).toBe(1.21);
    expect(numUtil.padTo(12, 5)).toBe(10);
    expect(numUtil.ceilUnit(11, 5)).toBe(15);
    expect(numUtil.floorUnit(11, 5)).toBe(10);
    expect(numUtil.padTo(3.6, 1)).toBe(3.6);
    expect(numUtil.ceilUnit(3.6, 0.5)).toBe(3.6);
    expect(numUtil.floorUnit(3.6, 0)).toBe(3.6);
  });

  test("gcd/gcds/lcm/lcms rest parameter runtime snapshots", () => {
    expect(numMath.gcd(1.5, 2.5)).toBe(1);
    expect(numMath.gcd(12, 18)).toBe(6);
    expect(numMath.gcds(12, 18, 24)).toBe(6);
    expect(numMath.gcds()).toBeNaN();
    expect(numMath.gcds(7)).toBe(7);
    expect(numMath.lcm(4, 6)).toBe(12);
    expect(numMath.lcms(2, 3, 4)).toBe(12);
    expect(numMath.lcms()).toBeNaN();
    expect(numMath.lcms(5)).toBe(5);
  });

  test("scopeToLimit valid, invalid fallback and falsy dft throw", () => {
    const dft = { limit: 0, skip: 0 };
    expect(numUtil.scopeToLimit("1-50", { limit: 0, skip: 0 })).toEqual({
      limit: 50,
      skip: 0,
    });
    expect(numUtil.scopeToLimit("51-80", { limit: 0, skip: 0 })).toEqual({
      limit: 30,
      skip: 50,
    });
    expect(numUtil.scopeToLimit("0-10", dft)).toBe(dft);
    const falsyDft = undefined as unknown as Parameters<
      typeof numUtil.scopeToLimit
    >[1];
    expect(() => numUtil.scopeToLimit("0-10", falsyDft)).toThrow(
      /e-data-InvalidScope/
    );
  });

  test("fillSteps mutates source with default len = source.length", () => {
    const src = [0, 0, 0];
    const out = numUtil.fillSteps(src, 1, { step: 2 });
    expect(out).toBe(src);
    expect(src).toEqual([1, 3, 5]);
    expect(numUtil.fillSteps([])).toEqual([]);
  });

  test("scrollIndex existing 9 regression values plus len 0", () => {
    expect(numUtil.scrollIndex(3, 5)).toBe(3);
    expect(numUtil.scrollIndex(0, 5)).toBe(0);
    expect(numUtil.scrollIndex(4, 5)).toBe(4);
    expect(numUtil.scrollIndex(5, 5)).toBe(0);
    expect(numUtil.scrollIndex(6, 5)).toBe(1);
    expect(numUtil.scrollIndex(-1, 5)).toBe(4);
    // legacy -5 % 5 产生 -0（既有 num.test.ts 用 == 断言为 0，Object.is 下精确为 -0）
    expect(numUtil.scrollIndex(-5, 5)).toBe(-0);
    expect(numUtil.scrollIndex(-6, 5)).toBe(4);
    expect(numUtil.scrollIndex(-5, 5)).toBe(-0);
    expect(numUtil.scrollIndex(3, 0)).toBe(-1);
  });
});

describe("T02-F06 DateTime parse vs format legacy timezone snapshots", () => {
  test("parse drops :mm offset minutes while format native branch preserves it", () => {
    expect(parseDate("2023-06-01 08:00:00+05:30")?.toISOString()).toBe(
      "2023-06-01T03:00:00.000Z"
    );
    expect(parseDate("2023-06-01 08:00:00+5")?.toISOString()).toBe(
      "2023-06-01T03:00:00.000Z"
    );
    const compactHalf = parseDate("20230601+05:30")?.getTime();
    const compactHour = parseDate("20230601+5")?.getTime();
    expect(compactHalf).toBeDefined();
    expect(compactHalf).not.toBeNaN();
    expect(compactHalf).toBe(compactHour);
    expect(
      formatDate("2023-06-01T08:00:00+05:30", {
        fmt: "yyyy-MM-dd HH:mm:ss",
        timezone: "Z",
      })
    ).toBe("2023-06-01 02:30:00");
  });

  test("parse default timezone is Z and options.timezone override defaults", () => {
    expect(parseDate("2023-06-01 08:00:00")?.toISOString()).toBe(
      "2023-06-01T08:00:00.000Z"
    );
    expect(parseDate("2023-06-01 08:00:00", { timezone: "Z" })?.toISOString()).toBe(
      "2023-06-01T08:00:00.000Z"
    );
    expect(
      parseDate("2023-06-01 08:00:00+05:30", { timezone: "Z" })?.toISOString()
    ).toBe("2023-06-01T08:00:00.000Z");
    expect(
      parseDate("2023-06-01 08:00:00+05:30", {
        timezone: "Z",
        overrideTimezone: false,
      })?.toISOString()
    ).toBe("2023-06-01T03:00:00.000Z");
  });
});

describe("T02-F07 Match raw empty vs whitespace dispatch legacy", () => {
  test("raw empty string uses empty matcher, trimmed whitespace uses == branch", () => {
    expect(Match.test("", {})).toBe(true);
    expect(Match.test("   ", {})).toBe(false);
    expect(Match.test("   ", "")).toBe(true);
    expect(Match.test("   ", 0)).toBe(true);
    expect(Match.test("", "   ")).toBe(false);
  });
});

describe("T02-F08 Tmpl #end pairing legacy snapshots", () => {
  test("extra #end and orphan #else throw specific error keys", () => {
    expect(() => Tmpl.exec("A${#end}B")).toThrow(
      /e\.tmpl\.EndWithoutBeginLoopOfIf/
    );
    expect(() => Tmpl.exec("A${#else}B")).toThrow(/e\.tmpl\.ElseWithoutIf/);
  });

  test("unclosed #if / #loop do not throw and produce distorted output", () => {
    expect(Tmpl.exec("A${#if a:'[0,99]'}B", { a: 150 })).toBe("AB");
    expect(Tmpl.exec("A${#if a:'[0,99]'}B${#end}C", { a: 150 })).toBe("AC");
    expect(Tmpl.exec("A${#loop item : list}${item}", { list: ["x", "y"] })).toBe(
      "A${item}"
    );
  });
});

describe("T02-F09 explainObj and Str.toJsValue legacy snapshots", () => {
  test("=path returns raw value by default and converts only with jsValue object", () => {
    const raw = explainObj({ n: "123" }, "=n");
    expect(raw).toBe("123");
    expect(typeof raw).toBe("string");
    expect(explainObj({ n: "123" }, "=n", { jsValue: {} })).toBe(123);
    const fv = explainObj({ n: "123", flag: "true" }, "=flag", {
      jsValue: { autoNum: false },
    });
    expect(fv).toBe(toJsValue("true", { autoNum: false }));
    expect(fv).toBe(true);
  });

  test("toJsValue autoNum/autoBool switches and autoJson default fallback", () => {
    // autoJson 默认 true，单关 autoNum/autoBool 时数字或 true 字符串仍走 JSON5 兜底转换
    expect(toJsValue("123", { autoNum: false })).toBe(123);
    expect(toJsValue("true", { autoBool: false })).toBe(true);
    expect(toJsValue("123", { autoNum: false, autoJson: false })).toBe("123");
    expect(toJsValue("true", { autoBool: false, autoJson: false })).toBe("true");
    const allOff = {
      autoNum: false,
      autoBool: false,
      autoJson: false,
      autoDate: false,
    };
    expect(toJsValue("123", allOff)).toBe("123");
    expect(toJsValue("true", allOff)).toBe("true");
  });

  test("=123 looks up path '123' and fallback is not toJsValue converted", () => {
    expect(explainObj({ "123": "value" }, "=123")).toBe("value");
    expect(explainObj({}, "=123")).toBeUndefined();
    expect(explainObj({}, "=missing?7")).toBe("7");
    expect(typeof explainObj({}, "=missing?7")).toBe("string");
  });

  test("explainObj mutates options in place via _.defaults adding globalThis", () => {
    type Opts = NonNullable<Parameters<typeof explainObj>[2]>;
    const opts: Opts = {};
    expect(explainObj({ n: "1" }, "=n", opts)).toBe("1");
    expect(opts.funcSet).toBe(globalThis);
    expect(opts.evalFunc).toBe(true);
  });
});

describe("T02-F10 genItemGetter vs genItemPathGetter legacy fallback", () => {
  test("genItemGetter has no item-* fallback and empty input returns 'undefined'", () => {
    expect(genItemGetter("name")({}, 3)).toBeUndefined();
    expect(genItemGetter()({ a: 1 }, 3)).toBe("undefined");
    expect(typeof genItemGetter()({ a: 1 }, 3)).toBe("string");
    const fn = (it: Record<string, unknown>) => it.name;
    expect(genItemGetter(fn)).toBe(fn);
    expect(genItemGetter("a|b")({ b: "B" }, 5)).toBe("B");
  });

  test("genItemPathGetter falls back to item-${fallbackIndex}, not list index", () => {
    expect(genItemPathGetter("name")({}, 99)).toBe("item-0");
    expect(genItemPathGetter("nick|name")({}, 5)).toBe("item-0");
    expect(
      genItemPathGetter("name", {
        test: (v) => !/^item-/.test(String(v)),
        getDefault: () => "D",
      })({}, 3)
    ).toBe("D");
  });
});

describe("T02-F14 parseCssRule flt truthiness and trailing semicolon legacy", () => {
  test("last declaration without trailing semicolon bypasses flt and rename", () => {
    const noWidth = (k: string) => k !== "width";
    expect(parseCssRule("color:red; width:1px", noWidth)).toEqual({
      color: "red",
      width: "1px",
    });
    expect(parseCssRule("color:red; width:1px;", noWidth)).toEqual({
      color: "red",
    });
    expect(parseCssRule("color:red; background-color:blue", (k) => "x_" + k)).toEqual({
      x_color: "red",
      backgroundColor: "blue",
    });
  });

  test("falsy flt=false disables filtering entirely while () => false only skips semicolon items", () => {
    expect(parseCssRule("color:red; width:1px", false)).toEqual({
      color: "red",
      width: "1px",
    });
    expect(parseCssRule("color:red; width:1px;", false)).toEqual({
      color: "red",
      width: "1px",
    });
    expect(parseCssRule("color:red; width:1px", () => false)).toEqual({
      width: "1px",
    });
    expect(parseCssRule("color:red; width:1px;", () => false)).toEqual({});
  });

  test("quoted semicolons are not treated as rule separators", () => {
    expect(parseCssRule("color:red; content:'a;b';")).toEqual({
      color: "red",
      content: "'a;b'",
    });
  });
});

describe("T02-F17 getRandomStr / getRandomS36 exact legacy slot arrays", () => {
  test("62-slot array exact order, missing Y, duplicated T", () => {
    let call = 0;
    const spy = vi.spyOn(_, "random").mockImplementation(() => call++ % 62);
    let out = "";
    for (let i = 0; i < 62; i++) out += getRandomStr(1);
    expect(spy).toHaveBeenCalledTimes(62);
    expect(out).toBe(
      "0123456789ABCDEFGHIJKLMNOPQRSTUVWXTZabcdefghijklmnopqrstuvwxyz"
    );
    expect(out.length).toBe(62);
    expect(new Set(out.split("")).size).toBe(61);
    expect(out.includes("Y")).toBe(false);
    expect(out.split("T").length - 1).toBe(2);
  });

  test("36-slot array exact order, missing y, duplicated t", () => {
    let call = 0;
    vi.spyOn(_, "random").mockImplementation(() => call++ % 36);
    let out = "";
    for (let i = 0; i < 36; i++) out += getRandomS36(1);
    expect(out).toBe("0123456789abcdefghijklmnopqrstuvwxtz");
    expect(out.length).toBe(36);
    expect(new Set(out.split("")).size).toBe(35);
    expect(out.includes("y")).toBe(false);
    expect(out.split("t").length - 1).toBe(2);
  });

  test("default length is 4 for both random helpers", () => {
    vi.spyOn(_, "random").mockReturnValue(0);
    expect(getRandomStr()).toHaveLength(4);
    expect(getRandomS36()).toHaveLength(4);
  });
});
