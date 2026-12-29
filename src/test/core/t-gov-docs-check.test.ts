import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const CHECKER = path.join(REPO_ROOT, "scripts", "check-docs.mjs");

type RunResult = { status: number | null; stdout: string; stderr: string; all: string };

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    // 本测试只创建纯文件/目录拷贝，从不创建 junction/symlink；删除前仍断言非链接目录
    if (fs.existsSync(dir)) {
      const st = fs.lstatSync(dir);
      if (st.isSymbolicLink()) throw new Error(`拒绝递归删除符号链接目录：${dir}`);
      fs.rmSync(dir, { recursive: true, force: true });
    }
    if (fs.existsSync(dir)) throw new Error(`临时目录清理失败：${dir}`);
  }
});

function writeFile(root: string, rel: string, content: string): void {
  const full = path.join(root, ...rel.split("/"));
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content.replace(/\r\n/g, "\n"), "utf8");
}

function readFile(root: string, rel: string): string {
  return fs.readFileSync(path.join(root, ...rel.split("/")), "utf8").replace(/\r\n/g, "\n");
}

function fmBlock(title: string, kws: string[], status: string): string {
  return `---\ntitle: ${title}\nkeywords: [${kws.join(", ")}]\nstatus: ${status}\n---\n`;
}

function fmKeywordsOf(root: string, rel: string): { title: string; keywords: string[] } {
  const text = readFile(root, rel);
  const title = text.match(/^title:\s*(.+)$/m)?.[1]?.trim() ?? "";
  const inline = text.match(/^keywords:\s*\[(.*)\]\s*$/m);
  if (inline) {
    return { title, keywords: inline[1].split(",").map((s) => s.trim()).filter(Boolean) };
  }
  const block = text.match(/^keywords:\s*\r?\n((?:[ \t]+-\s+.*\r?\n?)+)/m)?.[1] ?? "";
  const keywords = block
    .split("\n")
    .map((l) => l.replace(/^\s+-\s+/, "").trim())
    .filter((l, i, arr) => i < arr.length - 1 || l !== "");
  return { title, keywords: keywords.filter(Boolean) };
}

function rebuildFixtureIndex(root: string): void {
  const ref = "doc/reference";
  const groups: Array<{ heading: string; files: string[] }> = [
    { heading: "导航", files: ["README.md"] },
    { heading: "组件", files: ["30.components/README.md", "30.components/action/ti-demo.md"] },
    { heading: "特性", files: ["40.features/README.md", "40.features/demo/use-demo.md"] },
  ];
  let out = fmBlock("测试总索引", ["INDEX", "索引", "文档目录", "篇目清单", "总索引"], "done");
  out += "\n# 测试总索引\n";
  for (const g of groups) {
    out += `\n## ${g.heading}\n\n`;
    for (const rel of g.files) {
      const fm = fmKeywordsOf(root, `${ref}/${rel}`);
      const mod = rel.includes("ti-demo.md") ? "src/lib/action/demo" : rel.includes("use-demo") ? "src/lib/_features/use-demo.ts" : "doc/reference";
      out += `- \`${rel}\` — ${fm.title} — 模块：${mod} — 关键词：${fm.keywords.join(", ")}\n`;
    }
  }
  writeFile(root, `${ref}/INDEX.md`, out);
}

const DEMO_COMP_ROW =
  "| `src/lib/action/demo/ti-demo-index.ts`、`src/lib/action/demo/TiDemo.vue` | [TiDemo 演示组件](30.components/action/ti-demo.md) |";
const DEMO_FEAT_ROW = "| `src/lib/_features/use-demo.ts` | [use-demo](40.features/demo/use-demo.md) |";

function rebuildFixtureSourcemap(root: string): void {
  let out = fmBlock("测试源码对照", ["SOURCEMAP", "源码对照", "路径映射", "源码反查", "源码映射"], "done");
  out += "\n# 测试源码对照\n\n## 组件\n\n| 源码路径 | 文档 |\n| --- | --- |\n";
  out += `${DEMO_COMP_ROW}\n\n## 特性\n\n| 源码路径 | 文档 |\n| --- | --- |\n${DEMO_FEAT_ROW}\n`;
  writeFile(root, "doc/reference/SOURCEMAP.md", out);
}

function makeFixture(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "tijs-tgov-docs-"));
  tempDirs.push(root);

  writeFile(
    root,
    "src/lib/action/all-actions.ts",
    'import { TiComSet } from "../../_type";\nimport { TiDemoInfo } from "./demo/ti-demo-index";\n\nexport default {\n  TiDemo: TiDemoInfo,\n} as TiComSet;\n',
  );
  for (const other of ["edit/all-edit.ts", "input/all-input.ts", "shelf/all-shelf.ts", "tile/all-tiles.ts", "view/all-views.ts"]) {
    writeFile(root, `src/lib/${other}`, "export default {} as TiComSet;\n");
  }
  writeFile(root, "src/lib/action/demo/ti-demo-index.ts", 'export const TiDemoInfo = { name: "TiDemo" };\n');
  writeFile(root, "src/lib/action/demo/TiDemo.vue", '<template><div class="ti-demo" /></template>\n');
  writeFile(root, "src/lib/_features/use-demo.ts", "export function useDemo() { return 1; }\n");

  writeFile(
    root,
    "doc/reference/30.components/action/ti-demo.md",
    fmBlock("TiDemo 演示组件", ["TiDemo", "演示", "组件", "demo", "示例", "测试"], "done") +
      '\n# TiDemo 演示组件\n\n## 例子\n\n```xml\n<TiDemo />\n```\n\n## 延伸阅读\n\n- **源码入口**：`src/lib/action/demo/ti-demo-index.ts`、`src/lib/action/demo/TiDemo.vue`\n- **相关文档**：[use-demo](../../40.features/demo/use-demo.md)。\n',
  );
  writeFile(
    root,
    "doc/reference/40.features/demo/use-demo.md",
    fmBlock("use-demo 演示 hook", ["useDemo", "use-demo", "演示", "hook", "示例", "逻辑"], "draft") +
      "\n# use-demo 演示 hook\n\n## 延伸阅读\n\n- **源码入口**：`src/lib/_features/use-demo.ts`\n- **相关文档**：[TiDemo](../../30.components/action/ti-demo.md)。\n",
  );
  writeFile(
    root,
    "doc/reference/30.components/README.md",
    fmBlock("组件清单", ["组件", "清单", "component", "README", "目录", "导航"], "draft") +
      "\n# 组件清单\n\n- [TiDemo 演示组件](action/ti-demo.md)：演示组件。\n",
  );
  writeFile(
    root,
    "doc/reference/40.features/README.md",
    fmBlock("Feature 清单", ["feature", "hook", "清单", "README", "目录", "导航"], "draft") +
      "\n# Feature 清单\n\n- [use-demo](demo/use-demo.md)：演示 hook。\n",
  );
  writeFile(
    root,
    "doc/reference/README.md",
    fmBlock("参考手册", ["参考手册", "README", "索引", "目录", "导航", "文档"], "draft") +
      "\n# 参考手册\n\n- [组件清单](30.components/README.md)\n- [Feature 清单](40.features/README.md)\n",
  );

  rebuildFixtureIndex(root);
  rebuildFixtureSourcemap(root);
  return root;
}

function makeWalnutRoot(): string {
  const w = fs.mkdtempSync(path.join(os.tmpdir(), "tijs-tgov-walnut-"));
  tempDirs.push(w);
  writeFile(w, "doc/reference/00-demo.md", "# walnut demo\n");
  return w;
}

function runChecker(root: string, extraArgs: string[] = [], extraEnv: Record<string, string> = {}): RunResult {
  const r = spawnSync(process.execPath, [CHECKER, "--root", root, ...extraArgs], {
    encoding: "utf-8",
    env: { ...process.env, ...extraEnv },
  });
  const stdout = r.stdout ?? "";
  const stderr = r.stderr ?? "";
  return { status: r.status, stdout, stderr, all: `${stdout}\n${stderr}` };
}

function replaceOnce(text: string, before: string, after: string): string {
  const count = text.split(before).length - 1;
  if (count !== 1) throw new Error(`测试 fixture 替换锚点期望唯一，实际 ${count} 次：${before.slice(0, 80)}`);
  return text.replace(before, after);
}

describe("T-GOV scripts/check-docs.mjs 一致性检查与负例拦截", () => {
  it("正例 fixture 在 --root 与位置参数下均 exit 0，且 SOURCEMAP 同格简写可解析", () => {
    const root = makeFixture();
    const r1 = runChecker(root);
    expect(r1.status, r1.all).toBe(0);
    expect(r1.stdout).toContain("文档检查通过：7 篇；done 3，draft 4，deprecated 0");

    // 把组件行第二个源码文件改为相对前项目录的简写，仍应通过
    const smPath = "doc/reference/SOURCEMAP.md";
    writeFile(root, smPath, replaceOnce(readFile(root, smPath), DEMO_COMP_ROW, DEMO_COMP_ROW.replace("`src/lib/action/demo/TiDemo.vue`", "`TiDemo.vue`")));
    const r2 = spawnSync(process.execPath, [CHECKER, root], { encoding: "utf-8" });
    expect(r2.status, `${r2.stdout}\n${r2.stderr}`).toBe(0);
  });

  it("真实仓库 doc/reference 通过检查器（锁定合并后全量导航与关键词一致）", () => {
    const r = runChecker(REPO_ROOT);
    expect(r.status, r.all).toBe(0);
    const m = r.stdout.match(/DOCS_CHECK_JSON (\{.*\})/);
    expect(m, r.stdout).toBeTruthy();
    const summary = JSON.parse(m![1]) as Record<string, number | boolean>;
    expect(summary.pass).toBe(true);
    expect(summary.errors).toBe(0);
    expect(summary.indexExpected).toBe(Number(summary.docs) - 2);
    expect(summary.compPages).toBeGreaterThan(0);
    expect(summary.compPages).toBe(summary.compRegisteredInfoFiles);
    expect(typeof summary.crossLibExistenceChecked).toBe("boolean");
  }, 30000);

  it("front-matter keywords 数量越界与重复项被拦截并定位到文件行号", () => {
    const root = makeFixture();
    const rel = "doc/reference/30.components/action/ti-demo.md";
    const orig = readFile(root, rel);
    writeFile(root, rel, replaceOnce(orig, "keywords: [TiDemo, 演示, 组件, demo, 示例, 测试]", "keywords: [TiDemo, 演示, 组件, demo]"));
    const r1 = runChecker(root);
    expect(r1.status).not.toBe(0);
    expect(r1.stderr).toContain("doc/reference/30.components/action/ti-demo.md:3 [FM_KEYWORDS_COUNT]");
    expect(r1.stderr).toContain("期望 5~12 个，实际 4 个");

    writeFile(root, rel, replaceOnce(orig, "keywords: [TiDemo, 演示, 组件, demo, 示例, 测试]", "keywords: [TiDemo, 演示, 演示, demo, 示例, 测试]"));
    const r2 = runChecker(root);
    expect(r2.status).not.toBe(0);
    expect(r2.stderr).toContain("[FM_KEYWORDS_DUP]");
  });

  it("INDEX 关键词不照抄（含顺序不一致）或标题漂移被拦截并给出期望/实际", () => {
    const root = makeFixture();
    const idxRel = "doc/reference/INDEX.md";
    const origIdx = readFile(root, idxRel);
    const kwLine = "关键词：TiDemo, 演示, 组件, demo, 示例, 测试";
    writeFile(root, idxRel, replaceOnce(origIdx, kwLine, "关键词：演示, TiDemo, 组件, demo, 示例, 测试"));
    const r1 = runChecker(root);
    expect(r1.status).not.toBe(0);
    expect(r1.stderr).toContain("doc/reference/INDEX.md:");
    expect(r1.stderr).toContain("[INDEX_KEYWORDS_MISMATCH]");
    expect(r1.stderr).toContain("30.components/action/ti-demo.md");
    expect(r1.stderr).toContain('期望 "TiDemo, 演示, 组件, demo, 示例, 测试"，实际 "演示, TiDemo, 组件, demo, 示例, 测试"');

    writeFile(root, idxRel, replaceOnce(origIdx, "— TiDemo 演示组件 — 模块：", "— 错误标题 — 模块："));
    const r2 = runChecker(root);
    expect(r2.status).not.toBe(0);
    expect(r2.stderr).toContain("[INDEX_TITLE_MISMATCH]");
  });

  it("删一条 INDEX 反向登记或重复登记同一篇文档均被拦截", () => {
    const root = makeFixture();
    const idxRel = "doc/reference/INDEX.md";
    const origIdx = readFile(root, idxRel);
    const lines = origIdx.split("\n");
    const filtered = lines.filter((l) => !l.startsWith("- `40.features/demo/use-demo.md`"));
    expect(lines.length - filtered.length).toBe(1);
    writeFile(root, idxRel, filtered.join("\n"));
    const r1 = runChecker(root);
    expect(r1.status).not.toBe(0);
    expect(r1.stderr).toContain("doc/reference/INDEX.md:");
    expect(r1.stderr).toContain("[INDEX_MISSING_ENTRY]");
    expect(r1.stderr).toContain("40.features/demo/use-demo.md");

    const dupLine = lines.find((l) => l.startsWith("- `30.components/action/ti-demo.md`"))!;
    writeFile(root, idxRel, `${origIdx.replace(/\n$/, "")}\n${dupLine}\n`);
    const r2 = runChecker(root);
    expect(r2.status).not.toBe(0);
    expect(r2.stderr).toContain("[INDEX_DUPLICATE_ENTRY]");
    expect(r2.stderr).toContain("30.components/action/ti-demo.md");
  });

  it("相对 Markdown 死链精准报原文件行号，代码围栏内的假链接不误报", () => {
    const root = makeFixture();
    const rel = "doc/reference/30.components/action/ti-demo.md";
    const orig = readFile(root, rel);
    const addition = "\n```text\n[代码内示例链接](missing-in-code.md)\n```\n\n- [正文坏链](missing-outside.md)\n";
    const appended = `${orig}${addition}`;
    const expectedLine = appended.split("\n").findIndex((l) => l.includes("missing-outside.md")) + 1;
    writeFile(root, rel, appended);
    const r = runChecker(root);
    expect(r.status).not.toBe(0);
    expect(r.stderr).toContain(`doc/reference/30.components/action/ti-demo.md:${expectedLine} [MD_LINK_DEAD]`);
    expect(r.stderr).toContain("missing-outside.md");
    expect(r.stderr).not.toContain("missing-in-code.md");
  });

  it("SOURCEMAP 缺回链、源码路径不存在、重复行与右列死链四类破坏分别被拦截", () => {
    const root = makeFixture();
    const smRel = "doc/reference/SOURCEMAP.md";
    const origSm = readFile(root, smRel);

    writeFile(root, smRel, origSm.replace(`${DEMO_FEAT_ROW}\n`, ""));
    const r1 = runChecker(root);
    expect(r1.status).not.toBe(0);
    expect(r1.stderr).toContain("[SM_BACKLINK_MISSING]");
    expect(r1.stderr).toContain("40.features/demo/use-demo.md");

    writeFile(root, smRel, origSm.replace("`src/lib/_features/use-demo.ts`", "`src/lib/_features/use-ghost.ts`"));
    const r2 = runChecker(root);
    expect(r2.status).not.toBe(0);
    expect(r2.stderr).toContain("[SM_SRC_NOT_FOUND]");
    expect(r2.stderr).toContain("src/lib/_features/use-ghost.ts");

    writeFile(root, smRel, `${origSm.replace(/\n$/, "")}\n${DEMO_FEAT_ROW}\n`);
    const r3 = runChecker(root);
    expect(r3.status).not.toBe(0);
    expect(r3.stderr).toContain("[SM_DUPLICATE_ROW]");

    writeFile(root, smRel, origSm.replace("](40.features/demo/use-demo.md)", "](40.features/demo/no-such-doc.md)"));
    const r4 = runChecker(root);
    expect(r4.status).not.toBe(0);
    expect(r4.stderr).toContain("[SM_DOC_LINK_DEAD]");
    expect(r4.stderr).toContain("no-such-doc.md");
  });

  it("组件反向漏项（新增源码注册无文档）、正向 README 漏链与孤立组件页均被拦截", () => {
    const root = makeFixture();
    const allRel = "src/lib/action/all-actions.ts";
    const origAll = readFile(root, allRel);
    writeFile(root, "src/lib/action/ghost/ti-ghost-index.ts", "export const TiGhostInfo = { name: 'TiGhost' };\n");
    const mutatedAll = replaceOnce(origAll, 'import { TiDemoInfo } from "./demo/ti-demo-index";', 'import { TiDemoInfo } from "./demo/ti-demo-index";\nimport { TiGhostInfo } from "./ghost/ti-ghost-index";').replace("  TiDemo: TiDemoInfo,", "  TiDemo: TiDemoInfo,\n  TiGhost: TiGhostInfo,");
    writeFile(root, allRel, mutatedAll);
    const r1 = runChecker(root);
    expect(r1.status).not.toBe(0);
    expect(r1.stderr).toContain("[COMP_REVERSE_DOC_MISSING]");
    expect(r1.stderr).toContain("TiGhost");

    writeFile(root, allRel, origAll);
    const r30Rel = "doc/reference/30.components/README.md";
    writeFile(root, r30Rel, replaceOnce(readFile(root, r30Rel), "- [TiDemo 演示组件](action/ti-demo.md)：演示组件。\n", ""));
    const r2 = runChecker(root);
    expect(r2.status).not.toBe(0);
    expect(r2.stderr).toContain("[COMP_README_UNLINKED]");
    expect(r2.stderr).toContain("30.components/action/ti-demo.md");

    writeFile(
      root,
      "doc/reference/30.components/action/ti-orphan.md",
      fmBlock("TiOrphan 孤立组件", ["TiOrphan", "孤立", "组件", "orphan", "测试", "示例"], "draft") +
        "\n# TiOrphan 孤立组件\n\n## 延伸阅读\n\n- `src/lib/action/demo/not-in-registry-index.ts`\n",
    );
    const r3 = runChecker(root);
    expect(r3.status).not.toBe(0);
    expect(r3.stderr).toContain("[COMP_DOC_SOURCE_MAP]");
  });

  it("Feature 反向漏项（未收录 use-*.ts hook）与 feature README 漏链被拦截", () => {
    const root = makeFixture();
    writeFile(root, "src/lib/_features/use-orphan.ts", "export function useOrphan() { return 0; }\n");
    const r1 = runChecker(root);
    expect(r1.status).not.toBe(0);
    expect(r1.stderr).toContain("[FEATURE_REVERSE_HOOK_MISSING]");
    expect(r1.stderr).toContain("src/lib/_features/use-orphan.ts");

    fs.unlinkSync(path.join(root, "src", "lib", "_features", "use-orphan.ts"));
    const fReadme = "doc/reference/40.features/README.md";
    writeFile(root, fReadme, replaceOnce(readFile(root, fReadme), "- [use-demo](demo/use-demo.md)：演示 hook。\n", ""));
    const r2 = runChecker(root);
    expect(r2.status).not.toBe(0);
    expect(r2.stderr).toContain("[FEAT_README_UNLINKED]");
    expect(r2.stderr).toContain("40.features/demo/use-demo.md");
  });

  it("跨库正例存在性通过；./ 前缀与 Markdown 链接坏格式在 CI 降级模式（无 ti-walnut）下仍拦截", () => {
    const root = makeFixture();
    const walnut = makeWalnutRoot();
    const rel = "doc/reference/README.md";
    const orig = readFile(root, rel);
    writeFile(root, rel, `${orig}\n- 跨库正例：\`ti-walnut/doc/reference/00-demo.md\`\n`);
    const rOk = runChecker(root, ["--walnut-root", walnut]);
    expect(rOk.status, rOk.all).toBe(0);
    expect(rOk.stdout).toContain("存在性检查已执行");

    const badLinePrefix = "- 坏前缀：`./ti-walnut/doc/reference/00-demo.md`";
    const badMdLink = "- 坏链接：[Walnut](../ti-walnut/doc/reference/00-demo.md)";
    const badText = `${orig}\n${badLinePrefix}\n${badMdLink}\n`;
    const lines = badText.split("\n");
    const expectedPrefixLine = lines.findIndex((l) => l.includes("./ti-walnut/")) + 1;
    writeFile(root, rel, badText);
    const rBad = runChecker(root, [], { TIJS_DOCS_CHECK_NO_AUTODETECT: "1", TIJS_WALNUT_ROOT: "" });
    expect(rBad.status).not.toBe(0);
    expect(rBad.stderr).toContain(`doc/reference/README.md:${expectedPrefixLine} [CROSS_PATH_FORMAT]`);
    expect(rBad.stderr).toContain("[CROSS_MD_LINK]");
  });

  it("跨库目标不存在时非零退出；CI 定位不到 ti-walnut 时存在性安全降级；显式错配根目录不误跳过", () => {
    const root = makeFixture();
    const walnut = makeWalnutRoot();
    const rel = "doc/reference/README.md";
    const text = `${readFile(root, rel)}\n- 跨库缺失目标：\`ti-walnut/doc/reference/not-exist.md\`\n`;
    writeFile(root, rel, text);
    const expectedLine = text.split("\n").findIndex((l) => l.includes("not-exist.md")) + 1;

    const rMissing = runChecker(root, ["--walnut-root", walnut]);
    expect(rMissing.status).not.toBe(0);
    expect(rMissing.stderr).toContain(`doc/reference/README.md:${expectedLine} [CROSS_PATH_NOT_FOUND]`);
    expect(rMissing.stderr).toContain("ti-walnut/doc/reference/not-exist.md");

    const rSkipped = runChecker(root, [], { TIJS_DOCS_CHECK_NO_AUTODETECT: "1", TIJS_WALNUT_ROOT: "" });
    expect(rSkipped.status, rSkipped.all).toBe(0);
    expect(rSkipped.stdout).toContain("存在性检查已安全跳过");

    const emptyDir = fs.mkdtempSync(path.join(os.tmpdir(), "tijs-tgov-empty-wn-"));
    tempDirs.push(emptyDir);
    const rBadCfg = runChecker(root, ["--walnut-root", emptyDir]);
    expect(rBadCfg.status).not.toBe(0);
    expect(rBadCfg.stderr).toContain("[CROSS_WALNUT_ROOT_INVALID]");
  });

  it("多行 block keywords 与索引同步后正例通过；非法 status、多余字段与无语言代码块分别拦截", () => {
    const root = makeFixture();
    const compRel = "doc/reference/30.components/action/ti-demo.md";
    const origComp = readFile(root, compRel);
    const blockKw = "keywords:\n  - TiDemo\n  - 演示\n  - 组件\n  - demo\n  - 示例\n  - 测试";
    writeFile(root, compRel, replaceOnce(origComp, "keywords: [TiDemo, 演示, 组件, demo, 示例, 测试]", blockKw));
    rebuildFixtureIndex(root);
    const rBlock = runChecker(root);
    expect(rBlock.status, rBlock.all).toBe(0);

    // B-1 回归：解析层不得吞掉空字符串项（INDEX 行关键词显式同步为 5 个非空词，确保只破坏 FM 非空规则）
    const fixDemoIdxKw5 = () => {
      const idxRel = "doc/reference/INDEX.md";
      const t = readFile(root, idxRel);
      writeFile(root, idxRel, t.replace(/(^\s*- `30\.components\/action\/ti-demo\.md`.*— 关键词：).*$/m, (_m, p1) => `${p1}TiDemo, 演示, 组件, demo, 示例`));
    };
    writeFile(root, compRel, replaceOnce(origComp, "keywords: [TiDemo, 演示, 组件, demo, 示例, 测试]", 'keywords: [TiDemo, 演示, 组件, demo, 示例, ""]'));
    fixDemoIdxKw5();
    const rInlineEmpty = runChecker(root);
    expect(rInlineEmpty.status).not.toBe(0);
    expect(rInlineEmpty.stderr).toContain("[FM_KEYWORDS_EMPTY]");

    const blockEmptyKw = "keywords:\n  - TiDemo\n  - 演示\n  - 组件\n  - demo\n  - 示例\n  - \"\"";
    writeFile(root, compRel, replaceOnce(origComp, "keywords: [TiDemo, 演示, 组件, demo, 示例, 测试]", blockEmptyKw));
    fixDemoIdxKw5();
    const rBlockEmpty = runChecker(root);
    expect(rBlockEmpty.status).not.toBe(0);
    expect(rBlockEmpty.stderr).toContain("[FM_KEYWORDS_EMPTY]");

    writeFile(root, compRel, replaceOnce(origComp, "status: done", "status: finished"));
    const rStatus = runChecker(root);
    expect(rStatus.status).not.toBe(0);
    expect(rStatus.stderr).toContain("doc/reference/30.components/action/ti-demo.md:4 [FM_STATUS]");
    expect(rStatus.stderr).toContain("finished");

    writeFile(root, compRel, origComp.replace("status: done\n", "status: done\nauthor: tester\n"));
    const rKeys = runChecker(root);
    expect(rKeys.status).not.toBe(0);
    expect(rKeys.stderr).toContain("[FM_KEYS]");

    writeFile(root, compRel, `${origComp}\n\`\`\`\nconst x = 1;\n\`\`\`\n`);
    const rFence = runChecker(root);
    expect(rFence.status).not.toBe(0);
    expect(rFence.stderr).toContain("[FENCE_NO_LANG]");
  });
});
