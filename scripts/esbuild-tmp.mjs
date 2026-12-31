/**
 * 把 esbuild 的临时文件固定到工作区 `.tmp/esbuild/`。
 *
 * Windows 上系统 Temp 里的 esbuild 临时文件会被安全软件拒绝删除，
 * 大载荷构建走到 esbuild-transpile 时会稳定报 `remove ...: Access is denied`。
 * 工作区 `.tmp/` 是约定的临时目录；不要改目录权限，也不要把系统 Temp 加进杀软信任区。
 *
 * 目录取仓库上一级的 `.tmp/esbuild`（tijs 位于工作区根下）；独立检出时可用
 * 环境变量 `TIJS_ESBUILD_TMP` 覆盖。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function getEsbuildTmpDir() {
  return path.resolve(
    process.env.TIJS_ESBUILD_TMP || path.join(repoRoot, "..", ".tmp", "esbuild")
  );
}

/** 建好目录并把 TMPDIR/TEMP/TMP 指向它；esbuild 每次写临时文件时读取 os.tmpdir()。 */
export function applyEsbuildTmpEnv() {
  const dir = getEsbuildTmpDir();
  fs.mkdirSync(dir, { recursive: true });
  process.env.TMPDIR = dir;
  process.env.TEMP = dir;
  process.env.TMP = dir;
  return dir;
}
