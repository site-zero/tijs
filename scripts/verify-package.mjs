import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { removeDirSafe } from "./safe-fs.mjs";
import { applyEsbuildTmpEnv } from "./esbuild-tmp.mjs";

// 消费目录里的 vite build 是本脚本派生的子进程，先改好 TEMP 再启动。
applyEsbuildTmpEnv();

const require = createRequire(import.meta.url);
const ts = require("typescript");

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, "package.json"), "utf8"));

const args = process.argv.slice(2);
function argValue(flag) {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
}
const baselinePath = argValue("--baseline-exports");
const e2eDir = argValue("--e2e-dir");

function log(...parts) {
  console.log("[verify-package]", ...parts);
}

function resolveNpmCli() {
  const candidates = [
    process.env.npm_execpath,
    process.env.KIMI_DESKTOP_NPM_CLI,
    path.join(path.dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js"),
    path.join(path.dirname(process.execPath), "lib", "node_modules", "npm", "bin", "npm-cli.js"),
  ].filter(Boolean);
  for (const c of candidates) {
    if (String(c).endsWith(".js") && fs.existsSync(c)) return c;
  }
  throw new Error(`无法定位 npm-cli.js（已尝试: ${candidates.join(", ")}）`);
}
const npmCli = resolveNpmCli();

function run(cmd, cmdArgs, cwd, label, extraEnv = {}) {
  const res = spawnSync(cmd, cmdArgs, {
    cwd,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: "1",
      npm_config_update_notifier: "false",
      npm_config_audit: "false",
      npm_config_fund: "false",
      ...extraEnv,
    },
  });
  if (res.error) {
    throw new Error(`${label} 启动失败: ${res.error.message}`);
  }
  const status = res.status ?? 1;
  log(`${label}: exit=${status}`);
  if (status !== 0) {
    console.error(res.stdout?.slice(-6000) || "");
    console.error(res.stderr?.slice(-6000) || "");
  }
  return { status, stdout: res.stdout || "", stderr: res.stderr || "" };
}

function runNpm(cwd, npmArgs, label) {
  return run(process.execPath, [npmCli, ...npmArgs], cwd, label);
}

function runLocalNodeScript(cwd, relBin, scriptArgs, label) {
  const candidates = [path.join(cwd, relBin)];
  if (path.resolve(cwd) !== repoRoot) candidates.push(path.join(repoRoot, relBin));
  const binPath = candidates.find((p) => fs.existsSync(p));
  assert.ok(binPath, `${label}: 找不到本地 bin ${relBin}`);
  return run(process.execPath, [binPath, ...scriptArgs], cwd, label);
}

function mustPass(result, label) {
  assert.equal(result.status, 0, `${label} 失败（exit=${result.status}），详见上方输出`);
}

// 通配 `*` 跨 `/` 多层匹配（审核口径 1）。
function globToRegExp(pattern) {
  const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
  return new RegExp(`^${escaped}$`);
}

function stripDotSlash(p) {
  return p.replace(/^\.\//, "").replace(/\/+$/, "");
}

function collectExportsTargets(node, trail = []) {
  if (typeof node === "string") return [{ trail, target: node }];
  if (!node || typeof node !== "object") return [];
  return Object.entries(node).flatMap(([k, v]) => collectExportsTargets(v, [...trail, k]));
}

function readPackDryRun() {
  const res = runNpm(repoRoot, ["pack", "--dry-run", "--json", "--ignore-scripts"], "npm pack --dry-run");
  mustPass(res, "npm pack --dry-run");
  const start = res.stdout.indexOf("[");
  assert.ok(start >= 0, "npm pack --dry-run stdout 未包含 JSON 数组");
  const parsed = JSON.parse(res.stdout.slice(start));
  assert.ok(Array.isArray(parsed) && parsed.length === 1, "pack dry-run 结果应为单包数组");
  return parsed[0];
}

function moduleSpecifiersOf(text, scriptKind) {
  const sf = ts.createSourceFile("probe.ts", text, ts.ScriptTarget.ESNext, true, scriptKind);
  const specs = [];
  function visit(node) {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      specs.push(node.moduleSpecifier.text);
    } else if (ts.isCallExpression(node)) {
      const isImport = node.expression.kind === ts.SyntaxKind.ImportKeyword;
      const isRequire = ts.isIdentifier(node.expression) && node.expression.text === "require";
      if ((isImport || isRequire) && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) {
        specs.push(node.arguments[0].text);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);
  return specs;
}

function runPackAssertions(baselineFile) {
  // 先跑隔离沙箱安全删除回归（junction 不穿透目标、不存在路径、并发竞态与原生递归接口禁用静态断言）。
  mustPass(
    run(process.execPath, [path.join(repoRoot, "scripts/test-safe-fs.mjs")], repoRoot, "test-safe-fs 安全删除回归"),
    "test-safe-fs 安全删除回归",
  );

  const info = readPackDryRun();
  const P = new Set(info.files.map((f) => f.path.replace(/\\/g, "/")));
  const has = (rel) => P.has(rel);

  // 1. main/module/types 与根 exports 键序/目标类型
  assert.ok(typeof pkg.version === "string" && pkg.version.length > 0, "version 缺失");
  for (const field of ["main", "module"]) {
    const target = stripDotSlash(pkg[field]);
    assert.ok(has(target), `${field} 目标不在包内: ${target}`);
    assert.ok(!target.endsWith(".d.ts"), `${field} 指向了声明文件: ${target}`);
  }
  const typesTarget = stripDotSlash(pkg.types);
  assert.ok(has(typesTarget), `types 目标不在包内: ${typesTarget}`);
  assert.ok(typesTarget.endsWith(".d.ts"), `types 目标不是 .d.ts: ${typesTarget}`);

  assert.deepEqual(Object.keys(pkg.exports["."]), [
    "types",
    "__import",
    "import",
    "require",
    "default",
  ]);
  const rootExp = pkg.exports["."];
  assert.ok(has(stripDotSlash(rootExp.types)) && rootExp.types.endsWith(".d.ts"), "exports.types 非包内 d.ts");
  for (const cond of ["__import", "import", "require", "default"]) {
    const t = stripDotSlash(rootExp[cond]);
    assert.ok(has(t), `exports['.'].${cond} 不在包内: ${t}`);
    assert.ok(!t.endsWith(".d.ts"), `exports['.'].${cond} 不能指向 .d.ts`);
  }
  assert.equal(rootExp.__import, rootExp.import, "__import 与 import 必须同指同一 ESM 文件");
  assert.equal(pkg.module, rootExp.import, "module 与 exports.import 应同指 ESM");
  assert.equal(pkg.main, rootExp.require, "main 与 exports.require 应同指 CJS/UMD");

  // 2. exports 所有目标覆盖（无 * 全在 P；带 * 跨 / 匹配且非空）
  const leaves = collectExportsTargets(pkg.exports);
  const wildcardStats = [];
  for (const { trail, target } of leaves) {
    const clean = stripDotSlash(target);
    if (clean.includes("*")) {
      const re = globToRegExp(clean);
      const matches = [...P].filter((f) => re.test(f));
      assert.ok(matches.length > 0, `exports 通配目标无匹配文件: ${trail.join(".")} -> ${target}`);
      wildcardStats.push({ pattern: target, matches: matches.length });
    } else {
      assert.ok(has(clean), `exports 目标不在包内: ${trail.join(".")} -> ${target}`);
    }
  }

  // 3. 必需文件与禁止项
  const required = [
    "types/index.d.ts",
    "dist/tijs.es.js",
    "dist/tijs.umd.js",
    "dist/tijs.umd.cjs",
    "dist/tijs.js",
    "dist/style.css",
    "dist/sass/_all.scss",
    "dist/sass/_mixins.scss",
    "dist/sass/app.scss",
    "dist/sass/style.scss",
    "dist/sass/color/dark.scss",
    "dist/sass/measure/comfy.scss",
    "types/lib/edit/rich/prose/plugin/test/edit-plug-test.d.ts",
  ];
  for (const r of required) assert.ok(has(r), `缺少必需文件: ${r}`);

  const scssFiles = [...P].filter((f) => f.startsWith("dist/sass/") && f.endsWith(".scss"));
  assert.equal(scssFiles.length, 12, `dist/sass .scss 数量应为 12，实际 ${scssFiles.length}`);
  assert.equal([...P].filter((f) => f.startsWith("src/")).length, 0, "包内不应包含 src/");
  assert.equal([...P].filter((f) => f.startsWith("scripts/")).length, 0, "scripts/ 工具目录不应进入发布包");
  assert.ok(![...P].some((f) => f.startsWith("dist/src/")), "包内不应包含 dist/src/");
  assert.ok(![...P].some((f) => f.startsWith("types/test/")), "包内不应包含顶层测试声明 types/test/");
  assert.ok(![...P].some((f) => f.endsWith(".tgz") || f.endsWith(".tsbuildinfo")), "包内不应包含 tgz/tsbuildinfo");
  assert.ok(![...P].some((f) => f.startsWith("types/") && !f.endsWith(".d.ts")), "types/ 内只能有 .d.ts");
  assert.ok(![...P].some((f) => /^dist\/index\.d-.*\.js$/.test(f)), "入口 chunk 名污染未消除（仍有 index.d-* chunk）");

  // 4. .d.ts 图闭包：虚拟 host 只承认 P 与 package.json，绝不回退本地 src/
  const normAbs = (p) => path.resolve(p).replace(/\\/g, "/");
  const repoAbs = normAbs(repoRoot);
  const allowedAbs = new Set([...P].map((rel) => normAbs(path.join(repoRoot, rel))));
  allowedAbs.add(normAbs(path.join(repoRoot, "package.json")));
  const allowedDirs = new Set([repoAbs]);
  for (const abs of allowedAbs) {
    let cur = path.dirname(abs).replace(/\\/g, "/");
    while (cur.startsWith(repoAbs)) {
      allowedDirs.add(cur);
      if (cur === repoAbs) break;
      cur = path.dirname(cur).replace(/\\/g, "/");
    }
  }
  const host = {
    fileExists: (f) => allowedAbs.has(normAbs(f)),
    readFile: (f) => {
      const n = normAbs(f);
      return allowedAbs.has(n) ? fs.readFileSync(n, "utf8") : undefined;
    },
    directoryExists: (d) => allowedDirs.has(normAbs(d)),
    getCurrentDirectory: () => repoAbs,
    getCanonicalFileName: (f) => f,
    getNewLine: () => "\n",
    realpath: (p) => p,
    useCaseSensitiveFileNames: true,
  };
  const tsResolveOpts = {
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ESNext,
    allowImportingTsExtensions: true,
    resolveJsonModule: true,
  };
  const externalSpecifiers = new Set();
  let dtsCount = 0;
  let dtsEdgeCount = 0;
  const brokenEdges = [];
  for (const rel of P) {
    if (!rel.endsWith(".d.ts")) continue;
    dtsCount += 1;
    const absFile = path.join(repoRoot, rel);
    const text = fs.readFileSync(absFile, "utf8");
    for (const spec of moduleSpecifiersOf(text, ts.ScriptKind.TS)) {
      if (spec === "@site0/tijs") {
        const selfTarget = stripDotSlash(pkg.types);
        if (!has(selfTarget)) brokenEdges.push(`${rel}: ${spec} -> ${selfTarget} 缺失`);
        else dtsEdgeCount += 1;
        continue;
      }
      if (spec.startsWith(".")) {
        const resolved = ts.resolveModuleName(spec, absFile, tsResolveOpts, host).resolvedModule;
        if (!resolved) {
          brokenEdges.push(`${rel}: 未解析 ${spec}`);
          continue;
        }
        const targetAbs = normAbs(resolved.resolvedFileName);
        const targetRel = path.relative(repoRoot, targetAbs).replace(/\\/g, "/");
        if (!targetRel || targetRel.startsWith("..") || !has(targetRel)) {
          brokenEdges.push(`${rel}: ${spec} 解析越界/不在包内 -> ${targetRel}`);
        } else {
          dtsEdgeCount += 1;
        }
      } else {
        externalSpecifiers.add(spec);
      }
    }
  }
  assert.equal(brokenEdges.length, 0, `声明闭包断链 ${brokenEdges.length} 处:\n${brokenEdges.slice(0, 20).join("\n")}`);

  // 5. JS chunk 相对引用闭包
  let jsCount = 0;
  const brokenJs = [];
  for (const rel of P) {
    if (!/^dist\/.*\.(js|mjs|cjs)$/.test(rel)) continue;
    jsCount += 1;
    const text = fs.readFileSync(path.join(repoRoot, rel), "utf8");
    for (const spec of moduleSpecifiersOf(text, ts.ScriptKind.JS)) {
      if (!spec.startsWith(".")) continue;
      const base = path.posix.normalize(path.posix.join(path.posix.dirname(rel), spec));
      const candidates = [base, `${base}.js`, `${base}.mjs`, `${base}.cjs`, `${base}/index.js`];
      if (!candidates.some((c) => has(c))) brokenJs.push(`${rel} -> ${spec}`);
    }
  }
  assert.equal(brokenJs.length, 0, `JS chunk 引用闭包断链:\n${brokenJs.slice(0, 20).join("\n")}`);

  // 6. exports 反向覆盖（防止文件进包却被 exports 拦截）
  const subpathKeys = Object.keys(pkg.exports).filter((k) => k.startsWith("./"));
  const keyRegexes = subpathKeys.map((k) => ({ k, re: globToRegExp(k) }));
  const uncovered = [];
  for (const rel of P) {
    if (rel === "README.md" || rel === "LICENSE" || rel === "package.json") continue;
    const specPath = `./${rel}`;
    if (!keyRegexes.some(({ re }) => re.test(specPath))) uncovered.push(rel);
  }
  assert.equal(uncovered.length, 0, `有文件未被 exports 覆盖: ${uncovered.slice(0, 20).join(", ")}`);

  // 7. 1359 公共类型符号不减少（不加载仓库 tsconfig paths）
  let baselineTotal = null;
  let emittedRootExportCount = null;
  if (baselineFile) {
    const baseline = JSON.parse(fs.readFileSync(baselineFile, "utf8"));
    const expected = new Set(baseline.tijs.rootExports);
    baselineTotal = expected.size;
    const program = ts.createProgram([path.join(repoRoot, "types/index.d.ts")], {
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ESNext,
      skipLibCheck: true,
    });
    const checker = program.getTypeChecker();
    const sf = program.getSourceFile(path.join(repoRoot, "types/index.d.ts"));
    const sym = checker.getSymbolAtLocation(sf);
    const names = new Set(checker.getExportsOfModule(sym).map((s) => s.getName()));
    emittedRootExportCount = names.size;
    const missing = [...expected].filter((n) => !names.has(n));
    assert.equal(missing.length, 0, `根类型符号减少 ${missing.length} 个: ${missing.slice(0, 20).join(", ")}`);
  }

  const vueDtsCount = [...P].filter((f) => f.startsWith("types/") && f.endsWith(".vue.d.ts")).length;
  const summary = {
    pass: true,
    entryCount: P.size,
    scssCount: scssFiles.length,
    dtsCount,
    vueDtsCount,
    dtsEdgeCount,
    jsCount,
    externalSpecifiers: [...externalSpecifiers].sort(),
    wildcardStats,
    baselineExpected: baselineTotal,
    emittedRootExportCount,
  };
  log("PACK_ASSERT_OK", JSON.stringify(summary));
  return summary;
}

function collectRuntimeExportNames() {
  const esmPath = path.join(repoRoot, "dist/tijs.es.js");
  const code = fs.readFileSync(esmPath, "utf8");
  const names = new Set();
  const re = /export\s*\{([^}]+)\}/g;
  let m;
  while ((m = re.exec(code))) {
    for (const part of m[1].split(",")) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const asMatch = trimmed.match(/\bas\s+([^\s]+)$/);
      names.add(asMatch ? asMatch[1] : trimmed);
    }
  }
  assert.ok(names.size > 500, `提取本地 ESM 运行时导出名异常偏少: ${names.size}`);
  return [...names].sort();
}

function writeConsumerFiles(consumerDir) {
  const write = (rel, content) => {
    const full = path.join(consumerDir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, "utf8");
  };

  write(
    "tsconfig.json",
    JSON.stringify(
      {
        compilerOptions: {
          target: "ES2022",
          module: "ESNext",
          moduleResolution: "bundler",
          lib: ["ES2022", "DOM", "DOM.Iterable"],
          strict: true,
          skipLibCheck: true,
          resolveJsonModule: true,
          esModuleInterop: true,
          allowSyntheticDefaultImports: true,
          isolatedModules: true,
          noEmit: true,
          jsx: "preserve",
        },
        include: ["src/**/*.ts", "src/**/*.vue", "src-pure/**/*.ts"],
      },
      null,
      2,
    ) + "\n",
  );

  write(
    "tsconfig.pure.json",
    JSON.stringify(
      {
        compilerOptions: {
          target: "ES2022",
          module: "ESNext",
          moduleResolution: "bundler",
          lib: ["ES2022", "DOM", "DOM.Iterable"],
          strict: true,
          skipLibCheck: true,
          resolveJsonModule: true,
          esModuleInterop: true,
          allowSyntheticDefaultImports: true,
          isolatedModules: true,
          noEmit: true,
        },
        include: ["src-pure/**/*.ts"],
      },
      null,
      2,
    ) + "\n",
  );

  write(
    "vite.config.mjs",
    `import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  plugins: [vue()],
  css: { preprocessorOptions: { scss: { api: "modern-compiler" } } },
});
`,
  );

  write(
    "index.html",
    `<!doctype html>
<html>
  <head>
    <meta charset="UTF-8" />
    <title>TiJS package consumer probe</title>
    <link rel="stylesheet" href="/src/legacy-style.scss" />
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
`,
  );

  write("src/vite-env.d.ts", '/// <reference types="vite/client" />\n');

  write(
    "src/App.vue",
    `<script setup lang="ts">
import { TiLabel } from "@site0/tijs";
import type { LabelProps } from "@site0/tijs";
// 类型不塌缩为 any 的编译期断言：若 LabelProps 变成 any 则 IsAny 为 true，赋给 never 报错
type IsAny<T> = 0 extends 1 & T ? true : false;
type AssertNotAny<T extends false> = T;
type _P = AssertNotAny<IsAny<LabelProps>>;
const props: LabelProps = { value: "待处理" };
</script>

<template>
  <TiLabel v-bind="props" />
</template>

<style lang="scss" scoped>
@use "@site0/tijs/sass/_all.scss" as *;
.probe-box { padding: SZ(4); }
</style>
`,
  );

  write(
    "src/main.ts",
    `import { createApp } from "vue";
import {
  installTiComponents,
  installTiCoreI18n,
  init_ti_std_fields,
  init_ti_std_columns,
  updateInstalledComponentsLangs,
} from "@site0/tijs";
import App from "./App.vue";
import "./style.scss";
import "./legacy";

installTiCoreI18n("zh-cn");
init_ti_std_fields();
init_ti_std_columns();
const app = createApp(App);
installTiComponents(app);
updateInstalledComponentsLangs("zh-cn");
app.mount("#app");
`,
  );

  write(
    "src/style.scss",
    `@use "@site0/tijs/sass/_all.scss" as *;
@use "@site0/tijs/sass/app.scss";
@use "@site0/tijs/sass/color/dark.scss" as dark;

html.dark {
  @include dark.use_color_theme_dark;
}
`,
  );

  write(
    "src/legacy-style.scss",
    `@use "@site0/tijs/style.scss";
@use "@site0/tijs/scss" as *;
@use "@site0/tijs/src/assets/style/_all.scss" as legacySrc;
.legacy-probe { padding: SZ(2); margin-left: legacySrc.SZ(1); }
`,
  );

  write(
    "src/legacy.ts",
    `import "@site0/tijs/style.css";
import { Str } from "@site0/tijs/dist/tijs.es.js";
import type { LabelProps as DeepLabelProps } from "@site0/tijs/types/lib/tile/label/ti-label-types";
import pkgJson from "@site0/tijs/package.json";
const ok: string = Str.anyToStr(" legacy ");
export { Str, pkgJson, ok };
export type { DeepLabelProps };
`,
  );

  write(
    "src-pure/type-surface.ts",
    `import {
  Str, Alg, DateTime, I18n, Util,
  type LabelProps, type TiComInfo, type LogicType,
} from "@site0/tijs";
import type { LabelProps as SubLabelProps } from "@site0/tijs/types/lib/tile/label/ti-label-types";

const p: LabelProps = { value: Str.anyToStr(" ok ") };
const p2: SubLabelProps = p;
const namespaces: [typeof Alg, typeof DateTime, typeof I18n, typeof Util] = [Alg, DateTime, I18n, Util];
export { p, p2, namespaces };
export type { TiComInfo, LogicType };
`,
  );

  write(
    "src-pure/consumer-samples.ts",
    `// 纯 TS 外部用法样本（不引 .vue 文件）：Str 工具、深路径 ESM 类型入口与类型别名导入
import { Str, DateTime } from "@site0/tijs";
import { Str as DeepStr } from "@site0/tijs/dist/tijs.es.js";
import type { LabelProps } from "@site0/tijs/types/lib/tile/label/ti-label-types";

const trimmed: string = Str.anyToStr("  a  ");
const notBlank: boolean = Str.isBlank(" ");
const deepText: string = DeepStr.anyToStr(" b ");
const label: LabelProps = { value: trimmed };
const dateNs: typeof DateTime = DateTime;
export { trimmed, notBlank, deepText, label, dateNs };
`,
  );

  write(
    "sass-probe.mjs",
    `import assert from "node:assert/strict";
import * as sass from "sass";
import { NodePackageImporter } from "sass";

const importer = new NodePackageImporter(process.cwd());
const css = sass.compileString(\`
  @use "pkg:@site0/tijs/sass/_all.scss" as *;
  @use "pkg:@site0/tijs/sass/app.scss";
  @use "pkg:@site0/tijs/sass/color/dark.scss" as dark;
  html.dark { @include dark.use_color_theme_dark; }
  .probe-sz { width: SZ(4); }
\`, { importers: [importer], style: "expanded" }).css;

assert(css.includes(".probe-sz"), "SZ() 函数样式未输出");
assert(css.includes("width: 4px"), "SZ(4) 应编译为 4px");
assert(css.includes("html.dark"), "dark 主题 mixin 未输出");
assert(css.includes(":root"), "app.scss 全局样式未输出");

const legacyCss = sass.compileString(\`
  @use "pkg:@site0/tijs/style.scss";
  @use "pkg:@site0/tijs/scss" as legacyAll;
  @use "pkg:@site0/tijs/src/assets/style/_all.scss" as srcAll;
  .legacy-sz { width: legacyAll.SZ(2); height: srcAll.SZ(3); }
\`, { importers: [importer], style: "expanded" }).css;
assert(legacyCss.includes(".legacy-sz") && legacyCss.includes("width: 2px"), "legacy style.scss/scss 编译失败");
assert(legacyCss.includes("height: 3px"), "src/assets/style 通配映射编译失败");

// 单独编译两个公开入口（不依赖组合文件）
sass.compileString('@use "pkg:@site0/tijs/sass/_all.scss" as *; .a { width: SZ(1); }', { importers: [importer] });
sass.compileString('@use "pkg:@site0/tijs/sass/app.scss";', { importers: [importer] });
console.log("SASS_PROBE_OK");
`,
  );

  write(
    "runtime-probe.mjs",
    `import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

// happy-dom 提供浏览器全局后再加载组件库运行时
const { Window } = await import(process.env.TIJS_HAPPY_DOM_URL);
const win = new Window({ url: "http://localhost/" });
for (const key of [
  "window", "document", "navigator", "location", "HTMLElement", "Element", "SVGElement",
  "Node", "Event", "CustomEvent", "MouseEvent", "KeyboardEvent", "FocusEvent", "InputEvent",
  "getComputedStyle", "MutationObserver", "localStorage", "sessionStorage", "DOMParser",
  "XMLSerializer", "NodeFilter", "HTMLInputElement", "HTMLTextAreaElement", "HTMLDivElement",
  "CSS", "Text", "DocumentFragment",
]) {
  const val = key === "window" ? win : key === "document" ? win.document : win[key];
  if (val !== undefined) {
    try { globalThis[key] = typeof val === "function" && !key.startsWith("HTML") && key !== "Node" && key !== "Element" && key !== "Text" ? val.bind(win) : val; } catch {}
  }
}
if (!globalThis.requestAnimationFrame) globalThis.requestAnimationFrame = (cb) => setTimeout(cb, 0);
if (!globalThis.cancelAnimationFrame) globalThis.cancelAnimationFrame = (id) => clearTimeout(id);
if (!globalThis.ResizeObserver) globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
if (!globalThis.matchMedia) globalThis.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });

const req = createRequire(import.meta.url);
const resolvedImport = import.meta.resolve("@site0/tijs");
assert(resolvedImport.endsWith("/dist/tijs.es.js"), "import.meta.resolve 未命中 tijs.es.js: " + resolvedImport);
const resolvedRequire = req.resolve("@site0/tijs");
assert(resolvedRequire.replace(/\\\\/g, "/").endsWith("/dist/tijs.umd.cjs"), "require.resolve 未命中 tijs.umd.cjs: " + resolvedRequire);
for (const sub of ["@site0/tijs/dist/tijs.es.js", "@site0/tijs/dist/tijs.umd.js", "@site0/tijs/dist/tijs.js", "@site0/tijs/package.json", "@site0/tijs/index.d.ts", "@site0/tijs/types/lib/tile/label/ti-label-types.d.ts"]) {
  const p = req.resolve(sub);
  assert(fs.existsSync(p), "深路径解析文件不存在: " + sub);
  assert(p.includes("node_modules/@site0/tijs") || p.includes("node_modules\\\\@site0\\\\tijs"), "子路径逃逸到 worktree: " + p);
}

const rootMod = await import("@site0/tijs");
const deepMod = await import("@site0/tijs/dist/tijs.es.js");
const jsShellMod = await import("@site0/tijs/dist/tijs.js");
assert.strictEqual(rootMod.Str, deepMod.Str, "根导入与 dist/tijs.es.js 深路径不是同一实例");
assert.strictEqual(rootMod.installTiComponents, deepMod.installTiComponents);
assert.strictEqual(rootMod.installTiComponents, jsShellMod.installTiComponents, "dist/tijs.js 未共享同一 ESM 实例");
assert.equal(typeof rootMod.installTiComponents, "function");
assert(rootMod.Str && typeof rootMod.Str.anyToStr === "function");

const expected = JSON.parse(fs.readFileSync("expected-exports.json", "utf8"));
const rootKeys = Object.keys(rootMod);
const missingRuntime = expected.filter((k) => !(k in rootMod));
assert.equal(missingRuntime.length, 0, "运行时导出缺失: " + missingRuntime.slice(0, 20).join(","));

let cjsResult = "loaded";
let cjsMod = null;
try {
  cjsMod = req("@site0/tijs");
  assert(cjsMod && typeof cjsMod.installTiComponents === "function", "CJS require 未返回有效导出");
  assert(cjsMod.Str && typeof cjsMod.Str.anyToStr === "function");
} catch (err) {
  cjsResult = "failed: " + (err && err.stack ? err.stack.split("\\n")[0] : String(err));
  throw new Error("CJS require('@site0/tijs') 运行失败: " + cjsResult);
}

console.log("RUNTIME_PROBE_OK", JSON.stringify({
  importTarget: resolvedImport,
  requireTarget: resolvedRequire,
  rootExportCount: rootKeys.length,
  expectedRuntimeCount: expected.length,
  cjsExportCount: Object.keys(cjsMod).length,
  cjsResult,
}));
`,
  );
}

function extractTarGzToPackageDir(tgzPath, pkgDir) {
  const zlib = require("node:zlib");
  const buf = zlib.gunzipSync(fs.readFileSync(tgzPath));
  removeDirSafe(pkgDir);
  fs.mkdirSync(pkgDir, { recursive: true });
  const destRoot = path.resolve(pkgDir);
  let offset = 0;
  let paxPath = null;
  let longName = null;
  while (offset + 512 <= buf.length) {
    const header = buf.subarray(offset, offset + 512);
    if (header.every((b) => b === 0)) break;
    const readStr = (start, len) => {
      const slice = header.subarray(start, start + len);
      const end = slice.indexOf(0);
      return slice.subarray(0, end === -1 ? len : end).toString("utf8");
    };
    const size = parseInt(readStr(124, 12).trim() || "0", 8);
    const typeFlag = String.fromCharCode(header[156]);
    const prefix = readStr(345, 155);
    const name = (prefix ? `${prefix}/` : "") + readStr(0, 100);
    const dataStart = offset + 512;
    const dataEnd = dataStart + size;
    const body = buf.subarray(dataStart, dataEnd);
    offset = dataStart + Math.ceil(size / 512) * 512;

    if (typeFlag === "x" || typeFlag === "g") {
      const text = body.toString("utf8");
      const m = text.match(/path=([^\n]+)\n/);
      if (m && typeFlag === "x") paxPath = m[1];
      continue;
    }
    if (typeFlag === "L") {
      longName = body.toString("utf8").replace(/\0+$/, "");
      continue;
    }
    let entryName = paxPath || longName || name;
    paxPath = null;
    longName = null;
    // npm tarball 条目均以 package/ 开头，剥掉首段直接落到目标包目录。
    const parts = entryName.split("/").filter(Boolean);
    if (parts[0] === "package") parts.shift();
    if (parts.length === 0) continue;
    const relOut = parts.join("/");
    const outAbs = path.resolve(destRoot, relOut);
    assert.ok(outAbs.startsWith(destRoot + path.sep) || outAbs === destRoot, `tar 路径越界: ${entryName}`);
    if (typeFlag === "5" || entryName.endsWith("/")) {
      fs.mkdirSync(outAbs, { recursive: true });
    } else if (typeFlag === "0" || typeFlag === "\0") {
      fs.mkdirSync(path.dirname(outAbs), { recursive: true });
      fs.writeFileSync(outAbs, body);
    }
  }
}

function assertNoSymlinksInside(rootDir) {
  for (const entry of fs.readdirSync(rootDir, { withFileTypes: true })) {
    const full = path.join(rootDir, entry.name);
    if (entry.isSymbolicLink() || fs.lstatSync(full).isSymbolicLink()) {
      throw new Error(`consumer node_modules 内禁止存在符号链接/junction: ${full}`);
    }
    if (entry.isDirectory()) assertNoSymlinksInside(full);
  }
}

function fallbackInstallFromTarball(tgzPath, consumerDir) {
  log("npm install 未成功，启用审核口径 4 回退：真实解压 tarball + 真实复制本机第三方依赖（零链接）");
  removeDirSafe(consumerDir);
  fs.mkdirSync(consumerDir, { recursive: true });
  const pkgDir = path.join(consumerDir, "node_modules", "@site0", "tijs");
  extractTarGzToPackageDir(tgzPath, pkgDir);

  // 第三方依赖用真实文件复制（dereference），绝不软链/junction 到共享 node_modules。
  const srcModules = path.join(repoRoot, "node_modules");
  const dstModules = path.join(consumerDir, "node_modules");
  for (const entry of fs.readdirSync(srcModules, { withFileTypes: true })) {
    if (entry.name === ".bin" || entry.name === "@site0" || entry.name.startsWith(".")) continue;
    const srcEntry = path.join(srcModules, entry.name);
    if (entry.name.startsWith("@")) {
      const dstScope = path.join(dstModules, entry.name);
      fs.mkdirSync(dstScope, { recursive: true });
      for (const scoped of fs.readdirSync(srcEntry, { withFileTypes: true })) {
        const dstChild = path.join(dstScope, scoped.name);
        if (!fs.existsSync(dstChild)) {
          fs.cpSync(path.join(srcEntry, scoped.name), dstChild, { recursive: true, dereference: true });
        }
      }
    } else {
      const dstEntry = path.join(dstModules, entry.name);
      if (!fs.existsSync(dstEntry)) {
        fs.cpSync(srcEntry, dstEntry, { recursive: true, dereference: true });
      }
    }
  }
  assertNoSymlinksInside(dstModules);
}

function runE2E(e2eDirAbs) {
  assert.ok(path.isAbsolute(e2eDirAbs), "--e2e-dir 必须传绝对路径");
  removeDirSafe(e2eDirAbs);
  const packDir = path.join(e2eDirAbs, "pack");
  const consumerDir = path.join(e2eDirAbs, "consumer");
  fs.mkdirSync(packDir, { recursive: true });
  fs.mkdirSync(consumerDir, { recursive: true });

  const repoTgzBefore = new Set(fs.readdirSync(repoRoot).filter((f) => f.endsWith(".tgz")));
  const packRes = runNpm(
    repoRoot,
    ["pack", "--pack-destination", packDir, "--ignore-scripts", "--json"],
    "npm pack 真实 tarball",
  );
  mustPass(packRes, "npm pack 真实 tarball");
  const packInfo = JSON.parse(packRes.stdout.slice(packRes.stdout.indexOf("[")))[0];
  const tgzPath = path.isAbsolute(packInfo.filename)
    ? packInfo.filename
    : path.join(packDir, packInfo.filename);
  assert.ok(fs.existsSync(tgzPath), `tarball 未生成: ${tgzPath}`);
  assert.deepEqual(
    fs.readdirSync(repoRoot).filter((f) => f.endsWith(".tgz")),
    [...repoTgzBefore],
    "仓库根不应残留 .tgz",
  );
  log(`tarball=${tgzPath} size=${packInfo.size} entries=${packInfo.entryCount}`);

  const localDepVersion = (name) =>
    JSON.parse(fs.readFileSync(path.join(repoRoot, "node_modules", name, "package.json"), "utf8")).version;
  const consumerPkg = {
    name: "tijs-pkg-consumer-probe",
    private: true,
    version: "0.0.0",
    type: "module",
    scripts: { build: "vite build" },
    dependencies: {
      "@site0/tijs": `file:${tgzPath.replace(/\\/g, "/")}`,
      vue: localDepVersion("vue"),
    },
    devDependencies: {
      "@vitejs/plugin-vue": localDepVersion("@vitejs/plugin-vue"),
      sass: localDepVersion("sass"),
      typescript: localDepVersion("typescript"),
      vite: localDepVersion("vite"),
      "vue-tsc": localDepVersion("vue-tsc"),
    },
  };
  fs.writeFileSync(path.join(consumerDir, "package.json"), JSON.stringify(consumerPkg, null, 2) + "\n");

  const installRes = runNpm(
    consumerDir,
    ["install", "--prefer-online", "--no-audit", "--no-fund", "--ignore-scripts"],
    "consumer npm install tarball",
  );
  let installMode = "npm-install-tarball";
  if (installRes.status !== 0 || !fs.existsSync(path.join(consumerDir, "node_modules", "@site0", "tijs", "package.json"))) {
    installMode = "tarball-extract-fallback";
    fallbackInstallFromTarball(tgzPath, consumerDir);
  }
  fs.writeFileSync(path.join(consumerDir, "package.json"), JSON.stringify(consumerPkg, null, 2) + "\n");
  const installedPkgDir = path.join(consumerDir, "node_modules", "@site0", "tijs");
  assert.ok(!fs.lstatSync(installedPkgDir).isSymbolicLink(), "@site0/tijs 不得是符号链接");

  writeConsumerFiles(consumerDir);
  fs.writeFileSync(
    path.join(consumerDir, "expected-exports.json"),
    JSON.stringify(collectRuntimeExportNames()),
  );
  const happyDomUrl = import.meta.resolve("happy-dom");

  const steps = [
    ["vue-tsc --noEmit", "node_modules/vue-tsc/bin/vue-tsc.js", ["--noEmit", "-p", "tsconfig.json"]],
    ["tsc --noEmit (pure TS)", "node_modules/typescript/bin/tsc", ["--noEmit", "-p", "tsconfig.pure.json"]],
    ["vite build", "node_modules/vite/bin/vite.js", ["build"]],
  ];
  for (const [label, relBin, binArgs] of steps) {
    mustPass(runLocalNodeScript(consumerDir, relBin, binArgs, `consumer ${label}`), label);
  }
  mustPass(run(process.execPath, ["sass-probe.mjs"], consumerDir, "consumer sass-probe"), "sass-probe");
  const runtimeRes = run(
    process.execPath,
    ["runtime-probe.mjs"],
    consumerDir,
    "consumer runtime-probe",
    { TIJS_HAPPY_DOM_URL: happyDomUrl },
  );
  mustPass(runtimeRes, "runtime-probe");
  const runtimeLine = runtimeRes.stdout
    .split(/\r?\n/)
    .find((line) => line.includes("RUNTIME_PROBE_OK"));
  assert.ok(runtimeLine, "未捕获 RUNTIME_PROBE_OK 输出");

  log(
    "E2E_OK",
    JSON.stringify({
      installMode,
      tarball: path.basename(tgzPath),
      tarballSize: packInfo.size,
      entryCount: packInfo.entryCount,
      runtime: runtimeLine.trim(),
    }),
  );
}

const packSummary = runPackAssertions(baselinePath);
if (e2eDir) {
  runE2E(path.resolve(e2eDir));
}
log("ALL_DONE", JSON.stringify({ entryCount: packSummary.entryCount, e2e: Boolean(e2eDir) }));
