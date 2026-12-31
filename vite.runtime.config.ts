import vue from "@vitejs/plugin-vue";
import path from "path";
import { defineConfig } from "vite";
import { selfImportRewritePlugin } from "./scripts/vite-self-import-plugin.mjs";
import { applyEsbuildTmpEnv } from "./scripts/esbuild-tmp.mjs";

applyEsbuildTmpEnv();

// 按需运行时入口构建：14 个分组全部作为显式 entry，Rollup 原生保证每组一个独立 chunk，跨组共享依赖自动提取共享 chunk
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
    outDir: "dist/runtime",
    emptyOutDir: true,
    sourcemap: true,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 1500,
    lib: {
      entry: {
        "index": path.resolve(__dirname, "src/runtime/index.ts"),
        // 伴随组件库配套物料入口：与 ./runtime 同次构建共享 common chunks（模块单例一致），无顶层预填副作用
        "kit": path.resolve(__dirname, "src/kit/index.ts"),
        "groups/basic": path.resolve(__dirname, "src/runtime/groups/basic.ts"),
        "groups/layout": path.resolve(__dirname, "src/runtime/groups/layout.ts"),
        "groups/html-content": path.resolve(__dirname, "src/runtime/groups/html-content.ts"),
        "groups/form-core": path.resolve(__dirname, "src/runtime/groups/form-core.ts"),
        "groups/form-date": path.resolve(__dirname, "src/runtime/groups/form-date.ts"),
        "groups/form-select": path.resolve(__dirname, "src/runtime/groups/form-select.ts"),
        "groups/upload": path.resolve(__dirname, "src/runtime/groups/upload.ts"),
        "groups/filter": path.resolve(__dirname, "src/runtime/groups/filter.ts"),
        "groups/data-table": path.resolve(__dirname, "src/runtime/groups/data-table.ts"),
        "groups/schedule": path.resolve(__dirname, "src/runtime/groups/schedule.ts"),
        "groups/form-advanced": path.resolve(__dirname, "src/runtime/groups/form-advanced.ts"),
        "groups/rich-edit": path.resolve(__dirname, "src/runtime/groups/rich-edit.ts"),
        "groups/code-edit": path.resolve(__dirname, "src/runtime/groups/code-edit.ts"),
        "groups/map": path.resolve(__dirname, "src/runtime/groups/map.ts"),
      },
      formats: ["es"],
    },
    rollupOptions: {
      external: ["vue"],
      output: {
        entryFileNames: (chunk) =>
          chunk.name === "index" || chunk.name === "kit" ? `${chunk.name}.es.js` : `${chunk.name}.js`,
        chunkFileNames: "chunks/[name]-[hash].js",
      },
    },
  },
});
