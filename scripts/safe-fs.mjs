import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * 基于 lstat 的安全删除：
 * - 每步先 lstatSync（不跟随链接）；遇到 symlink / junction 只删链接自身，绝不进入目标目录；
 * - 只有确认为普通目录时才递归子项，并在 rmdir 前再次 lstat 防替换竞态；
 * - 对 Windows 并发删除常见的 ENOENT / EPERM / EBUSY / ENOTEMPTY 做有界退避重试；
 * - 不使用会跟随目录链接的原生递归删除接口。
 */
const TRANSIENT_CODES = new Set(["ENOENT", "EPERM", "EACCES", "EBUSY", "ENOTEMPTY", "EEXIST", "EISDIR"]);
const sleepArray = new Int32Array(new SharedArrayBuffer(4));

function sleepSync(ms) {
  Atomics.wait(sleepArray, 0, 0, ms);
}

function isTransient(err) {
  return Boolean(err && TRANSIENT_CODES.has(err.code));
}

function lstatOrNull(target) {
  try {
    return fs.lstatSync(target);
  } catch (err) {
    if (err && err.code === "ENOENT") return null;
    throw err;
  }
}

export function removeDirSafe(target) {
  const input = path.resolve(target);
  if (input === path.parse(input).root) {
    throw new Error(`拒绝删除文件系统根目录: ${input}`);
  }

  for (let attempt = 0; attempt < 10; attempt++) {
    let st;
    try {
      st = fs.lstatSync(input);
    } catch (err) {
      if (err && err.code === "ENOENT") return;
      if (!isTransient(err) || attempt === 9) throw err;
      sleepSync(10 * (attempt + 1));
      continue;
    }

    if (st.isSymbolicLink()) {
      try {
        fs.unlinkSync(input);
        return;
      } catch (err) {
        if (err && err.code === "ENOENT") return;
        // 部分平台目录链接需 rmdir；仅当再次 lstat 确认仍是链接时才允许执行。
        if (err && (err.code === "EISDIR" || err.code === "EPERM")) {
          const check = lstatOrNull(input);
          if (!check) return;
          if (check.isSymbolicLink()) {
            try {
              fs.rmdirSync(input);
              return;
            } catch (err2) {
              if (err2 && err2.code === "ENOENT") return;
            }
          }
        }
        if (!isTransient(err) || attempt === 9) throw err;
        sleepSync(10 * (attempt + 1));
        continue;
      }
    }

    if (!st.isDirectory()) {
      try {
        fs.unlinkSync(input);
        return;
      } catch (err) {
        if (err && err.code === "ENOENT") return;
        if (!isTransient(err) || attempt === 9) throw err;
        sleepSync(10 * (attempt + 1));
        continue;
      }
    }

    try {
      for (const name of fs.readdirSync(input)) {
        // 每个子项递归入口都会重新 lstat，绝不信任 readdir 时刻的旧类型。
        removeDirSafe(path.join(input, name));
      }
    } catch (err) {
      if (err && err.code === "ENOENT") continue;
      if (!isTransient(err) || attempt === 9) throw err;
      sleepSync(10 * (attempt + 1));
      continue;
    }

    const after = lstatOrNull(input);
    if (!after) return;
    if (after.isSymbolicLink() || !after.isDirectory()) {
      // 本轮观察到目录被替换：下一轮按最新 lstat 类型重新分支。
      continue;
    }

    try {
      fs.rmdirSync(input);
      return;
    } catch (err) {
      if (err && err.code === "ENOENT") continue;
      if (!isTransient(err) || attempt === 9) throw err;
      sleepSync(10 * (attempt + 1));
    }
  }
}

/**
 * 供 npm scripts 调用的 CLI 目标守卫：
 * 仅允许 cwd（仓库根）内的相对路径；拒绝越出仓库根、仓库根本身与 node_modules 路径，
 * 且中间父级目录存在 symlink/junction 时直接拒绝，防止经上级链接落到仓库外。
 */
function assertSafeCliTarget(cwd, relArg) {
  if (typeof relArg !== "string" || relArg.trim() === "") {
    throw new Error("remove 需要非空相对路径参数");
  }
  if (path.isAbsolute(relArg)) {
    throw new Error(`CLI remove 只接受相对路径，拒绝绝对路径: ${relArg}`);
  }
  const cwdAbs = path.resolve(cwd);
  const targetAbs = path.resolve(cwdAbs, relArg);
  const rel = path.relative(cwdAbs, targetAbs);
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) {
    throw new Error(`CLI remove 目标必须在仓库目录内且非仓库根本身: ${relArg}`);
  }
  const segments = rel.split(path.sep);
  if (segments.some((s) => s.toLowerCase() === "node_modules")) {
    throw new Error(`CLI remove 禁止针对 node_modules 路径: ${relArg}`);
  }

  let cur = cwdAbs;
  for (const seg of segments.slice(0, -1)) {
    cur = path.join(cur, seg);
    const st = lstatOrNull(cur);
    if (!st) break;
    if (st.isSymbolicLink()) {
      throw new Error(`CLI remove 的父级目录是符号链接/junction，拒绝穿透: ${cur}`);
    }
  }
  return targetAbs;
}

function isMainModule() {
  if (!process.argv[1]) return false;
  const self = fileURLToPath(import.meta.url);
  const entry = path.resolve(process.argv[1]);
  return process.platform === "win32" ? self.toLowerCase() === entry.toLowerCase() : self === entry;
}

if (isMainModule()) {
  const [action, ...targets] = process.argv.slice(2);
  if (action !== "remove" || targets.length === 0) {
    console.error("用法: node scripts/safe-fs.mjs remove <仓库内相对目录> [...更多相对目录]");
    process.exit(2);
  }
  try {
    for (const relTarget of targets) {
      const abs = assertSafeCliTarget(process.cwd(), relTarget);
      removeDirSafe(abs);
      console.log(`[safe-fs] removed safely: ${relTarget}`);
    }
  } catch (err) {
    console.error(`[safe-fs] failed: ${err && err.stack ? err.stack : String(err)}`);
    process.exit(1);
  }
}
