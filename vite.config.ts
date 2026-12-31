import vue from "@vitejs/plugin-vue";
import path from "path";
import { defineConfig } from "vitest/config";
import { applyEsbuildTmpEnv } from "./scripts/esbuild-tmp.mjs";

applyEsbuildTmpEnv();

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: [
      // 源码内部以 "@site0/tijs" 自引用；库构建时精确绑定源码入口，避免命中 exports 或旧 dist 产生双实例。
      {
        find: /^@site0\/tijs$/,
        replacement: path.resolve(__dirname, "src/index.ts"),
      },
      // 5 处历史相对自引用 "../../.." 均指向 src/index.ts 的公共导出；显式绑定避免解析到仓库根 .d.ts。
      {
        find: /^\.\.\/\.\.\/\.\.$/,
        replacement: path.resolve(__dirname, "src/index.ts"),
      },
      {
        find: "@site0/tijs/sass",
        replacement: path.resolve(__dirname, "src/assets/style"),
      },
    ],
  },
  css: {
    preprocessorOptions: {
      scss: {
        api: "modern-compiler", // or "modern"
      },
    },
  },
  optimizeDeps: {
    include: ["@vue/compiler-dom", "@vue/server-renderer"],
    exclude: ["vitest"],
  },
  test: {
    setupFiles: ["./src/test/setup.ts"],
    // 测试显式验证已构建的 ESM 包；运行测试前先 `npm run build`。
    alias: {
      "@site0/tijs": path.resolve(__dirname, "dist/tijs.es.js"),
    },
  },
  build: {
    // 单位是 KB
    chunkSizeWarningLimit: 1500,
    outDir: "dist",
    assetsDir: "./assert",
    lib: {
      entry: path.resolve(__dirname, "src/index.ts"),
      name: "Ti",
      fileName: (format) => `tijs.${format}.js`,
    },
    formats: ["es"],
    sourcemap: true,
    rollupOptions: {
      external: ["vue"],
    },
  },
});
