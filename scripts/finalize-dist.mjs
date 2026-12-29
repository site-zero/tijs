import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { removeDirSafe } from "./safe-fs.mjs";

// 以仓库根为基准，不依赖调用者当前工作目录。
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(repoRoot, "dist");

function assertNonEmptyFile(rel) {
  const abs = path.join(distDir, rel);
  assert.ok(fs.existsSync(abs) && fs.statSync(abs).isFile(), `缺少 Vite 产物: dist/${rel}`);
  assert.ok(fs.statSync(abs).size > 0, `Vite 产物为空: dist/${rel}`);
}

assertNonEmptyFile("tijs.es.js");
assertNonEmptyFile("tijs.umd.js");
assertNonEmptyFile("style.css");

// UMD 内容原样复制为 .cjs，使 "type": "module" 包内的 require 按 CommonJS 加载；
// 同时保留 tijs.umd.js 供旧文件深路径引用。
fs.copyFileSync(path.join(distDir, "tijs.umd.js"), path.join(distDir, "tijs.umd.cjs"));

// 历史 module 文件名 dist/tijs.js 转发到同一 ESM 实例（TiJS 仅 named exports）。
fs.writeFileSync(path.join(distDir, "tijs.js"), 'export * from "./tijs.es.js";\n', "utf8");

// 发布完整 Sass 依赖子树（src/assets/style 11 个 .scss），并生成 legacy style.scss 入口。
const sassOutDir = path.join(distDir, "sass");
removeDirSafe(sassOutDir);
fs.cpSync(path.join(repoRoot, "src/assets/style"), sassOutDir, { recursive: true });

function countScss(dir) {
  let count = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) count += countScss(full);
    else if (entry.isFile() && entry.name.endsWith(".scss")) count += 1;
  }
  return count;
}

const mirroredCount = countScss(sassOutDir);
assert.equal(mirroredCount, 11, `期望复制 11 个源 SCSS 文件，实际 ${mirroredCount}`);

fs.writeFileSync(
  path.join(sassOutDir, "style.scss"),
  '@use "./_all.scss" as *;\n@use "./app.scss";\n',
  "utf8",
);
assert.equal(countScss(sassOutDir), 12, "dist/sass 最终应有 12 个 .scss");

console.log("[finalize-dist] OK: tijs.umd.cjs, tijs.js, dist/sass (12 scss)");
