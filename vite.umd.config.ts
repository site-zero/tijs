import vue from "@vitejs/plugin-vue";
import path from "path";
import { defineConfig } from "vite";
import { applyEsbuildTmpEnv } from "./scripts/esbuild-tmp.mjs";

applyEsbuildTmpEnv();

// UMD 全量单文件兼容构建（在老 ESM 多入口构建之后执行，emptyOutDir=false 保留 ESM 产物）
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: [
      { find: /^@site0\/tijs$/, replacement: path.resolve(__dirname, "src/index.ts") },
      { find: /^\.\.\/\.\.\/\.\.$/, replacement: path.resolve(__dirname, "src/index.ts") },
      { find: "@site0/tijs/sass", replacement: path.resolve(__dirname, "src/assets/style") },
    ],
  },
  css: {
    preprocessorOptions: {
      scss: { api: "modern-compiler" },
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: false,
    sourcemap: true,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 3000,
    lib: {
      entry: path.resolve(__dirname, "src/index.ts"),
      name: "Ti",
      formats: ["umd"],
      fileName: () => "tijs.umd.js",
    },
    rollupOptions: {
      external: ["vue"],
      output: {
        inlineDynamicImports: true,
        globals: { vue: "vue" },
      },
    },
  },
});
