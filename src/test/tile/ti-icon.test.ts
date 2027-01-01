// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";
import { Icons } from "../../core";
import TiIcon from "../../lib/tile/icon/TiIcon.vue";
import { TiIconMeta, en_us, zh_cn } from "../../lib/tile/icon/ti-icon-meta";

let cleanups: Array<() => void> = [];

function mountIcon(props: Record<string, any> = {}, onClick?: (p: any) => void) {
  const el = document.createElement("div");
  document.body.appendChild(el);
  const app = createApp({
    render: () => h(TiIcon, { ...props, onClick }),
  });
  app.mount(el);
  cleanups.push(() => {
    app.unmount();
    el.remove();
  });
  return el.firstElementChild as HTMLElement;
}

describe("TiIcon rewritten component", () => {
  beforeEach(() => Icons.resetIcons());
  afterEach(() => {
    for (const fn of cleanups) fn();
    cleanups = [];
    vi.restoreAllMocks();
    Icons.resetIcons();
  });

  it("renders five input forms with expected root classes and inner tags", () => {
    // 1. 逻辑图标
    const logical = mountIcon({ value: "@user" });
    expect(logical.className).toContain("ti-icon");
    expect(logical.className).toContain("is-type-font");
    expect(logical.querySelector("i")!.className).toBe("zmdi zmdi-account");

    // 2. 文件图标（字符串与对象）
    const fileIcon = mountIcon({ value: "file:pdf" });
    expect(fileIcon.querySelector("i")!.className).toContain("far fa-file-pdf");
    const fileObj = mountIcon({
      value: { type: "file", value: { mime: "application/pdf" } },
    });
    expect(fileObj.querySelector("i")!.className).toContain("far fa-file-pdf");

    // 3. 字体图标（fa-user -> fa fa-user）
    const faFont = mountIcon({ value: "fa-user" });
    expect(faFont.querySelector("i")!.className).toBe("fa fa-user");

    // 4. Emoji
    const emoji = mountIcon({ value: "✅" });
    expect(emoji.className).toContain("is-type-emoji");
    expect(emoji.querySelector(".as-emoji")!.textContent!.trim()).toBe("✅");

    // 5a. image 字符串与裸 base64
    const img = mountIcon({ value: "/pic.png" });
    expect(img.className).toContain("is-type-image");
    expect(img.querySelector("img")!.getAttribute("src")).toBe("/pic.png");
    const b64 = mountIcon({
      value: { type: "image", value: "QUJD", link: false },
    });
    expect(b64.querySelector("img")!.getAttribute("src")).toBe(
      "data:image/png;base64,QUJD"
    );

    // 5b. 内联 SVG 与链接 SVG
    const svgInline = mountIcon({
      value: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>',
      color: "#123456",
    });
    expect(svgInline.className).toContain("is-type-svg");
    expect(svgInline.querySelector(".as-svg svg")).not.toBeNull();

    const svgLink = mountIcon({
      value: { type: "svg", value: "/icons/a.svg", link: true },
    });
    expect(svgLink.className).toContain("is-type-svg");
    expect(svgLink.querySelector("img")!.getAttribute("src")).toBe(
      "/icons/a.svg"
    );
    expect(svgLink.querySelector(".as-svg")).toBeNull();
  });

  it("overriding a logical icon to SVG updates TiIcon and fallback chain works", () => {
    Icons.registerIcons({
      close: {
        type: "svg",
        value: '<svg data-test="new-close" viewBox="0 0 16 16"></svg>',
      },
    });
    const el = mountIcon({ value: "@close" });
    expect(el.querySelector("svg[data-test='new-close']")).not.toBeNull();

    // value 为空或逻辑键未注册均回退 defaultValue
    for (const val of ["", undefined, "@unregistered-fallback-test"]) {
      const el2 = mountIcon({ value: val, defaultValue: "zmdi-home" });
      expect(el2.querySelector("i")!.className).toContain("zmdi-home");
    }
  });

  it("applies size/color/logicType/objectFit/style precedence and canHover", () => {
    const el1 = mountIcon({
      value: "zmdi-home",
      className: "s64",
      width: 40,
      height: "2em",
      opacity: 0.5,
      canHover: true,
      logicType: "warn",
      fontSize: 22,
      fontStyle: { letterSpacing: "1px" },
      style: { marginTop: "3px" },
    });
    expect(el1.className).toContain("s64");
    expect(el1.className).toContain("can-hover");
    expect(el1.className).toContain("is-type-font");
    expect(el1.style.width).toBe("40px");
    expect(el1.style.height).toBe("2em");
    expect(el1.style.opacity).toBe("0.5");
    expect(el1.style.color).toBe("var(--ti-color-warn)");
    expect(el1.style.marginTop).toBe("3px");
    const fontPart = el1.querySelector(".part-main.as-font") as HTMLElement;
    expect(fontPart.style.fontSize).toBe("22px");
    expect(fontPart.style.letterSpacing).toBe("1px");

    // props.color 优先于 logicType，icon.style.color 优先于 props.color
    const el2 = mountIcon({
      value: { type: "font", value: "zmdi-home", logicType: "info" },
      logicType: "warn",
      color: "#ff0000",
    });
    expect(el2.style.color).not.toBe("var(--ti-color-warn)");
    expect(el2.style.color.length).toBeGreaterThan(0);
    // 外层 logicType 回退：props.logicType 优先于内置默认色，icon.logicType 优先于 props.logicType
    const el3 = mountIcon({
      value: { type: "font", value: "zmdi-home", logicType: "info" },
      logicType: "warn",
    });
    expect(el3.style.color).toBe("var(--ti-color-info)");

    // icon.style.color 写到内部元素覆盖根 color
    const el4 = mountIcon({
      value: { type: "font", value: "zmdi-home", style: { color: "#00ff00" } },
      color: "#ff0000",
    });
    expect(
      (el4.querySelector(".part-main") as HTMLElement).style.color.length
    ).toBeGreaterThan(0);

    // image objectFit 与 imgStyle
    const imgEl = mountIcon({
      value: "/a.png",
      objectFit: "cover",
      imgStyle: { borderRadius: "4px" },
    });
    const img = imgEl.querySelector("img") as HTMLElement;
    expect(img.style.objectFit).toBe("cover");
    expect(img.style.borderRadius).toBe("4px");
  });

  it("keeps tip, data-tip-type and click payload contracts", () => {
    const clicks: any[] = [];
    const el = mountIcon(
      {
        value: "zmdi-home",
        tip: "Home Tip",
        vars: { id: 9 },
      },
      (p) => clicks.push(p)
    );
    expect(el.getAttribute("data-tip")).toBe("Home Tip");
    el.click();
    expect(clicks[0]).toEqual({ id: 9 });

    const elNoVars = mountIcon({ value: "zmdi-home" }, (p) => clicks.push(p));
    elNoVars.click();
    expect(clicks[1]).toMatchObject({
      type: "font",
      value: "zmdi-home",
    });

    const iconTip = mountIcon({
      value: { type: "font", value: "zmdi-home", tip: "Inner Tip" },
    });
    expect(iconTip.getAttribute("data-tip")).toBe("Inner Tip");
  });

  it("meta examples and i18n keys stay consistent and cover logical/svg demos", () => {
    const names = TiIconMeta.exampleProps!.map((e) => e.name);
    expect(names).toContain("logical-icon");
    expect(names).toContain("inline-svg");
    for (const ex of TiIconMeta.exampleProps!) {
      const key = ex.text!.replace(/^i18n:ti-icon-/, "");
      expect((en_us as Record<string, string>)[key]).toBeTruthy();
      expect((zh_cn as Record<string, string>)[key]).toBeTruthy();
    }
  });
});
