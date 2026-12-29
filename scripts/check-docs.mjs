#!/usr/bin/env node
// TiJS doc/reference 参考手册一致性与反向现扫检查（仅 Node 内置模块，零新增依赖）。
// 用法：
//   node scripts/check-docs.mjs [--root <仓库根目录>] [--walnut-root <ti-walnut 仓库根目录>]
//   node scripts/check-docs.mjs <仓库根目录>   # 位置参数等价于 --root
// 环境变量：
//   TIJS_WALNUT_ROOT                       指定 ti-walnut 根目录（同 --walnut-root）
//   TIJS_DOCS_CHECK_NO_AUTODETECT=1         关闭相邻 ti-walnut 自动探测（用于模拟 CI 无跨库检出的环境）

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FM_REQUIRED_KEYS = ["keywords", "status", "title"];
const VALID_STATUS = new Set(["draft", "done", "deprecated"]);
const INDEX_EXCLUDED = new Set(["INDEX.md", "SOURCEMAP.md"]);
const DEPRECATED_COM_KEYS = new Set(["TiFilter", "TiComboFilter", "TiFilterBar"]);
const COMP_ALL_FILES = [
  "src/lib/action/all-actions.ts",
  "src/lib/edit/all-edit.ts",
  "src/lib/input/all-input.ts",
  "src/lib/shelf/all-shelf.ts",
  "src/lib/tile/all-tiles.ts",
  "src/lib/view/all-views.ts",
];

function parseArgs(argv) {
  let root = null;
  let walnutRoot = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--root") {
      root = argv[++i];
      if (!root) throw new Error("--root 缺少路径参数");
    } else if (a === "--walnut-root") {
      walnutRoot = argv[++i];
      if (!walnutRoot) throw new Error("--walnut-root 缺少路径参数");
    } else if (a === "--help" || a === "-h") {
      process.stdout.write("Usage: node scripts/check-docs.mjs [--root <dir>] [--walnut-root <dir>]\n");
      process.exit(0);
    } else if (a.startsWith("--")) {
      throw new Error(`未知参数: ${a}`);
    } else if (!root) {
      root = a;
    } else {
      throw new Error(`多余的位置参数: ${a}`);
    }
  }
  return {
    root: path.resolve(root || process.env.TIJS_DOCS_ROOT || DEFAULT_ROOT),
    walnutRoot: walnutRoot || process.env.TIJS_WALNUT_ROOT || null,
  };
}

function posix(p) {
  return p.split(path.sep).join("/");
}

function walkMarkdown(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walkMarkdown(full));
    else if (e.isFile() && e.name.endsWith(".md")) out.push(full);
  }
  return out;
}

function walkFiles(dir, predicate) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walkFiles(full, predicate));
    else if (e.isFile() && predicate(e.name)) out.push(full);
  }
  return out;
}

function unquote(s) {
  const t = s.trim();
  if (t.length >= 2 && ((t[0] === '"' && t[t.length - 1] === '"') || (t[0] === "'" && t[t.length - 1] === "'"))) {
    return t.slice(1, -1);
  }
  return t;
}

function splitInlineArray(inner) {
  const items = [];
  let cur = "";
  let quote = null;
  let esc = false;
  for (const ch of inner) {
    if (quote) {
      cur += ch;
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
    } else if (ch === ",") {
      items.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur.trim() !== "" || inner.trim() !== "") items.push(cur.trim());
  return items.map(unquote);
}

function stripScalarComment(v) {
  let quote = null;
  for (let i = 0; i < v.length; i++) {
    const ch = v[i];
    if (quote) {
      if (ch === quote && v[i - 1] !== "\\") quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === "#" && (i === 0 || /\s/.test(v[i - 1]))) {
      return v.slice(0, i).trim();
    }
  }
  return v.trim();
}

function parseFrontMatter(lines, report) {
  const relFm = { meta: {}, lineOf: {}, endLine: 0 };
  if (lines[0] !== "---") {
    report(1, "FM_MISSING", "首行必须是 YAML front-matter 起始 ---");
    return relFm;
  }
  let end = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i] === "---") {
      end = i;
      break;
    }
  }
  if (end < 0) {
    report(1, "FM_UNCLOSED", "front-matter 缺少闭合 --- 行");
    return relFm;
  }
  relFm.endLine = end + 1;
  for (let i = 1; i < end; i++) {
    const raw = lines[i];
    if (!raw.trim()) continue;
    const m = raw.match(/^([A-Za-z_][A-Za-z0-9_-]*):(?:[ \t]+(.*))?$/);
    if (!m) {
      report(i + 1, "FM_SYNTAX", `无法解析 front-matter 行：${raw}`);
      continue;
    }
    const key = m[1];
    const valRaw = m[2] !== undefined ? m[2] : "";
    if (Object.prototype.hasOwnProperty.call(relFm.meta, key)) {
      report(i + 1, "FM_DUPLICATE_KEY", `front-matter 字段重复：${key}`);
      continue;
    }
    relFm.lineOf[key] = i + 1;
    if (key === "keywords" && valRaw.trim() === "") {
      const arr = [];
      let j = i + 1;
      while (j < end && /^\s+-\s+/.test(lines[j])) {
        const item = lines[j].replace(/^\s+-\s+/, "");
        const clean = unquote(stripScalarComment(item));
        arr.push(clean);
        j++;
      }
      relFm.meta[key] = arr;
      i = j - 1;
      continue;
    }
    if (valRaw.trim().startsWith("[")) {
      const v = valRaw.trim();
      if (!v.endsWith("]")) {
        report(i + 1, "FM_ARRAY_SYNTAX", `行内数组未以 ] 闭合：${valRaw}`);
        relFm.meta[key] = [];
      } else {
        relFm.meta[key] = splitInlineArray(v.slice(1, -1));
      }
    } else {
      relFm.meta[key] = unquote(stripScalarComment(valRaw));
    }
  }
  return relFm;
}

// 将代码围栏整块及行内代码替换为空格（保留 \n 与原字符长度），保证后续匹配索引对应原始行号。
function maskCode(text) {
  const chars = text.split("");
  const lines = text.split("\n");
  const offsets = [];
  let off = 0;
  for (const l of lines) {
    offsets.push(off);
    off += l.length + 1;
  }
  const fenceErrors = [];
  let inFence = false;
  let fenceStart = 0;
  let fenceChar = "";
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const m = l.match(/^\s*(`{3,}|~{3,})(.*)$/);
    if (!inFence && m) {
      inFence = true;
      fenceStart = i;
      fenceChar = m[1][0];
      for (let k = offsets[i]; k < offsets[i] + l.length; k++) chars[k] = " ";
    } else if (inFence && new RegExp(`^\\s*${fenceChar}{3,}\\s*$`).test(l)) {
      for (let k = offsets[i]; k < offsets[i] + l.length; k++) chars[k] = " ";
      inFence = false;
    } else if (inFence) {
      for (let k = offsets[i]; k < offsets[i] + l.length; k++) chars[k] = " ";
    }
  }
  let maskedBlocks = chars.join("");
  if (inFence) {
    fenceErrors.push({ line: fenceStart + 1, msg: "代码围栏未闭合" });
  }
  // 行内代码掩码副本
  const maskedAll = maskedBlocks.replace(/`[^`\n]*`/g, (s) => " ".repeat(s.length));
  return { maskedBlocks, maskedAll, fenceErrors };
}

function lineIndexAt(text, index) {
  let n = 1;
  for (let i = 0; i < index && i < text.length; i++) if (text[i] === "\n") n++;
  return n;
}

function getExtInfo(textLf, maskedBlocks) {
  const lines = maskedBlocks.split("\n");
  let start = -1;
  for (let i = 0; i < lines.length; i++) {
    if (/^##\s+延伸阅读\s*$/.test(lines[i])) {
      start = i;
      break;
    }
  }
  if (start < 0) return { found: false, line: 0, srcTokens: [], tokens: [] };
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (/^##\s+/.test(lines[i])) {
      end = i;
      break;
    }
  }
  const originalLines = textLf.split("\n").slice(start + 1, end);
  const sub = originalLines.join("\n");
  const tokens = [...sub.matchAll(/`([^`\n]+)`/g)].map((m) => m[1].trim());
  return {
    found: true,
    line: start + 1,
    tokens,
    srcTokens: tokens.filter((t) => t.startsWith("src/")),
  };
}

function extractReadmeLinks(readmeAbs, refDir, rootAbs) {
  const out = new Set();
  if (!fs.existsSync(readmeAbs)) return out;
  const text = fs.readFileSync(readmeAbs, "utf8").replace(/\r\n/g, "\n");
  const { maskedAll } = maskCode(text);
  for (const m of maskedAll.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
    let href = m[1].trim();
    if (href.startsWith("<")) {
      const close = href.indexOf(">");
      if (close <= 0) continue;
      href = href.slice(1, close);
    } else {
      href = href.split(/\s+/)[0];
    }
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|\/|#)/i.test(href) || !href) continue;
    let clean = href.split("#")[0];
    try {
      clean = decodeURIComponent(clean);
    } catch {
      // 保留原始路径
    }
    if (!clean.endsWith(".md")) continue;
    const abs = path.resolve(path.dirname(readmeAbs), clean);
    out.add(posix(path.relative(refDir, abs)));
  }
  return out;
}

function isWithin(childAbs, parentAbs) {
  const rel = path.relative(parentAbs, childAbs);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

function resolveWalnutRefDir(rootAbs, explicitWalnut, report) {
  if (explicitWalnut) {
    const dir = path.resolve(explicitWalnut, "doc", "reference");
    if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
      report("CROSS_WALNUT_ROOT_INVALID", `显式指定的 ti-walnut 参考目录不存在：${dir}`);
      return { dir: null, checked: false };
    }
    return { dir, checked: true };
  }
  if (process.env.TIJS_DOCS_CHECK_NO_AUTODETECT === "1") {
    return { dir: null, checked: false };
  }
  let cur = rootAbs;
  while (true) {
    const candidates = [
      path.join(cur, ".tmp", "doc-integration", "ti-walnut", "doc", "reference"),
      path.join(cur, "ti-walnut", "doc", "reference"),
    ];
    for (const c of candidates) {
      if (fs.existsSync(c) && fs.statSync(c).isDirectory()) return { dir: c, checked: true };
    }
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  return { dir: null, checked: false };
}

function parseCompAllFile(text) {
  // 去除整行 // 注释与块注释，避免注释里的 key/import 被误扫
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const imports = new Map();
  const impRe = /import\s+(?:type\s+)?\{([\s\S]*?)\}\s*from\s*["']([^"']+)["']/g;
  let im;
  while ((im = impRe.exec(clean)) !== null) {
    const names = im[1].split(",").map((s) => s.trim()).filter(Boolean);
    const spec = im[2];
    for (const rawName of names) {
      const parts = rawName.split(/\s+as\s+/);
      const local = (parts[1] || parts[0]).trim();
      imports.set(local, spec);
    }
  }
  const dm = clean.match(/export\s+default\s*\{([\s\S]*?)\}\s*(?:as\s+TiComSet)?/);
  if (!dm) return { error: "缺少 export default { ... } 组件集对象", entries: [] };
  const entries = [];
  const body = dm[1];
  const entryRe = /([A-Za-z_$][\w$]*)\s*:\s*([A-Za-z_$][\w$]*)/g;
  let em;
  while ((em = entryRe.exec(body)) !== null) {
    entries.push({ key: em[1], infoVar: em[2], offset: dm.index });
  }
  return { entries, imports, error: null };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const rootAbs = args.root;
  const refDir = path.join(rootAbs, "doc", "reference");
  if (!fs.existsSync(refDir) || !fs.statSync(refDir).isDirectory()) {
    process.stderr.write(`文档检查配置错误：找不到参考目录 ${refDir}\n`);
    process.exit(2);
  }

  const errors = [];
  const reportAt = (fileAbs, line, code, msg) => {
    const rel = posix(path.relative(rootAbs, fileAbs));
    errors.push(`${rel}:${line} [${code}] ${msg}`);
  };
  const reportGlobal = (code, msg) => errors.push(`doc/reference:${1} [${code}] ${msg}`);

  const mdFiles = walkMarkdown(refDir);
  const mdRelSet = new Set(mdFiles.map((f) => posix(path.relative(refDir, f))));
  const statusCount = { done: 0, draft: 0, deprecated: 0 };
  const fmByRel = new Map();
  const extByRel = new Map();
  const crossRefs = [];

  // walnut 存在性根先解析（显式指定无效会立刻报错并继续跑格式检查，最终统一非零退出）
  const walnut = resolveWalnutRefDir(rootAbs, args.walnutRoot, (code, msg) => reportGlobal(code, msg));

  for (const fileAbs of mdFiles) {
    const rel = posix(path.relative(refDir, fileAbs));
    const fileRelDisplay = posix(path.relative(rootAbs, fileAbs));
    const report = (line, code, msg) => reportAt(fileAbs, line, code, msg);
    const textLf = fs.readFileSync(fileAbs, "utf8").replace(/\r\n/g, "\n");
    const lines = textLf.split("\n");
    const { maskedBlocks, maskedAll, fenceErrors } = maskCode(textLf);
    for (const fe of fenceErrors) report(fe.line, "FENCE_UNCLOSED", fe.msg);

    // 代码块语言标注检查（按原始行扫描开启围栏，闭合围栏 info 为空不误判）
    let inFence = false;
    let fenceCh = "";
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^\s*(`{3,}|~{3,})(.*)$/);
      if (!inFence && m) {
        inFence = true;
        fenceCh = m[1][0];
        if (!m[2].trim()) report(i + 1, "FENCE_NO_LANG", "代码围栏缺少语言标注（如 ```ts / ```xml / ```json）");
      } else if (inFence && new RegExp(`^\\s*${fenceCh}{3,}\\s*$`).test(lines[i])) {
        inFence = false;
      }
    }

    const fmInfo = parseFrontMatter(lines, report);
    const fm = fmInfo.meta;
    const keys = Object.keys(fm).sort();
    if (keys.join(",") !== FM_REQUIRED_KEYS.join(",")) {
      report(1, "FM_KEYS", `front-matter 只应包含 title/keywords/status 三个字段，实际：${keys.join(", ")}`);
    }
    const titleLine = fmInfo.lineOf.title || 1;
    if (typeof fm.title !== "string" || !fm.title.trim()) {
      report(titleLine, "FM_TITLE", "front-matter title 必须是非空字符串");
    }
    const kwLine = fmInfo.lineOf.keywords || 1;
    if (!Array.isArray(fm.keywords)) {
      report(kwLine, "FM_KEYWORDS_TYPE", `keywords 必须是数组，实际：${JSON.stringify(fm.keywords)}`);
    } else {
      const kws = fm.keywords;
      if (kws.length < 5 || kws.length > 12) {
        report(kwLine, "FM_KEYWORDS_COUNT", `keywords 期望 5~12 个，实际 ${kws.length} 个（[${kws.join(", ")}]）`);
      }
      if (kws.some((k) => typeof k !== "string" || !k.trim())) {
        report(kwLine, "FM_KEYWORDS_EMPTY", `keywords 含空字符串或非字符串项：${JSON.stringify(kws)}`);
      }
      if (new Set(kws).size !== kws.length) {
        report(kwLine, "FM_KEYWORDS_DUP", `keywords 含重复项（期望互不重复）：${JSON.stringify(kws)}`);
      }
      if (kws.some((k) => typeof k === "string" && k.includes(","))) {
        report(kwLine, "FM_KEYWORDS_COMMA", `单个 keyword 不能含逗号（INDEX 以 ", " 连接照抄）：${JSON.stringify(kws)}`);
      }
    }
    const statusLine = fmInfo.lineOf.status || 1;
    if (typeof fm.status !== "string" || !VALID_STATUS.has(fm.status)) {
      report(statusLine, "FM_STATUS", `status 期望 draft | done | deprecated，实际 ${JSON.stringify(fm.status)}`);
    } else {
      statusCount[fm.status] += 1;
    }

    fmByRel.set(rel, {
      title: typeof fm.title === "string" ? fm.title : "",
      keywords: Array.isArray(fm.keywords) ? fm.keywords : [],
      status: fm.status,
    });

    // H1 检查（正文代码掩码后恰 1 个一级标题）
    const maskedLines = maskedAll.split("\n");
    const h1Lines = [];
    for (let i = fmInfo.endLine; i < maskedLines.length; i++) {
      if (/^#\s+\S/.test(maskedLines[i])) h1Lines.push(i + 1);
    }
    if (h1Lines.length !== 1) {
      report(h1Lines[0] || fmInfo.endLine || 1, "H1_COUNT", `正文期望恰 1 个 H1（# ...），实际 ${h1Lines.length} 个（行号：${h1Lines.join(",") || "无"}）`);
    }

    const ext = getExtInfo(textLf, maskedBlocks);
    extByRel.set(rel, ext);

    // 相对 Markdown 链接与跨库链接规则（在代码掩码文本上匹配，行号精确）
    const linkRe = /\[[^\]]*\]\(([^)]+)\)/g;
    let lm;
    while ((lm = linkRe.exec(maskedAll)) !== null) {
      const rawHref = lm[1].trim();
      const lineNo = lineIndexAt(maskedAll, lm.index);
      let href = rawHref;
      if (href.startsWith("<")) {
        const close = href.indexOf(">");
        if (close > 0) href = href.slice(1, close);
      } else {
        href = href.split(/\s+/)[0];
      }
      if (/^https?:\/\//i.test(href) || /^(?:mailto:|tel:|data:)/i.test(href)) continue;
      if (href.includes("ti-walnut")) {
        report(lineNo, "CROSS_MD_LINK", `引用 ti-walnut 文档不得使用 Markdown 链接（${rawHref}），应写纯文本反引号路径 \`ti-walnut/doc/reference/...\``);
        continue;
      }
      if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith("//") || href.startsWith("/") || href.startsWith("#") || !href) continue;
      let target = href.split("#")[0];
      if (!target) continue;
      try {
        target = decodeURIComponent(target);
      } catch {
        // 保留原始串
      }
      const targetAbs = path.resolve(path.dirname(fileAbs), target);
      if (!isWithin(targetAbs, rootAbs)) {
        report(lineNo, "LINK_OUTSIDE_REPO", `Markdown 链接越出当前仓库根（跨仓库引用请用反引号纯文本路径）：${rawHref}`);
      } else if (!fs.existsSync(targetAbs)) {
        report(lineNo, "MD_LINK_DEAD", `相对 Markdown 链接死链：${rawHref}（解析目标 ${posix(path.relative(rootAbs, targetAbs))} 不存在）`);
      }
    }

    // 跨库纯文本反引号路径格式检查（fenced code 内不查，行内代码反引号保留）
    const btRe = /(?<![`])(`+)(?!`)([^\n]*?)(?<!`)\1(?!`)/g;
    let bm;
    while ((bm = btRe.exec(maskedBlocks)) !== null) {
      const token = bm[2].trim().replace(/^`+|`+$/g, "");
      if (!token.includes("ti-walnut/")) continue;
      if (token.includes("<") || token.includes(">") || token.includes("*") || token.includes("...")) continue; // 规范里的模板/反例占位
      const lineNo = lineIndexAt(maskedBlocks, bm.index);
      const valid =
        /^ti-walnut\/doc\/reference\/[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*\.md$/.test(token) &&
        !token.split("/").some((seg) => seg === "." || seg === "..") &&
        !/\s/.test(token);
      if (!valid) {
        report(lineNo, "CROSS_PATH_FORMAT", `跨库纯文本路径格式错误：\`${token}\`；期望 \`ti-walnut/doc/reference/<相对路径>.md\`（不带 ./ 或 ../，不用 Markdown 链接）`);
      } else {
        crossRefs.push({ token, fileRelDisplay, lineNo, fileAbs });
      }
    }
  }

  // INDEX 双向覆盖、标题与关键词照抄
  const indexPath = path.join(refDir, "INDEX.md");
  if (!fs.existsSync(indexPath)) {
    reportGlobal("INDEX_MISSING", "缺少 doc/reference/INDEX.md");
  } else {
    const idxText = fs.readFileSync(indexPath, "utf8").replace(/\r\n/g, "\n");
    const idxLines = idxText.split("\n");
    const rowsByPath = new Map();
    let section = null;
    idxLines.forEach((line, idx) => {
      const n = idx + 1;
      const h2 = line.match(/^##\s+(.+)$/);
      if (h2) section = h2[1].trim();
      if (/^\s*-\s+/.test(line)) {
        const m = line.trimEnd().match(/^- `([^`]+\.md)` — (.*?) — 模块：(.*?) — 关键词：(.*)$/);
        if (!m) {
          reportAt(indexPath, n, "INDEX_ROW_FORMAT", `INDEX 行格式不符 \`- \`路径.md\` — 标题 — 模块：源码模块 — 关键词：关键词\`：${line}`);
          return;
        }
        const [, relPath, title, mod, kwText] = m;
        if (!section) {
          reportAt(indexPath, n, "INDEX_NO_SECTION", `INDEX 条目未归属任何 ## 分区小节：${relPath}`);
        }
        const kws = kwText === "" ? [] : kwText.split(",").map((s) => s.trim());
        if (!rowsByPath.has(relPath)) rowsByPath.set(relPath, []);
        rowsByPath.get(relPath).push({ line: n, title, mod: mod.trim(), kws, rawKws: kwText });
      }
    });

    const expectedIndexPaths = [...mdRelSet].filter((r) => !INDEX_EXCLUDED.has(r)).sort();
    const expectedSet = new Set(expectedIndexPaths);
    for (const rel of expectedIndexPaths) {
      const rows = rowsByPath.get(rel) || [];
      if (rows.length === 0) {
        reportAt(indexPath, 1, "INDEX_MISSING_ENTRY", `INDEX 漏登条目 \`${rel}\`（期望恰 1 行，实际 0 行；反向覆盖失败）`);
      } else if (rows.length > 1) {
        reportAt(indexPath, rows[1].line, "INDEX_DUPLICATE_ENTRY", `INDEX 路径 \`${rel}\` 重复登记（期望 1 行，实际 ${rows.length} 行，首次在第 ${rows[0].line} 行）`);
      }
    }
    for (const [relPath, rows] of rowsByPath) {
      for (const r of rows) {
        if (!expectedSet.has(relPath)) {
          reportAt(indexPath, r.line, "INDEX_EXTRA_ENTRY", `INDEX 登记了不存在或不应收录的路径 \`${relPath}\`（文件存在=${mdRelSet.has(relPath)}）`);
          continue;
        }
        const fm = fmByRel.get(relPath);
        if (r.title !== fm.title) {
          reportAt(indexPath, r.line, "INDEX_TITLE_MISMATCH", `\`${relPath}\` 标题列未照抄 front-matter title：期望 ${JSON.stringify(fm.title)}，实际 ${JSON.stringify(r.title)}`);
        }
        const kwSame = r.kws.length === fm.keywords.length && r.kws.every((k, i) => k === fm.keywords[i]);
        if (!kwSame) {
          reportAt(indexPath, r.line, "INDEX_KEYWORDS_MISMATCH", `\`${relPath}\` 关键词列未照抄 front-matter keywords：期望 "${fm.keywords.join(", ")}"，实际 "${r.rawKws}"`);
        }
        if (!r.mod) {
          reportAt(indexPath, r.line, "INDEX_MODULE_EMPTY", `\`${relPath}\` 模块列不能为空`);
        }
      }
    }
  }

  // SOURCEMAP 格式、左列源码路径存在（支持同格相对简写）、右列文档链接与回链覆盖
  const smPath = path.join(refDir, "SOURCEMAP.md");
  const smLinkedDocs = new Set();
  if (!fs.existsSync(smPath)) {
    reportGlobal("SM_MISSING", "缺少 doc/reference/SOURCEMAP.md");
  } else {
    const smText = fs.readFileSync(smPath, "utf8").replace(/\r\n/g, "\n");
    const smLines = smText.split("\n");
    const seenRowSig = new Map();
    smLines.forEach((line, idx) => {
      const n = idx + 1;
      if (!line.trim().startsWith("|")) return;
      if (/^\|\s*源码路径\s*\|\s*文档\s*\|/.test(line) || /^\|[\s\-|:]+\|?$/.test(line) || /^\|[\s-]+\|[\s-]+\|$/.test(line)) return;
      const cells = line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
      if (cells.length !== 2) {
        reportAt(smPath, n, "SM_ROW_FORMAT", `SOURCEMAP 表格行应为两列「源码路径 | 文档」，实际解析出 ${cells.length} 列：${line}`);
        return;
      }
      const toks = [...cells[0].matchAll(/`([^`]+)`/g)].map((m) => m[1].trim());
      if (toks.length === 0) {
        reportAt(smPath, n, "SM_SRC_EMPTY", `SOURCEMAP 左列缺少反引号源码路径：${line}`);
      }
      let lastDir = rootAbs;
      for (const t of toks) {
        let found = null;
        const candidates = [];
        let d = lastDir;
        while (isWithin(d, rootAbs)) {
          candidates.push(path.resolve(d, t));
          if (d === rootAbs) break;
          d = path.dirname(d);
        }
        for (const c of candidates) {
          if (isWithin(c, rootAbs) && fs.existsSync(c)) {
            found = c;
            break;
          }
        }
        if (!found) {
          reportAt(smPath, n, "SM_SRC_NOT_FOUND", `SOURCEMAP 左列路径不存在（含同格简写解析失败）：\`${t}\`（前一路径基准目录 ${posix(path.relative(rootAbs, lastDir)) || "."}）`);
        } else {
          try {
            lastDir = fs.statSync(found).isDirectory() ? found : path.dirname(found);
          } catch {
            lastDir = path.dirname(found);
          }
        }
      }
      const docHrefs = [...cells[1].matchAll(/\]\(([^)]+\.md)(?:#[^)]*)?\)/g)].map((m) => m[1]);
      if (docHrefs.length === 0) {
        reportAt(smPath, n, "SM_DOC_LINK_EMPTY", `SOURCEMAP 右列缺少 .md 文档链接：${line}`);
      }
      const rowDocs = [];
      for (const h of docHrefs) {
        const targetAbs = path.resolve(refDir, h);
        if (!isWithin(targetAbs, refDir) || !fs.existsSync(targetAbs)) {
          reportAt(smPath, n, "SM_DOC_LINK_DEAD", `SOURCEMAP 文档链接不存在：${h}`);
        } else {
          const relDoc = posix(path.relative(refDir, targetAbs));
          rowDocs.push(relDoc);
          smLinkedDocs.add(relDoc);
        }
      }
      const sig = `${toks.join("|")}=>${[...rowDocs].sort().join("|")}`;
      if (seenRowSig.has(sig)) {
        reportAt(smPath, n, "SM_DUPLICATE_ROW", `SOURCEMAP 存在完全重复的「源码 + 文档」行（首次在第 ${seenRowSig.get(sig)} 行）：${line}`);
      } else {
        seenRowSig.set(sig, n);
      }
    });

    for (const rel of [...mdRelSet].sort()) {
      if (INDEX_EXCLUDED.has(rel)) continue;
      const ext = extByRel.get(rel);
      if (ext && ext.srcTokens.length > 0 && !smLinkedDocs.has(rel)) {
        reportAt(smPath, 1, "SM_BACKLINK_MISSING", `缺少对 \`${rel}\` 的回链：该页「## 延伸阅读」（第 ${ext.line} 行）列出了源码入口 \`${ext.srcTokens[0]}\`，但 SOURCEMAP 中无任何指向它的链接`);
      }
    }
  }

  // 组件反向现扫：六个默认 all-*.ts → 非弃用 Info 文件 ↔ 组件篇 ↔ 30.components/README.md
  const compAllInfo = new Map(); // infoFileRel -> [{key, allRel, line}]
  const deprecatedKeysSeen = [];
  for (const allRel of COMP_ALL_FILES) {
    const allAbs = path.join(rootAbs, allRel);
    if (!fs.existsSync(allAbs)) {
      reportGlobal("COMP_ALL_MISSING", `组件默认注册源文件不存在：${allRel}`);
      continue;
    }
    const text = fs.readFileSync(allAbs, "utf8").replace(/\r\n/g, "\n");
    const parsed = parseCompAllFile(text);
    if (parsed.error) {
      reportAt(allAbs, 1, "COMP_ALL_PARSE", `${allRel}: ${parsed.error}`);
      continue;
    }
    for (const e of parsed.entries) {
      const spec = parsed.imports.get(e.infoVar);
      if (!spec) {
        reportAt(allAbs, lineIndexAt(text, e.offset), "COMP_IMPORT_MISSING", `${allRel} 中 ${e.key}: ${e.infoVar} 未找到对应 import 声明`);
        continue;
      }
      let baseRel = posix(path.relative(rootAbs, path.resolve(path.dirname(allAbs), spec)));
      let candidates = baseRel.endsWith(".ts") ? [baseRel] : [`${baseRel}.ts`, `${baseRel}/index.ts`];
      const infoRel = candidates.find((c) => fs.existsSync(path.join(rootAbs, c))) || candidates[0];
      if (!fs.existsSync(path.join(rootAbs, infoRel))) {
        reportAt(allAbs, lineIndexAt(text, e.offset), "COMP_INFO_MISSING", `${allRel} 的 ${e.key} 对应注册文件不存在：${infoRel}`);
        continue;
      }
      if (DEPRECATED_COM_KEYS.has(e.key)) {
        deprecatedKeysSeen.push(e.key);
        continue; // 弃用组件按规范不写使用教程
      }
      if (!compAllInfo.has(infoRel)) compAllInfo.set(infoRel, []);
      compAllInfo.get(infoRel).push({ key: e.key, allRel, line: lineIndexAt(text, e.offset) });
    }
  }

  const compReadmeAbs = path.join(refDir, "30.components", "README.md");
  const compReadmeLinks = extractReadmeLinks(compReadmeAbs, refDir, rootAbs);
  if (!fs.existsSync(compReadmeAbs)) {
    reportGlobal("COMP_README_MISSING", "缺少 doc/reference/30.components/README.md（组件唯一全量清单）");
  } else {
    const r30Text = fs.readFileSync(compReadmeAbs, "utf8");
    for (const dk of [...new Set(deprecatedKeysSeen)]) {
      if (!r30Text.includes(dk)) {
        reportAt(compReadmeAbs, 1, "COMP_DEPRECATED_NOT_LISTED", `30.components/README.md 未标注源码默认集中的弃用组件 ${dk}`);
      }
    }
  }

  const compDocFiles = walkMarkdown(path.join(refDir, "30.components")).filter((f) => path.basename(f) !== "README.md");
  const infoToDocs = new Map();
  for (const docAbs of compDocFiles) {
    const docRel = posix(path.relative(refDir, docAbs));
    const ext = extByRel.get(docRel);
    const matchedInfos = new Set(ext ? ext.srcTokens.filter((s) => compAllInfo.has(s)) : []);
    if (matchedInfos.size !== 1) {
      reportAt(docAbs, ext ? ext.line : 1, "COMP_DOC_SOURCE_MAP", `组件参考页「延伸阅读」应恰好对应六个默认组件集中的一个 *-index.ts 注册文件，实际匹配 ${matchedInfos.size} 个：${[...matchedInfos].join(", ") || "无"}`);
    } else {
      const infoRel = [...matchedInfos][0];
      if (!infoToDocs.has(infoRel)) infoToDocs.set(infoRel, []);
      infoToDocs.get(infoRel).push({ docRel, docAbs, line: ext.line });
    }
    if (!compReadmeLinks.has(docRel)) {
      reportAt(compReadmeAbs, 1, "COMP_README_UNLINKED", `30.components/README.md 未以相对 Markdown 链接收录组件参考页 \`${docRel}\``);
    }
  }
  for (const [infoRel, entries] of [...compAllInfo.entries()].sort()) {
    const docs = infoToDocs.get(infoRel) || [];
    const first = entries[0];
    const allAbs = path.join(rootAbs, first.allRel);
    if (docs.length === 0) {
      reportAt(allAbs, first.line, "COMP_REVERSE_DOC_MISSING", `源码默认注册组件 ${entries.map((x) => x.key).join("/")}（注册文件 \`${infoRel}\`）缺少对应组件参考页（0 篇组件文档在延伸阅读收录该注册文件）`);
    } else if (docs.length > 1) {
      reportAt(allAbs, first.line, "COMP_REVERSE_DOC_DUP", `源码注册文件 \`${infoRel}\` 被 ${docs.length} 篇组件参考页重复认领：${docs.map((d) => d.docRel).join(", ")}`);
    }
  }

  // Feature 反向现扫：src/lib/_features/**/use-*.ts → feature 页延伸阅读；feature 页 → README/延伸阅读源码入口
  const featDirAbs = path.join(refDir, "40.features");
  const featReadmeAbs = path.join(featDirAbs, "README.md");
  const featReadmeLinks = extractReadmeLinks(featReadmeAbs, refDir, rootAbs);
  if (!fs.existsSync(featReadmeAbs)) {
    reportGlobal("FEAT_README_MISSING", "缺少 doc/reference/40.features/README.md");
  }
  const featDocFiles = walkMarkdown(featDirAbs).filter((f) => path.basename(f) !== "README.md");
  const featCoveredSrcs = new Set();
  for (const docAbs of featDocFiles) {
    const docRel = posix(path.relative(refDir, docAbs));
    const ext = extByRel.get(docRel);
    if (!ext || ext.srcTokens.length === 0) {
      reportAt(docAbs, ext ? ext.line : 1, "FEAT_EXT_SRC_MISSING", `feature 参考页「## 延伸阅读」应至少列出一个反引号 src/ 源码入口`);
    } else {
      for (const s of ext.srcTokens) {
        featCoveredSrcs.add(s);
        if (!s.includes("<") && !s.includes("*") && !fs.existsSync(path.join(rootAbs, s))) {
          reportAt(docAbs, ext.line, "FEAT_EXT_SRC_NOT_FOUND", `feature 延伸阅读源码路径不存在：\`${s}\``);
        }
      }
    }
    if (fs.existsSync(featReadmeAbs) && !featReadmeLinks.has(docRel)) {
      reportAt(featReadmeAbs, 1, "FEAT_README_UNLINKED", `40.features/README.md 未以相对 Markdown 链接收录 feature 参考页 \`${docRel}\``);
    }
  }
  const hookFiles = walkFiles(path.join(rootAbs, "src", "lib", "_features"), (name) => /^use-.*\.ts$/.test(name));
  for (const hookAbs of hookFiles) {
    const hookRel = posix(path.relative(rootAbs, hookAbs));
    if (!featCoveredSrcs.has(hookRel)) {
      reportAt(hookAbs, 1, "FEATURE_REVERSE_HOOK_MISSING", `源码 hook \`${hookRel}\` 未被任何 \`40.features/\` 参考页的「## 延伸阅读」源码入口收录（反向漏项）`);
    }
  }

  // 跨库路径存在性检查（定位到 ti-walnut/doc/reference 时强制；定位不到安全降级但格式检查已跑）
  const uniqueCrossChecked = new Set();
  if (walnut.checked && walnut.dir) {
    for (const r of crossRefs) {
      uniqueCrossChecked.add(`${r.fileRelDisplay}:${r.lineNo}:${r.token}`);
      const sub = r.token.slice("ti-walnut/doc/reference/".length);
      const targetAbs = path.join(walnut.dir, ...sub.split("/"));
      if (!fs.existsSync(targetAbs) || !fs.statSync(targetAbs).isFile()) {
        reportAt(r.fileAbs, r.lineNo, "CROSS_PATH_NOT_FOUND", `跨库纯文本路径目标不存在：\`${r.token}\`（已在 ${walnut.dir} 下查找 \`${sub}\`）`);
      }
    }
  }

  const summary = {
    pass: errors.length === 0,
    docs: mdFiles.length,
    done: statusCount.done,
    draft: statusCount.draft,
    deprecated: statusCount.deprecated,
    indexExpected: mdFiles.filter((f) => !INDEX_EXCLUDED.has(posix(path.relative(refDir, f)))).length,
    compPages: compDocFiles.length,
    compRegisteredInfoFiles: compAllInfo.size,
    featPages: featDocFiles.length,
    featHooksScanned: hookFiles.length,
    crossLibRefsFound: crossRefs.length,
    crossLibExistenceChecked: Boolean(walnut.checked && walnut.dir),
    crossLibTargetsChecked: uniqueCrossChecked.size,
    errors: errors.length,
  };

  if (errors.length > 0) {
    process.stderr.write(`TiJS 文档检查失败，共 ${errors.length} 项：\n`);
    for (const e of errors) process.stderr.write(`- ${e}\n`);
    process.stderr.write(`DOCS_CHECK_JSON ${JSON.stringify(summary)}\n`);
    process.exitCode = 1;
  } else {
    process.stdout.write(
      `文档检查通过：${summary.docs} 篇；done ${summary.done}，draft ${summary.draft}，deprecated ${summary.deprecated}；INDEX 登记 ${summary.indexExpected} 条双向一致。\n`,
    );
    process.stdout.write(
      `组件/feature 现扫：组件页 ${summary.compPages} 篇 ↔ 源码非弃用注册 Info 文件 ${summary.compRegisteredInfoFiles} 个；feature 页 ${summary.featPages} 篇，use-*.ts 现扫 ${summary.featHooksScanned} 个全部有文档入口。\n`,
    );
    process.stdout.write(
      `跨库纯文本路径：发现 ${summary.crossLibRefsFound} 处，格式检查全部通过；存在性检查${summary.crossLibExistenceChecked ? `已执行（${summary.crossLibTargetsChecked} 处目标存在）` : "已安全跳过（未定位到 ti-walnut/doc/reference）"}。\n`,
    );
    process.stdout.write(`DOCS_CHECK_JSON ${JSON.stringify(summary)}\n`);
  }
}

main();
