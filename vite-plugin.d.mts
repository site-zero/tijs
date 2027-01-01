import type { PluginOption } from "vite";

export interface TijsSourcePluginOptions {
  /**
   * - `'auto'`（默认）：包目录存在 `src/index.ts`（链接工程）时 dev/build 都走源码；普通 npm 安装无 `src/` 时自动走 `dist`。
   * - `'source'`：强制走源码（无 `src/` 时告警并回退 `dist`）。
   * - `'dist'`：强制走 `dist` 构建产物。
   */
  mode?: "auto" | "source" | "dist";
}

/**
 * 自动为链接到本地 tijs 工程的宿主应用启用源码联调（HMR + 直接打包最新源码）。
 * 普通 npm 安装的用户不受任何影响（自动 no-op 使用 dist）。
 */
export declare function tijsSourcePlugin(
  options?: TijsSourcePluginOptions
): PluginOption;
