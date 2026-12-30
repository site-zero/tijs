// @vitest-environment happy-dom
import { createApp, defineComponent, h, nextTick } from "vue";
import { describe, expect, it } from "vitest";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const RUNTIME_URL = pathToFileURL(path.join(REPO_ROOT, "dist/runtime/index.es.js")).href;

function hasAsyncLoader(comp: unknown): boolean {
  return !!(comp && typeof comp === "object" && "__asyncLoader" in (comp as Record<string, unknown>));
}

async function waitFor(cond: () => boolean, timeoutMs = 10000): Promise<void> {
  const start = Date.now();
  while (!cond()) {
    if (Date.now() - start > timeoutMs) throw new Error("waitFor timeout");
    await new Promise((r) => setTimeout(r, 50));
    await nextTick();
  }
}

describe("RUNTIME-ONDEMAND: 独立模块上下文中的富文本按需整组加载", () => {
  it("site 模式未预加载 rich-edit；JSON comType='TiEditRich' 渲染时自动拉取整组并原地升级为真 SFC", async () => {
    const rt: any = await import(RUNTIME_URL);
    await rt.tiInitComponents({ mode: "site", lang: "zh-cn" });

    const entry = rt.tiGetComponent("TiEditRich");
    expect(entry).toBeTruthy();
    expect(hasAsyncLoader(entry.com)).toBe(true);

    const el = document.createElement("div");
    document.body.appendChild(el);
    const schema = { comType: "TiEditRich", comConf: { contentType: "html", plugins: ["image"], value: "<p>按需富文本</p>" } };
    const App = defineComponent({
      setup() {
        return () => {
          const c = rt.tiGetComponent(schema.comType);
          return h(c.com, schema.comConf);
        };
      },
    });
    const app = createApp(App);
    app.config.warnHandler = () => {};
    app.mount(el);

    await waitFor(() => !!el.querySelector(".ProseMirror"));
    expect(el.textContent).toContain("按需富文本");
    await waitFor(() => !hasAsyncLoader(rt.tiGetComponent("TiEditRich")!.com));
    expect(hasAsyncLoader(rt.tiGetComponent("TiEditRich")!.com)).toBe(false);

    app.unmount();
    el.remove();
  });
});
