import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

/**
 * 自动识别“链接源码工程”与“普通 npm 安装”的 @site0/tijs Vite 插件。
 *
 * 判定依据：
 * - 普通 npm 安装：package.json `files` 只发布 dist/types/assets 与插件本身，包目录里没有 src/，插件自动 no-op（走 dist）。
 * - yarn link / npm link 到 tijs 仓库：包目录里有 src/index.ts，插件自动让 dev 与 build 都走 src 源码，
 *   无需先跑 tijs 的 yarn build（改源码即热更新，build 拿到的也是最新源码而非旧 dist）。
 *
 * 可选参数 options.mode：'auto'（默认，按 src/ 是否存在自动判定）| 'source'（强制源码）| 'dist'（强制 dist）。
 * 也可用环境变量 TIJS_SOURCE=source|dist（或 1|0）覆盖。
 */
export function tijsSourcePlugin(options = {}) {
  const envFlag = process.env.TIJS_SOURCE;
  const envMode =
    envFlag === "0" || envFlag === "false" || envFlag === "dist"
      ? "dist"
      : envFlag === "1" || envFlag === "true" || envFlag === "source"
        ? "source"
        : undefined;
  const mode = options.mode || envMode || "auto";

  // 延迟在 config() 里按宿主应用 root 解析包真实目录，避免 Vite 打包临时 config 后 import.meta.url 漂移。
  let tijsRoot = null;
  let srcDir = null;
  let indexFile = null;

  function locateTijsRoot(appRoot) {
    try {
      const req = createRequire(path.join(appRoot, "package.json"));
      const pkgJsonPath = req.resolve("@site0/tijs/package.json");
      return fs.realpathSync(path.dirname(pkgJsonPath));
    } catch {
      try {
        return fs.realpathSync(fileURLToPath(new URL(".", import.meta.url)));
      } catch {
        return null;
      }
    }
  }

  return {
    name: "tijs-source-plugin",
    enforce: "pre",

    config(userConfig) {
      const appRoot = path.resolve(userConfig.root || process.cwd());
      const root = locateTijsRoot(appRoot);
      if (!root) return {};

      const candidateSrcDir = path.join(root, "src");
      const candidateIndex = path.join(candidateSrcDir, "index.ts");
      const hasSrc = fs.existsSync(candidateIndex);

      const enabled = mode === "source" ? true : mode === "dist" ? false : hasSrc;
      if (!enabled) {
        if (mode === "source" && !hasSrc) {
          console.warn(
            `[tijs-source-plugin] 指定了 source 模式，但包目录缺少 src/index.ts（${root}），回退使用 dist。`
          );
        }
        return {};
      }

      tijsRoot = root;
      srcDir = candidateSrcDir;
      indexFile = candidateIndex;
      const s = (rel) => path.join(root, rel).replace(/\\/g, "/");
      // 显式设置 fs.allow 会替换 Vite 默认探测的应用根目录，因此必须把宿主 root 与用户已有配置一并合并
      const rawUserAllow = userConfig.server?.fs?.allow;
      const userAllow = rawUserAllow
        ? (Array.isArray(rawUserAllow) ? rawUserAllow : [rawUserAllow]).map((p) =>
            path.resolve(appRoot, p)
          )
        : [];
      const fsAllow = [...new Set([appRoot, root, ...userAllow])];

      return {
        resolve: {
          alias: [
            // 精确匹配主入口与各子入口，全部指向源码，防止源码与 dist 混用产生两份注册表
            { find: /^@site0\/tijs$/, replacement: s("src/index.ts") },
            { find: /^@site0\/tijs\/meta$/, replacement: s("src/meta/index.ts") },
            { find: /^@site0\/tijs\/runtime$/, replacement: s("src/runtime/index.ts") },
            { find: /^@site0\/tijs\/kit$/, replacement: s("src/kit/index.ts") },
            {
              find: /^@site0\/tijs\/style\.(css|scss)$/,
              replacement: s("src/style.scss"),
            },
            {
              find: /^@site0\/tijs\/sass$/,
              replacement: s("src/assets/style/_all.scss"),
            },
            {
              find: /^@site0\/tijs\/sass\/(.*)$/,
              replacement: s("src/assets/style") + "/$1",
            },
          ],
          // 确保 tijs 源码、ti-walnut 产物与宿主应用共用同一个 Vue 运行时
          dedupe: ["vue"],
        },
        optimizeDeps: {
          exclude: ["@site0/tijs"],
        },
        server: {
          fs: {
            allow: fsAllow,
          },
        },
      };
    },

    resolveId(source, importer) {
      // tijs 源码内部少量历史 "../../.." 自引用指回 src/index.ts；只限 tijs/src 内文件，避免误伤宿主应用
      if (!tijsRoot || source !== "../../.." || !importer) return null;
      const cleanImporter = importer.split("?")[0];
      if (path.resolve(cleanImporter).startsWith(srcDir)) {
        return indexFile;
      }
      return null;
    },
  };
}
