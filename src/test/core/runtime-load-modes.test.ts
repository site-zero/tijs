// @vitest-environment happy-dom
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp, h, nextTick } from "vue";
import { describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const RUNTIME_ENTRY = path.join(REPO_ROOT, "dist/runtime/index.es.js");
const META_ENTRY = path.join(REPO_ROOT, "dist/meta/index.es.js");
const ROOT_ESM_ENTRY = path.join(REPO_ROOT, "dist/tijs.es.js");

function hasAsyncLoader(comp: unknown): boolean {
  return !!(comp && typeof comp === "object" && "__asyncLoader" in (comp as Record<string, unknown>));
}

async function waitFor(cond: () => boolean, timeoutMs = 5000): Promise<void> {
  const start = Date.now();
  while (!cond()) {
    if (Date.now() - start > timeoutMs) throw new Error("waitFor timeout");
    await new Promise((r) => setTimeout(r, 30));
    await nextTick();
  }
}

describe("RUNTIME-MODES: 按需模式加载两波行为（真实构建产物）", () => {
  it("跨入口共享同一个 ALL_TI_COMS Map 实例（单例红线）", async () => {
    const rootMod = await import(ROOT_ESM_ENTRY);
    const rt = await import(RUNTIME_ENTRY);
    expect(rt.tiAllComponents()).toBe(rootMod.tiAllComponents());
    expect(rt.tiGetComponent).toBeDefined();
  });

  it("site 模式：首屏分组注入真实 SFC（无异步壳），其余分组保持异步壳且 76 键齐全", async () => {
    const rt = await import(RUNTIME_ENTRY);
    await rt.tiInitComponents({ mode: "site", lang: "zh-cn" });

    expect(rt.tiAllComponents().size).toBe(76);

    // 首屏预加载组：basic / layout / html-content 内组件为真实 SFC
    for (const key of ["TiButton", "TiLabel", "TiHtmlSnippet", "TiLayoutGrid"]) {
      const c = rt.tiGetComponent(key);
      expect(c, key).toBeTruthy();
      expect(hasAsyncLoader(c!.com), key).toBe(false);
    }

    // 非首屏组（form-core / form-date / map）保持异步壳，但立即可从注册表取出
    for (const key of ["TiInputText", "TiInputDate", "TiLbsMap"]) {
      const c = rt.tiGetComponent(key);
      expect(c, key).toBeTruthy();
      expect(hasAsyncLoader(c!.com), key).toBe(true);
    }
  });

  it("JSON comType 装配对未预加载组件自动按需加载并渲染真实 DOM，加载后原地升级为真 SFC", async () => {
    const rt = await import(RUNTIME_ENTRY);
    const { I18n } = await import(ROOT_ESM_ENTRY);

    expect(I18n.text("i18n:ti-button-com-name").length).toBeGreaterThan(0);

    const schema = [
      { comType: "TiLabel", comConf: {} },       // 已在 site 首屏预加载
      { comType: "TiInputDate", comConf: {} },   // 未预加载（form-date 组），按需触发
    ];
    const el = document.createElement("div");
    document.body.appendChild(el);
    const app = createApp({
      render() {
        return h(
          "div",
          schema.map((item) => {
            const c = rt.tiGetComponent(item.comType);
            return h(c!.com as any, item.comConf);
          }),
        );
      },
    });
    app.mount(el);

    await waitFor(() => {
      const c = rt.tiGetComponent("TiInputDate");
      return !!c && !hasAsyncLoader(c.com) && el.innerHTML.length > 200;
    }, 8000);

    expect(hasAsyncLoader(rt.tiGetComponent("TiInputDate")!.com)).toBe(false);
    expect(el.innerHTML.length).toBeGreaterThan(100);
    app.unmount();
    el.remove();
  });

  it("admin 模式：把管理后台分组预加载为真 SFC；未用地图组预热后原地升级", async () => {
    const rt = await import(RUNTIME_ENTRY);
    await rt.tiInitComponents({ mode: "admin", lang: "zh-cn" });

    for (const key of ["TiInputText", "TiDroplist", "TiTable", "TiPager"]) {
      expect(hasAsyncLoader(rt.tiGetComponent(key)!.com), key).toBe(false);
    }
    // 富文本与地图不在 admin 预加载内（地图在前序用例未加载过，此时仍为壳或已加载真身均可；验证 tiLoadGroup 幂等）
    const g1 = await rt.tiLoadGroup("map");
    expect(g1["TiLbsMap"]).toBeTruthy();
    expect(hasAsyncLoader(rt.tiGetComponent("TiLbsMap")!.com)).toBe(false);
  });

  it("默认不传 mode（full 全量模式）：76 个组件全部为真实 SFC", async () => {
    const rt = await import(RUNTIME_ENTRY);
    await rt.tiInitComponents();
    for (const key of rt.COM_GROUP_MEMBERS["form-core"]) {
      expect(hasAsyncLoader(rt.tiGetComponent(key)!.com)).toBe(false);
    }
    let asyncCount = 0;
    for (const c of rt.tiAllComponents().values()) {
      if (hasAsyncLoader(c.com)) asyncCount++;
    }
    expect(asyncCount).toBe(0);
  });

  it("纯元数据物料入口：76 键齐全、含 group 字段且产物不含任何 .vue 源码", async () => {
    const meta = await import(META_ENTRY);
    expect(Object.keys(meta.COM_TYPE_METAS).length).toBe(76);
    expect(meta.tiGetComMeta("TiButton").group).toBe("basic");
    expect(meta.tiGetComMeta("TiLbsMap").group).toBe("map");
    expect(meta.mode_map.site).toEqual(["basic", "layout", "html-content"]);

    const metaDir = path.join(REPO_ROOT, "dist/meta");
    const maps = fs.readdirSync(metaDir).filter((f) => f.endsWith(".js.map"));
    for (const mf of maps) {
      const m = JSON.parse(fs.readFileSync(path.join(metaDir, mf), "utf8"));
      const vues = (m.sources || []).filter((s: string) => s.endsWith(".vue"));
      expect(vues, mf).toEqual([]);
    }
  });

  it("sideEffects 白名单与预编译 CSS 完整保留，./runtime 与 ./meta exports 目标存在", async () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "package.json"), "utf8"));
    expect(pkg.sideEffects).not.toBe(false);
    expect(pkg.sideEffects).toContain("**/*.css");
    expect(pkg.sideEffects).toContain("**/*.scss");
    expect(pkg.sideEffects).toContain("./dist/*.js");

    const css = fs.readFileSync(path.join(REPO_ROOT, "dist/style.css"), "utf8");
    expect(css.length).toBeGreaterThan(50000);
    expect(css).toContain(".ti-label");
    expect(css).toContain(".ti-button");

    for (const sub of ["./runtime", "./meta"]) {
      const exp = pkg.exports[sub];
      expect(exp, sub).toBeTruthy();
      for (const cond of ["types", "import", "default"]) {
        expect(fs.existsSync(path.join(REPO_ROOT, exp[cond])), `${sub}.${cond}`).toBe(true);
      }
    }
  });

  it("分组同步脚本 --check 无漂移，未知 mode 明确抛错，自定义 mode 与 kebab tiPreloadComponent 可用", async () => {
    const { execFileSync } = await import("node:child_process");
    const out = execFileSync(process.execPath, ["scripts/sync-com-groups.mjs", "--check"], {
      cwd: REPO_ROOT,
      encoding: "utf8",
    });
    expect(out).toContain("CHECK_OK");

    const rt = await import(RUNTIME_ENTRY);
    await expect(rt.tiInitComponents({ mode: "not-a-real-mode" })).rejects.toThrow(/Unknown load mode/);

    rt.tiRegisterMode("custom-mini", ["basic"]);
    await rt.tiInitComponents({ mode: "custom-mini", lang: "zh-cn" });
    expect(rt.tiAllComponents().size).toBe(76);
    expect(hasAsyncLoader(rt.tiGetComponent("TiButton")!.com)).toBe(false);
    expect(hasAsyncLoader(rt.tiGetComponent("TiLbsMap")!.com)).toBe(true);

    const preloaded = await rt.tiPreloadComponent("ti-input-date");
    expect(preloaded).toBeTruthy();
    expect(hasAsyncLoader(rt.tiGetComponent("ti-input-date")!.com)).toBe(false);
  });
});
