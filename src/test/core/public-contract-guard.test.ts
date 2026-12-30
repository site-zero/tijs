// @vitest-environment happy-dom
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "vue";
import { describe, expect, it } from "vitest";
import * as Ti from "@site0/tijs";

type ContractBaseline = {
  generatedFrom: string;
  rootRuntimeExports: string[];
  registryComKeys: string[];
  installedGlobalComponents: string[];
  comMeta: Record<string, { name: string; race: string | number; asInner: boolean }>;
};

const BASELINE_PATH = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures",
  "runtime-contract.json",
);

function captureCurrentContract(): ContractBaseline {
  const rootRuntimeExports = Object.keys(Ti).sort();
  const registryComKeys = [...Ti.tiAllComponents().keys()].sort();
  const app = createApp({ render: () => null });
  Ti.installTiComponents(app);
  const installedGlobalComponents = Object.keys(
    (app as unknown as { _context: { components: Record<string, unknown> } })._context.components,
  ).sort();

  const comMeta: ContractBaseline["comMeta"] = {};
  for (const key of registryComKeys) {
    const com = Ti.tiAllComponents().get(key)!;
    comMeta[key] = { name: com.name, race: com.race, asInner: com.asInner };
  }

  return {
    generatedFrom: "dist/tijs.es.js",
    rootRuntimeExports,
    registryComKeys,
    installedGlobalComponents,
    comMeta,
  };
}

describe("PUBLIC-CONTRACT: TiJS 运行时公开契约护栏（Phase 0 基线）", () => {
  if (process.env.UPDATE_CONTRACT_BASELINE === "1") {
    it("生成运行时契约基线文件", () => {
      const snapshot = captureCurrentContract();
      fs.mkdirSync(path.dirname(BASELINE_PATH), { recursive: true });
      fs.writeFileSync(BASELINE_PATH, JSON.stringify(snapshot, null, 2) + "\n", "utf8");
      expect(snapshot.registryComKeys).toHaveLength(76);
      expect(snapshot.rootRuntimeExports.length).toBeGreaterThan(500);
    });
    return;
  }

  const baseline: ContractBaseline = JSON.parse(fs.readFileSync(BASELINE_PATH, "utf8"));
  const current = captureCurrentContract();

  it("包根运行时导出键只增不减（基线 0 缺失）", () => {
    const currentSet = new Set(current.rootRuntimeExports);
    const missing = baseline.rootRuntimeExports.filter((k) => !currentSet.has(k));
    expect(missing).toEqual([]);
  });

  it("ALL_TI_COMS 的 76 个注册键精确不变", () => {
    expect(current.registryComKeys).toEqual(baseline.registryComKeys);
    expect(current.registryComKeys).toHaveLength(76);
  });

  it("installTiComponents 全局注册组件名集合精确不变", () => {
    expect(current.installedGlobalComponents).toEqual(baseline.installedGlobalComponents);
  });

  it("每个注册组件的 name / race / asInner 元数据不变", () => {
    expect(current.comMeta).toEqual(baseline.comMeta);
  });
});
