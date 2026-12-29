// @vitest-environment happy-dom
import { createApp, defineComponent, h, nextTick, ref, resolveComponent } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import TiHtmlFrame from "../../lib/tile/html-frame/TiHtmlFrame.vue";
import { TiHtmlFrameInfo } from "../../lib/tile/html-frame/ti-html-frame-index";
import type { TiHtmlFrameProps } from "../../lib/tile/html-frame/ti-html-frame-types";
import { COM_TYPES } from "../../lib/lib-com-types";

const SIMPLE_HTML = "<h1>Heading</h1><ul><li>item 1</li><li>item 2</li></ul>";
const STYLED_HTML = "<style>.report-title{color:#333;font-weight:bold;}</style><div class='report-title'>内部可信报表</div>";

async function flushFrame() {
  await nextTick();
  await new Promise((r) => setTimeout(r, 20));
  await nextTick();
}

describe("TiHtmlFrame 本地 SFC 挂载 smoke 与公开契约", () => {
  let app: ReturnType<typeof createApp> | undefined;
  let root: HTMLDivElement | undefined;

  afterEach(() => {
    app?.unmount();
    root?.remove();
    app = undefined;
    root = undefined;
    vi.restoreAllMocks();
  });

  function mountProps(props: Record<string, any>) {
    const el = document.createElement("div");
    root = el;
    document.body.appendChild(el);
    app = createApp({ render: () => h(TiHtmlFrame as any, props) });
    app.mount(el);
    return el;
  }

  function getIframe(el: HTMLElement) {
    const iframe = el.querySelector("iframe");
    expect(iframe).not.toBeNull();
    return iframe as HTMLIFrameElement;
  }

  it("local SFC import 挂载最小可信示例（与注册表 simple 一致）", async () => {
    expect(TiHtmlFrameInfo.com).toBe(TiHtmlFrame);
    expect(TiHtmlFrameInfo.exampleProps?.[0]?.name).toBe("simple");
    expect((TiHtmlFrameInfo.exampleProps?.[0]?.comConf as any).value).toBe(SIMPLE_HTML);

    const el = mountProps({ value: SIMPLE_HTML });
    const iframe = getIframe(el);
    await vi.waitFor(
      () => {
        expect(iframe.contentDocument?.body.querySelector("h1")?.textContent).toBe("Heading");
      },
      { timeout: 2000 }
    );
    const items = iframe.contentDocument?.querySelectorAll("li");
    expect(items?.length).toBe(2);
    expect(items?.[0]?.textContent).toBe("item 1");
    expect(items?.[1]?.textContent).toBe("item 2");
  });

  it("value 变化重写与空值 &nbsp; 占位（legacy 默认行为）", async () => {
    const valueRef = ref("<p id='first'>first</p>");
    const el = document.createElement("div");
    root = el;
    document.body.appendChild(el);
    app = createApp({ render: () => h(TiHtmlFrame as any, { value: valueRef.value }) });
    app.mount(el);
    const iframe = getIframe(el);

    await vi.waitFor(
      () => {
        expect(iframe.contentDocument?.getElementById("first")?.textContent).toBe("first");
      },
      { timeout: 2000 }
    );

    valueRef.value = "<section id='second'>second</section>";
    await flushFrame();
    await vi.waitFor(
      () => {
        expect(iframe.contentDocument?.getElementById("second")?.textContent).toBe("second");
      },
      { timeout: 2000 }
    );
    expect(iframe.contentDocument?.getElementById("first")).toBeNull();

    valueRef.value = "";
    await flushFrame();
    await vi.waitFor(
      () => {
        expect(iframe.contentDocument?.body.innerHTML).toBe("&nbsp;");
      },
      { timeout: 2000 }
    );
  });

  it("className/style/frameClass/frameStyle 落点、inheritAttrs:false 与 change 不发出", async () => {
    const valueRef = ref(STYLED_HTML);
    const onChange = vi.fn();
    const el = document.createElement("div");
    root = el;
    document.body.appendChild(el);
    app = createApp({
      render: () =>
        h(TiHtmlFrame as any, {
          value: valueRef.value,
          className: "outer-extra",
          style: { margin: "0px" },
          frameClass: "frame-extra",
          frameStyle: { border: "0px solid transparent" },
          title: "should-not-fallthrough",
          onChange,
        }),
    });
    app.mount(el);
    const iframe = getIframe(el);

    await vi.waitFor(
      () => {
        expect(iframe.contentDocument?.body.querySelector(".report-title")?.textContent).toBe("内部可信报表");
      },
      { timeout: 2000 }
    );

    const topDiv = el.querySelector("div.ti-html-frame") as HTMLDivElement;
    expect(topDiv.classList.contains("ti-html-frame")).toBe(true);
    expect(topDiv.classList.contains("outer-extra")).toBe(true);
    expect(topDiv.style.margin).toBe("0px");
    expect(topDiv.hasAttribute("title")).toBe(false);

    expect(iframe.classList.contains("frame-extra")).toBe(true);
    expect(iframe.getAttribute("style") || "").toContain("border");
    expect(iframe.hasAttribute("title")).toBe(false);

    expect(iframe.contentDocument?.body.querySelector("style")?.textContent).toContain(".report-title");
    expect(topDiv.querySelector(".report-title")).toBeNull();

    valueRef.value = STYLED_HTML + "<p>updated</p>";
    await flushFrame();
    expect(onChange).toHaveBeenCalledTimes(0);
  });

  it("安全边界事实：无 sandbox、同源 contentDocument 直写且不消毒", async () => {
    // 真实浏览器中无 sandbox 的同源 iframe 脚本可经 window.parent 访问父页并携带同源凭据；
    // happy-dom 不模拟完整浏览器窗口层级也不执行内联事件，故此处只断言组件依赖的可观察 DOM 机制事实，
    // 不伪造脚本执行结果。探针图片使用 data URI，避免请求任何外部网络资源。
    const PROBE_HTML =
      '<img id="probe-img" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" onerror="window.__tHtmlFrameProbe=1"><a id="nav-link" href="javascript:void(0)">link</a>';
    const el = mountProps({ value: PROBE_HTML });
    const iframe = getIframe(el);

    await vi.waitFor(
      () => {
        expect(iframe.contentDocument?.querySelector("#probe-img")).not.toBeNull();
      },
      { timeout: 2000 }
    );

    expect(iframe.hasAttribute("sandbox")).toBe(false);
    expect(iframe.getAttribute("sandbox")).toBeNull();
    // 父上下文可直接拿到 iframe document（组件本身也依赖这条路径写 body.innerHTML）
    expect(iframe.contentDocument).not.toBeNull();
    expect(iframe.contentDocument?.body).not.toBeNull();
    expect(iframe.contentDocument?.querySelector("#probe-img")?.getAttribute("onerror")).toBe(
      "window.__tHtmlFrameProbe=1"
    );
    expect(iframe.contentDocument?.querySelector("#nav-link")?.getAttribute("href")).toBe("javascript:void(0)");
  });

  it("公开 Props/Events/元数据契约不缩水", () => {
    expect(Object.keys((TiHtmlFrame as any).props).sort()).toEqual(
      ["className", "style", "frameClass", "frameStyle", "value"].sort()
    );
    expect((TiHtmlFrame as any).emits).toContain("change");
    expect((TiHtmlFrame as any).emits).toHaveLength(1);

    expect(TiHtmlFrameInfo.name).toBe(COM_TYPES.HtmlFrame);
    expect(COM_TYPES.HtmlFrame).toBe("TiHtmlFrame");
    expect(TiHtmlFrameInfo.race).toBe("TILE");
    expect(TiHtmlFrameInfo.defaultProps).toBe("simple");

    const propsCheck: TiHtmlFrameProps = {
      value: "<p>x</p>",
      frameClass: "c",
      frameStyle: { color: "red" },
      className: "top",
      style: { height: "100%" },
    };
    expect(propsCheck.value).toContain("x");
    const el = mountProps(propsCheck);
    expect(getIframe(el).classList.contains("c")).toBe(true);
  });

  it("手动注册本地 SFC 后全局标签路径可用（不依赖 info.install）", async () => {
    // 证明“已注册 SFC 时 <TiHtmlFrame> 标签本身可用”；刻意不调用 TiHtmlFrameInfo.install(app)，
    // 因此不依赖 T-INSTALL 对 ti-html-frame-index.ts 安装逻辑的并行修复，T-INSTALL 合并前后本测试都绿。
    const el = document.createElement("div");
    root = el;
    document.body.appendChild(el);
    app = createApp(
      defineComponent({
        setup() {
          return () => h(resolveComponent("TiHtmlFrame"), { value: "<b id='global-ok'>ok</b>" });
        },
      })
    );
    app.component("TiHtmlFrame", TiHtmlFrame);
    app.mount(el);
    const iframe = getIframe(el);

    await vi.waitFor(
      () => {
        expect(iframe.contentDocument?.querySelector("#global-ok")?.textContent).toBe("ok");
      },
      { timeout: 2000 }
    );
  });
});
