import path from "path";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";
import { selfImportRewritePlugin } from "./scripts/vite-self-import-plugin.mjs";
import { applyEsbuildTmpEnv } from "./scripts/esbuild-tmp.mjs";

applyEsbuildTmpEnv();

// 纯元数据（metadata）物料入口专用构建：配合自引用解环插件，保证零 .vue 实现引用
export default defineConfig({
  plugins: [selfImportRewritePlugin(), vue()],
  resolve: {
    alias: [
      { find: /^@site0\/tijs$/, replacement: path.resolve(__dirname, "src/runtime/self-shim.ts") },
      { find: /^\.\.\/\.\.\/\.\.$/, replacement: path.resolve(__dirname, "src/runtime/self-shim.ts") },
      { find: "@site0/tijs/sass", replacement: path.resolve(__dirname, "src/assets/style") },
    ],
  },
  css: {
    preprocessorOptions: {
      scss: { api: "modern-compiler" },
    },
  },
  build: {
    outDir: "dist/meta",
    emptyOutDir: true,
    sourcemap: true,
    cssCodeSplit: false,
    lib: {
      entry: {
        index: path.resolve(__dirname, "src/meta/index.ts"),
      },
      formats: ["es"],
    },
    rollupOptions: {
      external: ["vue"],
      output: {
        entryFileNames: "index.es.js",
        chunkFileNames: "chunks/[name]-[hash].js",
      },
    },
  },
});
