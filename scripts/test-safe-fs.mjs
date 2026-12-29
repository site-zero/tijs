import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { removeDirSafe } from "./safe-fs.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const moduleUrl = pathToFileURL(path.join(repoRoot, "scripts", "safe-fs.mjs")).href;

function existsLstat(p) {
  try {
    fs.lstatSync(p);
    return true;
  } catch (err) {
    if (err && err.code === "ENOENT") return false;
    throw err;
  }
}

function makeJunction(targetDir, linkPath) {
  fs.symlinkSync(targetDir, linkPath, process.platform === "win32" ? "junction" : "dir");
  assert.ok(fs.lstatSync(linkPath).isSymbolicLink(), "前置断言失败：链接必须是 lstat 可识别的 symlink/junction");
}

function runConcurrentDeleteInChild(targetDir) {
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      ["-e", `import(${JSON.stringify(moduleUrl)}).then(m => m.removeDirSafe(process.argv[1]))`, targetDir],
      { stdio: ["ignore", "pipe", "pipe"], env: process.env },
    );
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => (out += d.toString()));
    child.stderr.on("data", (d) => (err += d.toString()));
    child.on("close", (code) => resolve({ code: code ?? 1, out, err }));
  });
}

export async function runSafeFsRegression() {
  // 沙箱固定落在工作区 .tmp/t-pkg-tmp 下（worktree 上溯两级即 <ws>/.tmp），绝不触碰任何共享 node_modules。
  const sandboxBase = path.resolve(repoRoot, "..", "..", "t-pkg-tmp");
  fs.mkdirSync(sandboxBase, { recursive: true });
  const sandbox = fs.mkdtempSync(path.join(sandboxBase, "safe-fs-regression-"));
  assert.ok(!fs.realpathSync(sandbox).includes("node_modules"), "安全测试沙箱不得位于 node_modules 内");
  const results = {};

  try {
    // 1) 顶层 junction：只删链接，目标目录与哨兵文件完好
    const caseA = path.join(sandbox, "case-junction-direct");
    const targetA = path.join(caseA, "target");
    const linkA = path.join(caseA, "link");
    fs.mkdirSync(path.join(targetA, "nested"), { recursive: true });
    fs.writeFileSync(path.join(targetA, "sentinel.txt"), "keep-me-a", "utf8");
    fs.writeFileSync(path.join(targetA, "nested", "keep2.txt"), "keep-nested-a", "utf8");
    makeJunction(targetA, linkA);

    removeDirSafe(linkA);
    assert.equal(existsLstat(linkA), false, "junction 自身应被移除");
    assert.equal(fs.readFileSync(path.join(targetA, "sentinel.txt"), "utf8"), "keep-me-a", "目标哨兵文件被改动");
    assert.equal(fs.readFileSync(path.join(targetA, "nested", "keep2.txt"), "utf8"), "keep-nested-a");
    results.directJunction = "junction removed; target sentinel intact";

    // 2) 普通父目录里嵌套 junction：递归删父目录时不得穿透内层链接
    const caseB = path.join(sandbox, "case-junction-nested");
    const targetB = path.join(caseB, "external-target");
    const outerB = path.join(caseB, "outer");
    fs.mkdirSync(targetB, { recursive: true });
    fs.writeFileSync(path.join(targetB, "keep.txt"), "keep-nested-target", "utf8");
    fs.mkdirSync(path.join(outerB, "sub"), { recursive: true });
    fs.writeFileSync(path.join(outerB, "sub", "normal.txt"), "normal", "utf8");
    makeJunction(targetB, path.join(outerB, "inner-junction"));

    removeDirSafe(outerB);
    assert.equal(existsLstat(outerB), false, "普通父目录应整体删除");
    assert.equal(fs.readFileSync(path.join(targetB, "keep.txt"), "utf8"), "keep-nested-target");
    results.nestedJunction = "outer dir removed without following nested junction";

    // 3) 不存在的路径（含父级也不存在）：不报错、幂等
    const missingA = path.join(sandbox, "case-missing", "not-there");
    const missingB = path.join(sandbox, "case-missing", "deep", "a", "b");
    removeDirSafe(missingA);
    removeDirSafe(missingA);
    removeDirSafe(missingB);
    assert.equal(existsLstat(missingA), false);
    assert.equal(existsLstat(missingB), false);
    results.missingPath = "ok and idempotent";

    // 4) 普通目录与普通文件
    const caseD = path.join(sandbox, "case-normal");
    const normalDir = path.join(caseD, "normal-dir");
    const normalFile = path.join(caseD, "plain.txt");
    fs.mkdirSync(path.join(normalDir, "a", "b"), { recursive: true });
    for (let i = 0; i < 20; i++) fs.writeFileSync(path.join(normalDir, "a", "b", `f${i}.txt`), String(i));
    fs.writeFileSync(normalFile, "file", "utf8");
    removeDirSafe(normalDir);
    removeDirSafe(normalFile);
    assert.equal(existsLstat(normalDir), false);
    assert.equal(existsLstat(normalFile), false);
    assert.throws(() => removeDirSafe(path.parse(repoRoot).root), /拒绝删除文件系统根目录/);
    results.normalDirAndFile = "ok; root delete rejected";

    // 5) lstat 竞态压力：两个独立子进程同时删除同一棵多文件目录树，均须 exit 0
    const raceTree = path.join(sandbox, "case-race", "shared-tree");
    for (let d = 0; d < 8; d++) {
      const sub = path.join(raceTree, `dir-${d}`);
      fs.mkdirSync(sub, { recursive: true });
      for (let i = 0; i < 25; i++) fs.writeFileSync(path.join(sub, `file-${i}.txt`), `${d}-${i}`);
    }
    const [p1, p2] = await Promise.all([runConcurrentDeleteInChild(raceTree), runConcurrentDeleteInChild(raceTree)]);
    assert.equal(p1.code, 0, `并发删除进程 1 非零退出: ${p1.err}`);
    assert.equal(p2.code, 0, `并发删除进程 2 非零退出: ${p2.err}`);
    assert.equal(existsLstat(raceTree), false, "并发删除后目标目录应已不存在");
    results.concurrentRace = "2 child processes exit 0; directory removed";

    // 6) 静态防回退检查：package.json scripts 与所有 scripts/*.mjs 不得再调用原生递归删除接口或 shell rm -rf
    const forbiddenApi = `rm${"Sync"}`;
    const forbiddenCallRe = new RegExp(`\\.${forbiddenApi}\\s*\\(`);
    const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, "package.json"), "utf8"));
    for (const [name, cmd] of Object.entries(pkg.scripts)) {
      assert(!cmd.includes(forbiddenApi), `package.json scripts.${name} 仍含原生递归删除接口: ${cmd}`);
      assert(!/\brm\s+-[a-zA-Z]*r/.test(cmd) && !/\brmdir\b/.test(cmd), `package.json scripts.${name} 含 shell 递归删除: ${cmd}`);
    }
    const scriptFiles = fs.readdirSync(path.join(repoRoot, "scripts")).filter((f) => f.endsWith(".mjs"));
    for (const file of scriptFiles) {
      const text = fs.readFileSync(path.join(repoRoot, "scripts", file), "utf8");
      assert(!forbiddenCallRe.test(text), `scripts/${file} 仍调用原生递归删除接口: 违反统一安全删除约束`);
    }
    for (const file of ["finalize-dist.mjs", "verify-package.mjs"]) {
      const text = fs.readFileSync(path.join(repoRoot, "scripts", file), "utf8");
      assert(text.includes('from "./safe-fs.mjs"'), `scripts/${file} 未复用 safe-fs.mjs`);
      assert(!text.includes("function removeDirSafe"), `scripts/${file} 重复定义了 removeDirSafe`);
    }
    results.staticNoRecursiveDeleteApi = `checked ${scriptFiles.length} scripts/*.mjs + package.json scripts`;

    console.log("SAFE_FS_TEST_OK", JSON.stringify(results));
    return results;
  } finally {
    // 清理本测试自建沙箱（其中链接已由用例删除；若断言失败遗留链接，removeDirSafe 只 unlink 不穿透）。
    removeDirSafe(sandbox);
  }
}

const selfPath = fileURLToPath(import.meta.url);
const entryPath = process.argv[1] ? path.resolve(process.argv[1]) : "";
const isDirectRun = process.platform === "win32"
  ? entryPath.toLowerCase() === selfPath.toLowerCase()
  : entryPath === selfPath;

if (isDirectRun) {
  runSafeFsRegression().catch((err) => {
    console.error("[test-safe-fs] FAILED:", err && err.stack ? err.stack : err);
    process.exit(1);
  });
}
