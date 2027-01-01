import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isIconInput, isIconObj } from "../../_type";
import { Icons } from "../../core";

describe("Icons core: font class & string parsing (toIconObj)", () => {
  beforeEach(() => {
    Icons.resetIcons();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    Icons.resetIcons();
  });

  it("toFontClass resolves fa/zmdi prefixes and preserves full class strings", () => {
    expect(Icons.toFontClass("zmdi-close")).toBe("zmdi zmdi-close");
    expect(Icons.toFontClass("fas-user")).toBe("fas fa-user");
    expect(Icons.toFontClass("far-file")).toBe("far fa-file");
    expect(Icons.toFontClass("fab-css3")).toBe("fab fa-css3");
    expect(Icons.toFontClass("fa-user")).toBe("fa fa-user");
    expect(Icons.toFontClass("fa-solid fa-flag")).toBe("fa-solid fa-flag");
    expect(Icons.toFontClass("zmdi zmdi-close")).toBe("zmdi zmdi-close");
    expect(Icons.toFontClass("zmdi-refresh zmdi-hc-spin")).toBe(
      "zmdi zmdi-refresh zmdi-hc-spin"
    );
    expect(Icons.toFontClass("custom-icon")).toBe("custom-icon");
  });

  it("parses logical icons, file shortcuts and five usage forms", () => {
    expect(Icons.toIconObj("@user")).toMatchObject({
      type: "font",
      value: "zmdi-account",
    });

    // 文件图标快捷字符串
    expect(Icons.toIconObj("file:pdf")).toMatchObject({
      type: "font",
      value: "far-file-pdf",
    });
    expect(Icons.toIconObj("file:.PDF")).toMatchObject({
      value: "far-file-pdf",
    });
    expect(Icons.toIconObj("mime:text/plain")).toMatchObject({
      value: "far-file-alt",
    });
    expect(Icons.toIconObj("mime:text/plain; charset=utf-8")).toMatchObject({
      value: "far-file-alt",
    });
    expect(Icons.toIconObj("mime:application/pdf")).toMatchObject({
      value: "far-file-pdf",
    });

    // Emoji（含旧正则会漏掉的 ✅ / 🧰 / ❤️）
    for (const em of ["😀", "✅", "🧰", "❤️"]) {
      expect(Icons.toIconObj(em)).toEqual({ type: "emoji", value: em });
    }

    // 内联 SVG 字符串
    const svgStr =
      '<svg viewBox="0 0 24 24"><path d="M2 2h20v20H2z"/></svg>';
    expect(Icons.toIconObj("  " + svgStr)).toEqual({
      type: "svg",
      value: svgStr,
      link: false,
    });

    // 图片字符串（.svg URL 仍是 image）
    expect(Icons.toIconObj("/dna.svg")).toEqual({
      type: "image",
      value: "/dna.svg",
      link: true,
    });
    expect(Icons.toIconObj("pic.png?x=1")).toMatchObject({
      type: "image",
      link: true,
    });
    expect(Icons.toIconObj("data:image/png;base64,AAAA")).toMatchObject({
      type: "image",
      link: true,
    });
    expect(Icons.toIconObj("/api/avatar/123")).toMatchObject({
      type: "image",
      link: true,
    });

    // 裸词不再误判为图片，而是字体表达式
    expect(Icons.toIconObj("home")).toEqual({
      type: "font",
      value: "home",
    });
  });

  it("falls back dft -> @default and never treats unregistered @key as URL", () => {
    const warnSpy = vi
      .spyOn(console, "warn")
      .mockImplementation(() => {});
    const r1 = Icons.toIconObj("@no-such-icon-key-abc");
    expect(r1).toMatchObject({ type: "font", value: "zmdi-cake" });
    expect(JSON.stringify(r1)).not.toContain("src");

    // 显式 dft 优先于 @default
    expect(Icons.toIconObj("@no-such-icon-key-abc", "zmdi-home")).toMatchObject({
      value: "zmdi-home",
    });
    // 同一缺键只告警一次（去重）
    Icons.toIconObj("@no-such-icon-key-abc");
    expect(warnSpy).toHaveBeenCalledTimes(1);

    // 空值也回退 dft
    expect(Icons.toIconObj("", "zmdi-home")).toMatchObject({
      value: "zmdi-home",
    });
    expect(Icons.toIconObj(undefined, undefined)).toMatchObject({
      type: "font",
      value: "zmdi-cake",
    });

    // 覆盖 @default 改变全局默认
    Icons.registerIcon("default", "zmdi-help");
    expect(Icons.toIconObj("")).toMatchObject({ value: "zmdi-help" });
  });

  it("normalizes IconObj value/link rules and legacy input fields", () => {
    const imgDefault = Icons.toIconObj({
      type: "image",
      value: "https://example.com/a.png",
    });
    expect(imgDefault).toMatchObject({
      type: "image",
      value: "https://example.com/a.png",
      link: true,
    });
    expect(
      Icons.toIconSrc(imgDefault as Extract<typeof imgDefault, { type: "image" }>)
    ).toBe("https://example.com/a.png");

    const b64 = Icons.toIconObj({
      type: "image",
      value: "iVBORw0KGgo=",
      link: false,
    });
    expect(Icons.toIconSrc(b64 as any)).toBe(
      "data:image/png;base64,iVBORw0KGgo="
    );
    const b64DataUri = Icons.toIconObj({
      type: "image",
      value: "data:image/webp;base64,UklGRg==",
      link: false,
    });
    expect(Icons.toIconSrc(b64DataUri as any)).toBe(
      "data:image/webp;base64,UklGRg=="
    );

    // svg link 默认 false（内联），true 时走链接
    const svgInline = Icons.toIconObj({ type: "svg", value: "<svg></svg>" });
    expect(svgInline).toMatchObject({ type: "svg", link: false });
    const svgLink = Icons.toIconObj({
      type: "svg",
      value: "/a.svg",
      link: true,
    });
    expect(svgLink).toMatchObject({ type: "svg", link: true });
    expect(Icons.toIconSrc(svgLink as any)).toBe("/a.svg");

    // 历史字段 src / className 只在入口兼容转换，输出干净
    const legacyImg = Icons.toIconObj({
      type: "image",
      src: "/old.png",
    } as any);
    expect(legacyImg).toMatchObject({
      type: "image",
      value: "/old.png",
      link: true,
    });
    expect("src" in legacyImg).toBe(false);

    const legacyFont = Icons.toIconObj({
      type: "font",
      className: "zmdi zmdi-cake",
    } as any);
    expect(legacyFont).toMatchObject({
      type: "font",
      value: "zmdi zmdi-cake",
    });
    expect("className" in legacyFont).toBe(false);
  });

  it("merges outer attrs on FileIconObj onto resolved concrete icon", () => {
    const res = Icons.toIconObj({
      type: "file",
      value: "pdf",
      logicType: "warn",
      tip: "PDF Doc",
      style: { opacity: 0.8 },
    } as any);
    expect(res).toMatchObject({
      type: "font",
      value: "far-file-pdf",
      logicType: "warn",
      tip: "PDF Doc",
      style: { opacity: 0.8 },
    });

    // 字符串 MIME 与 MIME 字符串 value
    expect(Icons.toIconObj({ type: "file", value: "application/pdf" } as any)).toMatchObject({
      value: "far-file-pdf",
    });
  });

  it("supports legacy Iconable objects through toIconObj", () => {
    expect(Icons.toIconObj({ type: "pdf", mime: "text/plain" } as any)).toMatchObject({
      value: "far-file-pdf",
    });
    expect(Icons.toIconObj({ tp: "pdf" })).toMatchObject({
      value: "far-file-pdf",
    });
    expect(
      Icons.toIconObj({ icon: "zmdi-star", tp: "pdf" } as any)
    ).toMatchObject({ value: "zmdi-star" });
    expect(Icons.toIconObj({ name: "add" } as any)).toMatchObject({
      value: "zmdi-plus",
    });
    expect(
      Icons.toIconObj({ tp: "unknown-ext-999", race: "DIR" } as any)
    ).toMatchObject({ value: "fas-folder" });
  });
});

describe("Icons registries: logical / fileType / MIME", () => {
  beforeEach(() => Icons.resetIcons());
  afterEach(() => Icons.resetIcons());

  it("logical CRUD, override builtin and resetIcons", () => {
    Icons.registerIcon("close", {
      type: "svg",
      value: "<svg><path d='M1 1'/></svg>",
    });
    expect(Icons.hasLogicalIcon("@close")).toBe(true);
    expect(Icons.getLogicalIcon("close")).toMatchObject({
      type: "svg",
      link: false,
    });
    expect(Icons.toIconObj("@close")).toMatchObject({ type: "svg" });

    expect(Icons.unregisterIcon("@close")).toBe(true);
    expect(Icons.hasLogicalIcon("close")).toBe(false);
    // 注销后未注册 -> 回退默认
    expect(Icons.toIconObj("@close")).toMatchObject({ value: "zmdi-cake" });

    Icons.resetIcons();
    expect(Icons.getLogicalIcon("close")).toMatchObject({
      type: "font",
      value: "zmdi-close",
    });
  });

  it("alias resolution is dynamic and cycles throw", () => {
    Icons.registerIcons({ person: "zmdi-account", user2: "@person" });
    expect(Icons.getLogicalIcon("@user2")).toMatchObject({
      value: "zmdi-account",
    });
    Icons.registerIcon("person", "zmdi-star");
    expect(Icons.getLogicalIcon("user2")).toMatchObject({
      value: "zmdi-star",
    });

    Icons.registerIcons({ cycA: "@cycB", cycB: "@cycA" });
    expect(() => Icons.toIconObj("@cycA")).toThrow(/Circular/);
  });

  it("getLogicalIcon returns isolated copies", () => {
    Icons.registerIcon("styled", {
      type: "font",
      value: "zmdi-star",
      style: { color: "blue" },
    });
    const a = Icons.getLogicalIcon("styled")!;
    a.value = "zmdi-delete";
    a.style!.color = "red";
    const b = Icons.getLogicalIcon("styled")!;
    expect(b.value).toBe("zmdi-star");
    expect(b.style!.color).toBe("blue");
  });

  it("fileType registry normalization, logical linkage and local override", () => {
    Icons.registerFileTypeIcon(".XYZ", "@file-pdf");
    expect(Icons.getFileTypeIcon("xyz")).toMatchObject({
      value: "far-file-pdf",
    });
    expect(Icons.toIconObj("file:.xyz")).toMatchObject({
      value: "far-file-pdf",
    });

    // 文件类型默认指向逻辑键时，覆盖逻辑键会联动
    Icons.registerIcon("file-pdf", "zmdi-star");
    expect(Icons.getFileTypeIcon("xyz")).toMatchObject({
      value: "zmdi-star",
    });
    expect(Icons.getFileTypeIcon("pdf")).toMatchObject({
      value: "zmdi-star",
    });

    // 单独覆盖文件类型映射只影响该后缀（先 reset 再单独改 pdf）
    Icons.resetIcons();
    Icons.registerFileTypeIcon("pdf", "zmdi-delete");
    expect(Icons.getFileTypeIcon("pdf")).toMatchObject({
      value: "zmdi-delete",
    });
    expect(Icons.getFileTypeIcon("doc")).toMatchObject({
      value: "far-file-word",
    });

    // 文件优先级：tp > mime 精确 > mime 主类 > race > 默认文件；未知 tp 先回退调用方 dft
    Icons.resetIcons();
    expect(
      Icons.toIconObj({
        type: "file",
        value: { tp: "pdf", mime: "text/plain", race: "DIR" },
      } as any)
    ).toMatchObject({ value: "far-file-pdf" });
    expect(
      Icons.toIconObj({
        type: "file",
        value: { tp: "no-such-ext-777", mime: "application/pdf" },
      } as any)
    ).toMatchObject({ value: "far-file-pdf" });
    expect(
      Icons.toIconObj({ type: "file", value: "no-such-ext-888" } as any)
    ).toMatchObject({ value: "far-file" });
    expect(
      Icons.toIconObj({ type: "file", value: "no-such-ext-888" } as any, "zmdi-plus")
    ).toMatchObject({ value: "zmdi-plus" });

    Icons.unregisterFileTypeIcon("pdf");
    expect(Icons.getFileTypeIcon("pdf")).toBeUndefined();
  });

  it("MIME registry normalization and group fallback", () => {
    Icons.registerMimeIcon("application/x-custom; charset=utf-8", "zmdi-flask");
    expect(Icons.getMimeIcon("application/x-custom")).toMatchObject({
      value: "zmdi-flask",
    });
    expect(Icons.getMimeIcon("application/x-custom;foo=bar")).toMatchObject({
      value: "zmdi-flask",
    });

    Icons.registerMimeIcon("text", "zmdi-pen");
    expect(Icons.getMimeIcon("text/x-not-registered")).toMatchObject({
      value: "zmdi-pen",
    });
    Icons.unregisterMimeIcon("application/x-custom");
    expect(Icons.getMimeIcon("application/x-custom")).toMatchObject({
      value: "fas-window-maximize",
    });
  });

  it("logical keys for all LogicType defaults and component meta defaults exist", () => {
    for (const key of [
      "info", "success", "warn", "danger", "track", "disable",
      "text", "number", "primary", "secondary", "tip", "star", "fog",
      "com-button", "com-table", "com-icon",
    ]) {
      expect(Icons.hasLogicalIcon(key)).toBe(true);
    }
  });
});

describe("Icons iconHtml & guards & removed legacy surface", () => {
  beforeEach(() => Icons.resetIcons());
  afterEach(() => {
    vi.restoreAllMocks();
    Icons.resetIcons();
  });

  it("iconHtml renders font / emoji / image / svg correctly and escapes attrs", () => {
    const font = Icons.iconHtml("zmdi-close", {
      style: { fontSize: 20 },
    });
    expect(font).toContain("<i");
    expect(font).toContain('class="zmdi zmdi-close"');
    expect(font).toContain("font-size:20px");

    const tipHtml = Icons.iconHtml({
      type: "font",
      value: "zmdi-close",
      tip: '<b>"x"</b>',
    });
    expect(tipHtml).toContain("&lt;b&gt;");
    expect(tipHtml).not.toContain('data-tip="<b>"');

    const emoji = Icons.iconHtml("😀");
    expect(emoji).toContain("<span");
    expect(emoji).toContain("😀");

    const img = Icons.iconHtml("/a.png");
    expect(img.startsWith("<img ")).toBe(true);
    expect(img).toContain('src="/a.png"');
    expect(img).toContain("width:1em");

    const b64Img = Icons.iconHtml({
      type: "image",
      value: "QUJD",
      link: false,
    });
    expect(b64Img).toContain('src="data:image/png;base64,QUJD"');

    const svg = Icons.iconHtml(
      { type: "svg", value: "<svg><rect width='10'/></svg>", logicType: "danger" }
    );
    expect(svg).toContain("ti-icon-svg");
    expect(svg).toContain("<svg><rect width='10'/></svg>");
    expect(svg).toContain("var(--ti-color-danger)");

    const svgLink = Icons.iconHtml({
      type: "svg",
      value: "/icon.svg",
      link: true,
    });
    expect(svgLink.startsWith("<img ")).toBe(true);
    expect(svgLink).toContain('src="/icon.svg"');

    // 逻辑图标覆盖成内联 SVG 后，HTML 路径同步变成 SVG
    Icons.registerIcon("close", {
      type: "svg",
      value: "<svg id='custom-close'></svg>",
    });
    expect(Icons.iconHtml("@close")).toContain("<svg id='custom-close'></svg>");
  });

  it("isIconObj and isIconInput match new contracts", () => {
    expect(isIconObj({ type: "font", value: "zmdi-a" })).toBe(true);
    expect(isIconObj({ type: "emoji", value: "✅" })).toBe(true);
    expect(isIconObj({ type: "image", value: "/a.png", link: true })).toBe(true);
    expect(isIconObj({ type: "svg", value: "<svg/>" })).toBe(true);
    expect(isIconObj({ type: "file", value: "zip" })).toBe(false);
    expect(isIconObj({ type: "font" })).toBe(false);
    expect(isIconObj({ type: "image", src: "/a.png" })).toBe(false);
    expect(isIconObj(null)).toBe(false);
    expect(isIconObj("zmdi-a")).toBe(false);

    expect(isIconInput("@user")).toBe(true);
    expect(isIconInput({ type: "file", value: "zip" })).toBe(true);
    expect(isIconInput({ type: "font", value: "zmdi-a", link: true })).toBe(true);
    expect(isIconInput({ bogusKey: 1 })).toBe(false);
  });

  it("removes legacy overlapping APIs", () => {
    for (const key of [
      "getIcon",
      "parseIcon",
      "fontIconHtml",
      "fontIconHtmlWithStyle",
      "put",
      "getDefaultIcon",
      "getDefaultIconObj",
    ]) {
      expect((Icons as any)[key]).toBeUndefined();
    }
  });
});
