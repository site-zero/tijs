/**
 * TiJS 包体积与加载基线测量脚本（开发基建，不进入 npm 发布 files）。
 *
 * 用法：
 *   node scripts/bench-bundle.mjs [--label phase0-baseline] [--out-dir <absDir>]
 *
 * 测量方式：
 *   1. 对当前 dist 打真实 `npm pack` tarball（不触发 prepack 钩子）；
 *   2. 为两个标准消费用例各建独立目录：真实解压 tarball 到 node_modules/@site0/tijs，
 *      第三方依赖从本仓库 node_modules 以硬链接复制（失败回退真实复制，零符号链接/junction）；
 *   3. 消费工程使用纯默认 Vite 分包（不设 manualChunks），直接 node 调 vite.js build；
 *   4. 解析 dist/index.html 与静态 import 闭包，统计首屏同步 JS、总 JS、gzip-6 体积，
 *      并从 sourcemap 的 sources 统计首屏同步闭包内包含的第三方库来源。
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { removeDirSafe } from "./safe-fs.mjs";
import { applyEsbuildTmpEnv } from "./esbuild-tmp.mjs";

// 消费工程的 vite build 是本脚本派生的子进程，先改好 TEMP 再启动。
applyEsbuildTmpEnv();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

function argValue(flag) {
  const i = process.argv.indexOf(flag);
  return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : undefined;
}

const label = argValue("--label") || "bench";
const outDir = path.resolve(argValue("--out-dir") || path.join(repoRoot, "..", ".tmp", "tijs-bench"));

function resolveNpmCli() {
  const candidates = [
    process.env.npm_execpath,
    path.join(path.dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js"),
    path.join(path.dirname(process.execPath), "..", "lib", "node_modules", "npm", "bin", "npm-cli.js"),
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c) && c.endsWith(".js")) return c;
  }
  throw new Error(`无法定位 npm-cli.js（已尝试: ${candidates.join(", ")}）`);
}
const npmCli = resolveNpmCli();

function run(cmd, args, cwd) {
  const res = spawnSync(cmd, args, {
    cwd,
    encoding: "utf8",
    env: {
      ...process.env,
      npm_config_audit: "false",
      npm_config_fund: "false",
      npm_config_update_notifier: "false",
    },
    maxBuffer: 64 * 1024 * 1024,
  });
  return { code: res.status ?? -1, stdout: res.stdout || "", stderr: res.stderr || "" };
}

/** 纯 Node 解压 .tgz 到包根目录（剥掉 tar 条目的首段 package/ 前缀） */
function extractTarGzToPackageDir(tgzPath, destRoot) {
  const buf = zlib.gunzipSync(fs.readFileSync(tgzPath));
  let offset = 0;
  let longName = null;
  let paxPath = null;
  while (offset + 512 <= buf.length) {
    const header = buf.subarray(offset, offset + 512);
    if (header.every((b) => b === 0)) break;
    const name = header.subarray(0, 100).toString("utf8").replace(/\0+$/, "");
    const sizeOct = header.subarray(124, 136).toString("utf8").replace(/\0.*$/, "").trim();
    const size = parseInt(sizeOct || "0", 8);
    const typeFlag = String.fromCharCode(header[156]);
    const dataStart = offset + 512;
    const body = buf.subarray(dataStart, dataStart + size);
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
    const entryName = paxPath || longName || name;
    paxPath = null;
    longName = null;
    const parts = entryName.split("/").filter(Boolean);
    if (parts[0] === "package") parts.shift();
    if (parts.length === 0) continue;
    const outAbs = path.resolve(destRoot, parts.join("/"));
    if (!outAbs.startsWith(path.resolve(destRoot) + path.sep)) throw new Error(`tar 路径越界: ${entryName}`);
    if (typeFlag === "5" || entryName.endsWith("/")) {
      fs.mkdirSync(outAbs, { recursive: true });
    } else if (typeFlag === "0" || typeFlag === "\0") {
      fs.mkdirSync(path.dirname(outAbs), { recursive: true });
      fs.writeFileSync(outAbs, body);
    }
  }
}

function linkOrCopyDir(srcDir, dstDir) {
  fs.mkdirSync(dstDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const s = path.join(srcDir, entry.name);
    const d = path.join(dstDir, entry.name);
    if (entry.isDirectory()) {
      linkOrCopyDir(s, d);
    } else if (entry.isFile()) {
      try {
        fs.linkSync(s, d);
      } catch {
        fs.cpSync(s, d, { dereference: true });
      }
    }
  }
}

function linkNodeModules(srcModules, dstModules) {
  fs.mkdirSync(dstModules, { recursive: true });
  for (const entry of fs.readdirSync(srcModules, { withFileTypes: true })) {
    if (entry.name === ".bin" || entry.name === "@site0" || entry.name.startsWith(".")) continue;
    const s = path.join(srcModules, entry.name);
    const d = path.join(dstModules, entry.name);
    if (entry.isDirectory() && entry.name.startsWith("@")) {
      fs.mkdirSync(d, { recursive: true });
      for (const sub of fs.readdirSync(s, { withFileTypes: true })) {
        if (!sub.name.startsWith(".")) linkOrCopyDir(path.join(s, sub.name), path.join(d, sub.name));
      }
    } else if (entry.isDirectory()) {
      linkOrCopyDir(s, d);
    } else {
      fs.linkSync(s, d);
    }
  }
}

function writeCaseFiles(caseDir, caseKey) {
  fs.mkdirSync(caseDir, { recursive: true });
  fs.writeFileSync(
    path.join(caseDir, "package.json"),
    JSON.stringify({ name: `bench-${caseKey}`, private: true, version: "0.0.0", type: "module" }, null, 2) + "\n",
  );
  fs.writeFileSync(path.join(caseDir, "index.html"), '<!doctype html><html><body><div id="app"></div><script type="module" src="/src/main.ts"></script></body></html>\n');
  fs.mkdirSync(path.join(caseDir, "src"), { recursive: true });
  fs.writeFileSync(
    path.join(caseDir, "vite.config.mjs"),
    [
      'import { defineConfig } from "vite";',
      'import vue from "@vitejs/plugin-vue";',
      "export default defineConfig({",
      "  plugins: [vue()],",
      "  build: { sourcemap: true, outDir: 'dist', emptyOutDir: true, chunkSizeWarningLimit: 3000 },",
      "});",
      "",
    ].join("\n"),
  );

  if (caseKey === "case-a") {
    fs.writeFileSync(
      path.join(caseDir, "src/main.ts"),
      [
        'import { createApp, ref, defineComponent } from "vue";',
        'import { TiLabel, TiInput, installTiCoreI18n } from "@site0/tijs";',
        'import "@site0/tijs/style.css";',
        'installTiCoreI18n("zh-cn");',
        'const App = defineComponent({',
        '  components: { TiLabel, TiInput },',
        '  setup() { const v = ref(""); return { v }; },',
        '  template: `<div><TiLabel /><TiInput v-model="v" /></div>`,',
        "});",
        'createApp(App).mount("#app");',
        "",
      ].join("\n"),
    );
  } else if (caseKey === "case-b") {
    fs.writeFileSync(
      path.join(caseDir, "src/main.ts"),
      [
        'import { createApp, defineComponent, h } from "vue";',
        'import { tiGetComponent, installTiComponents, installTiCoreI18n } from "@site0/tijs";',
        'import "@site0/tijs/style.css";',
        'installTiCoreI18n("zh-cn");',
        "const schema = [",
        '  { comType: "TiLabel", comConf: {} },',
        '  { comType: "TiForm", comConf: {} },',
        '  { comType: "TiInputText", comConf: {} },',
        '  { comType: "TiInputNum", comConf: {} },',
        '  { comType: "TiDroplist", comConf: {} },',
        '  { comType: "TiInputDate", comConf: {} },',
        '  { comType: "TiCheck", comConf: {} },',
        '  { comType: "TiButton", comConf: {} },',
        '  { comType: "TiTable", comConf: {} },',
        '  { comType: "TiPager", comConf: {} },',
        "];",
        "const App = defineComponent({",
        "  setup() {",
        '    return () => h("div", schema.map((item) => {',
        "      const c = tiGetComponent(item.comType);",
        '      return h((c && c.com) || "div", item.comConf);',
        "    }));",
        "  },",
        "});",
        "const app = createApp(App);",
        "installTiComponents(app);",
        'app.mount("#app");',
        "",
      ].join("\n"),
    );
  } else {
    const mode = caseKey === "case-c-site" ? "site" : "admin";
    fs.writeFileSync(
      path.join(caseDir, "src/main.ts"),
      [
        'import { createApp, defineComponent, h } from "vue";',
        'import { tiInitComponents, tiGetComponent } from "@site0/tijs/runtime";',
        'import "@site0/tijs/style.css";',
        "const schema = [",
        '  { comType: "TiLabel", comConf: {} },',
        '  { comType: "TiForm", comConf: {} },',
        '  { comType: "TiInputText", comConf: {} },',
        '  { comType: "TiInputNum", comConf: {} },',
        '  { comType: "TiDroplist", comConf: {} },',
        '  { comType: "TiInputDate", comConf: {} },',
        '  { comType: "TiCheck", comConf: {} },',
        '  { comType: "TiButton", comConf: {} },',
        '  { comType: "TiTable", comConf: {} },',
        '  { comType: "TiPager", comConf: {} },',
        "];",
        "const App = defineComponent({",
        "  setup() {",
        '    return () => h("div", schema.map((item) => {',
        "      const c = tiGetComponent(item.comType);",
        '      return h((c && c.com) || "div", item.comConf);',
        "    }));",
        "  },",
        "});",
        "async function boot() {",
        "  const app = createApp(App);",
        `  await tiInitComponents(app, { mode: "${mode}", lang: "zh-cn" });`,
        '  app.mount("#app");',
        "}",
        "boot();",
        "",
      ].join("\n"),
    );
  }
}

const TRACKED_LIBS = ["leaflet", "prosemirror", "chance", "html2canvas", "lodash", "crypto-js", "sortablejs"];

/** 从 TiJS 自身 dist/*.js.map 提取第三方库的源文件列表、源码字节量与独特字符串字面量指纹池 */
function buildLibFingerprints() {
  const pools = Object.fromEntries(TRACKED_LIBS.map((l) => [l, new Set()]));
  const pkgBytes = {};
  const tijsDist = path.join(repoRoot, "dist");
  for (const f of fs.readdirSync(tijsDist)) {
    if (!f.endsWith(".js.map")) continue;
    const map = JSON.parse(fs.readFileSync(path.join(tijsDist, f), "utf8"));
    const sources = map.sources || [];
    const contents = map.sourcesContent || [];
    sources.forEach((s, i) => {
      const norm = s.split("\\").join("/");
      const c = contents[i];
      if (!c || !norm.includes("node_modules/")) return;
      const after = norm.split("node_modules/").pop();
      const segs = after.split("/");
      const pkg = segs[0].startsWith("@") ? segs.slice(0, 2).join("/") : segs[0];
      pkgBytes[pkg] = (pkgBytes[pkg] || 0) + Buffer.byteLength(c, "utf8");
      for (const lib of TRACKED_LIBS) {
        const matched = lib === "prosemirror"
          ? pkg.startsWith("prosemirror-")
          : lib === "leaflet" ? pkg === "leaflet"
          : pkg === lib;
        if (matched) {
          const re = /["']([A-Za-z0-9 _.,:;!?()/=+@-]{32,90})["']/g;
          for (const m of c.matchAll(re)) {
            const lit = m[1];
            if (!lit.includes(" ") || lit.startsWith("Cannot find")) continue;
            pools[lib].add(lit);
          }
        }
      }
    });
  }
  const out = {};
  for (const lib of TRACKED_LIBS) {
    // 按长度降序优先取长且具体的字面量，限制最多 80 条
    out[lib] = [...pools[lib]].sort((a, b) => b.length - a.length).slice(0, 80);
  }
  return { pools: out, pkgSourceBytes: pkgBytes };
}

function analyzeDist(distDir, wave1Groups = []) {
  const assetsDir = path.join(distDir, "assets");
  const html = fs.readFileSync(path.join(distDir, "index.html"), "utf8");
  const entryRel = [];
  for (const m of html.matchAll(/<script[^>]+src=["']([^"']+\.js)["']/g)) {
    entryRel.push(m[1].replace(/^\//, ""));
  }
  for (const m of html.matchAll(/<link[^>]+rel=["']modulepreload["'][^>]+href=["']([^"']+\.js)["']/g)) {
    entryRel.push(m[1].replace(/^\//, ""));
  }
  // 兼容 href 在 rel 前面的写法
  for (const m of html.matchAll(/<link[^>]+href=["']([^"']+\.js)["'][^>]*rel=["']modulepreload["']/g)) {
    entryRel.push(m[1].replace(/^\//, ""));
  }

  const files = new Map();
  for (const f of fs.readdirSync(assetsDir)) {
    if (!f.endsWith(".js")) continue;
    const rel = `assets/${f}`;
    const raw = fs.readFileSync(path.join(assetsDir, f));
    const mapPath = path.join(assetsDir, f + ".map");
    let sources = [];
    let sourcesContent = [];
    if (fs.existsSync(mapPath)) {
      try {
        const map = JSON.parse(fs.readFileSync(mapPath, "utf8"));
        sources = map.sources || [];
        sourcesContent = map.sourcesContent || [];
      } catch {}
    }
    files.set(rel, { raw, size: raw.length, gzip: zlib.gzipSync(raw, { level: 6 }).length, sources, sourcesContent });
  }

  const staticImportRe = /(?:^|[;\n])\s*import\s*(?:[\s\S]*?from\s*)?["']([^"']+\.js)["']/g;
  function collectStaticClosure(startRels) {
    const out = new Set();
    const queue = startRels.map((r) => (r.startsWith("assets/") ? r : `assets/${path.basename(r)}`));
    while (queue.length) {
      const cur = queue.shift();
      if (out.has(cur) || !files.has(cur)) continue;
      out.add(cur);
      const text = files.get(cur).raw.toString("utf8");
      for (const m of text.matchAll(staticImportRe)) {
        const spec = m[1];
        const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(cur), spec));
        if (files.has(resolved) && !out.has(resolved)) queue.push(resolved);
      }
    }
    return out;
  }
  const sync = collectStaticClosure(entryRel);

  let syncBytes = 0;
  let syncGzip = 0;
  let allBytes = 0;
  let allGzip = 0;
  const syncFiles = [];
  const asyncOnlyFiles = [];
  const allFiles = [];

  for (const [rel, info] of files.entries()) {
    allBytes += info.size;
    allGzip += info.gzip;
    const entry = { file: rel, kb: +(info.size / 1000).toFixed(2), gzipKb: +(info.gzip / 1000).toFixed(2) };
    allFiles.push(entry);
    if (sync.has(rel)) {
      syncBytes += info.size;
      syncGzip += info.gzip;
      syncFiles.push(entry);
    } else {
      asyncOnlyFiles.push(entry);
    }
  }

  const { pools } = analyzeDist._fingerprints;
  const libHits = {};
  for (const lib of TRACKED_LIBS) {
    const hitSamples = [];
    const combinedSyncText = [...sync].map((rel) => files.get(rel).raw.toString("utf8")).join(" ");
    for (const lit of pools[lib]) {
      if (combinedSyncText.includes(lit)) hitSamples.push(lit);
      if (hitSamples.length >= 3) break;
    }
    libHits[lib] = {
      presentInSync: hitSamples.length > 0,
      sampleFingerprints: hitSamples.slice(0, 2),
    };
  }

  const result = {
    syncUnionKb: +(syncBytes / 1000).toFixed(2),
    syncUnionGzipKb: +(syncGzip / 1000).toFixed(2),
    totalJsKb: +(allBytes / 1000).toFixed(2),
    totalJsGzipKb: +(allGzip / 1000).toFixed(2),
    syncChunkCount: sync.size,
    totalJsCount: files.size,
    syncFiles: syncFiles.sort((a, b) => b.kb - a.kb),
    asyncOnlyFiles: asyncOnlyFiles.sort((a, b) => b.kb - a.kb),
    libHitsInSync: libHits,
  };

  if (wave1Groups.length) {
    const normSrc = (s) => s.split("\\").join("/");
    const wave1ChunkStarts = [];
    for (const [rel, info] of files.entries()) {
      if (info.sources.some((s) => wave1Groups.some((g) => normSrc(s).endsWith(`/runtime/groups/${g}.js`)))) {
        wave1ChunkStarts.push(rel);
      }
    }
    const wave1Dyn = collectStaticClosure(wave1ChunkStarts);
    const beforeMount = new Set([...sync, ...wave1Dyn]);
    let bmBytes = 0;
    let bmGzip = 0;
    let bmVueCount = 0;
    let allVueCount = 0;
    const bmTextParts = [];
    const allSources = new Set();
    for (const [rel, info] of files.entries()) {
      const vueSources = info.sources.map(normSrc).filter((s) => s.endsWith(".vue"));
      for (const s of vueSources) allSources.add(s);
      if (beforeMount.has(rel)) {
        bmBytes += info.size;
        bmGzip += info.gzip;
        bmTextParts.push(info.raw.toString("utf8"));
      }
    }
    const bmSourceSet = new Set();
    for (const rel of beforeMount) {
      for (const s of files.get(rel).sources.map(normSrc)) {
        bmSourceSet.add(s);
        if (s.endsWith(".vue")) bmVueCount++;
      }
    }
    allVueCount = [...allSources].filter((s) => s.endsWith(".vue")).length;
    const bmText = bmTextParts.join(" ");
    const libHitsBeforeMount = {};
    for (const lib of TRACKED_LIBS) {
      const hits = [];
      for (const lit of pools[lib]) {
        if (bmText.includes(lit)) hits.push(lit);
        if (hits.length >= 3) break;
      }
      libHitsBeforeMount[lib] = { present: hits.length > 0, sampleFingerprints: hits.slice(0, 2) };
    }
    result.beforeMount = {
      wave1Groups,
      wave1ChunkCount: wave1ChunkStarts.length,
      chunkCount: beforeMount.size,
      kb: +(bmBytes / 1000).toFixed(2),
      gzipKb: +(bmGzip / 1000).toFixed(2),
      vueSfcSourceCountInBeforeMount: bmVueCount,
      vueSfcSourceCountTotal: allVueCount,
      heavyModuleSourcesInBeforeMount: [...bmSourceSet].filter((s) =>
        /TiLbsMap\.vue|TiEditRichProse\.vue|TiCodeEditor.*\.vue|node_modules\/(leaflet|prosemirror)/.test(s)
      ),
      libHitsBeforeMount,
    };
  }

  return result;
}

function main() {
  if (!fs.existsSync(path.join(repoRoot, "dist", "tijs.es.js"))) {
    throw new Error("dist/tijs.es.js 不存在，请先运行 npm run build");
  }
  removeDirSafe(outDir);
  const packDir = path.join(outDir, "pack");
  fs.mkdirSync(packDir, { recursive: true });

  const tgzBefore = fs.readdirSync(repoRoot).filter((f) => f.endsWith(".tgz"));
  const packRes = run(process.execPath, [npmCli, "pack", "--pack-destination", packDir, "--ignore-scripts", "--json"], repoRoot);
  if (packRes.code !== 0) throw new Error(`npm pack 失败: ${packRes.stderr}`);
  const packInfo = JSON.parse(packRes.stdout.slice(packRes.stdout.indexOf("[")))[0];
  const tgzPath = path.isAbsolute(packInfo.filename) ? packInfo.filename : path.join(packDir, packInfo.filename);
  const tgzAfter = fs.readdirSync(repoRoot).filter((f) => f.endsWith(".tgz"));
  if (JSON.stringify(tgzBefore) !== JSON.stringify(tgzAfter)) throw new Error("仓库根残留了 .tgz 文件");

  const pkgVersion = JSON.parse(fs.readFileSync(path.join(repoRoot, "package.json"), "utf8")).version;
  const gitSha = run("git", ["rev-parse", "HEAD"], repoRoot).stdout.trim();
  const viteBin = path.join(repoRoot, "node_modules", "vite", "bin", "vite.js");

  const fps = buildLibFingerprints();
  analyzeDist._fingerprints = fps;
  const caseSpecs = [
    { key: "case-a", groups: [] },
    { key: "case-b", groups: [] },
    { key: "case-c-site", groups: ["basic", "layout", "html-content"] },
    {
      key: "case-d-admin",
      groups: ["basic", "layout", "form-core", "form-date", "form-select", "upload", "filter", "data-table"],
    },
  ];
  const cases = {};
  for (const spec of caseSpecs) {
    const caseKey = spec.key;
    const caseDir = path.join(outDir, caseKey);
    writeCaseFiles(caseDir, caseKey);
    const nmDir = path.join(caseDir, "node_modules");
    linkNodeModules(path.join(repoRoot, "node_modules"), nmDir);
    extractTarGzToPackageDir(tgzPath, path.join(nmDir, "@site0", "tijs"));

    const t0 = Date.now();
    const buildRes = run(process.execPath, [viteBin, "build"], caseDir);
    const elapsedSec = +((Date.now() - t0) / 1000).toFixed(1);
    fs.writeFileSync(path.join(outDir, `${caseKey}-build.log`), buildRes.stdout + "\n" + buildRes.stderr, "utf8");
    const combined = buildRes.stdout + buildRes.stderr;
    if (buildRes.code !== 0) {
      throw new Error(`${caseKey} vite build 失败（见 ${caseKey}-build.log）:\n${combined.slice(-3000)}`);
    }
    const distInfo = analyzeDist(path.join(caseDir, "dist"), spec.groups);
    cases[caseKey] = {
      buildRc: buildRes.code,
      elapsedSec,
      hasChunkWarning: combined.includes("Some chunks are larger than"),
      ...distInfo,
    };
    const bmText = distInfo.beforeMount
      ? ` beforeMount=${distInfo.beforeMount.kb}KB(gz ${distInfo.beforeMount.gzipKb}KB, vueSFC ${distInfo.beforeMount.vueSfcSourceCountInBeforeMount}/${distInfo.beforeMount.vueSfcSourceCountTotal})`
      : "";
    console.log(
      `[${caseKey}] rc=0 warn=${cases[caseKey].hasChunkWarning} sync=${distInfo.syncUnionKb}KB(gz ${distInfo.syncUnionGzipKb}KB)${bmText} totalJs=${distInfo.totalJsKb}KB(gz ${distInfo.totalJsGzipKb}KB) t=${elapsedSec}s`,
    );
    console.log(`  libHitsInSync: ${JSON.stringify(distInfo.libHitsInSync)}`);
  }

  const report = {
    label,
    generatedAt: new Date().toISOString(),
    tijsVersion: pkgVersion,
    gitSha,
    tarball: { file: path.basename(tgzPath), sizeBytes: packInfo.size, entryCount: packInfo.entryCount },
    cases,
    tijsDistThirdPartySourceKb: Object.fromEntries(Object.entries(fps.pkgSourceBytes).map(([k, v]) => [k, +(v / 1000).toFixed(2)]).sort((a, b) => b[1] - a[1])),
  };
  const reportPath = path.join(outDir, `${label}-result.json`);
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n", "utf8");
  console.log(`report saved: ${reportPath}`);
}

main();
