export interface TijsSourcePluginOptions {
  /**
   * - `'auto'`（默认）：包目录存在 `src/index.ts`（链接工程）时 dev/build 都走源码；普通 npm 安装无 `src/` 时自动走 `dist`。
   * - `'source'`：强制走源码（无 `src/` 时告警并回退 `dist`）。
   * - `'dist'`：强制走 `dist` 构建产物。
   */
  mode?: "auto" | "source" | "dist";
}

/**
 * 自包含的最小 Vite 插件结构类型（不 import "vite"，避免 yarn link 场景下
 * 宿主应用与 tijs 各自 node_modules 中的 Vite 类型发生跨副本不匹配或深度比较溢出）。
 * 方法签名双变（bivariant），可直接放入任意 Vite 5/6/7 的 plugins 数组。
 */
export interface TijsSourceVitePlugin {
  name: string;
  enforce: "pre";
  config(userConfig: any, env?: any): any;
  resolveId(source: string, importer?: string, options?: any): any;
}

/**
 * 自动为链接到本地 tijs 工程的宿主应用启用源码联调（HMR + 直接打包最新源码）。
 * 普通 npm 安装的用户不受任何影响（自动 no-op 使用 dist）。
 */
export declare function tijsSourcePlugin(
  options?: TijsSourcePluginOptions
): TijsSourceVitePlugin;
