import vue from "@vitejs/plugin-vue";
import path from "path";
import { defineConfig } from "vitest/config";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      //'vue': 'vue/dist/vue.esm-bundler.js',
      "@site0/tijs/sass": path.resolve(__dirname, "src/assets/style"),
    },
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
    // 源码里的 `@site0/tijs` 是自引用；Vitest 的 SSR 解析会命中
    // package.json 的 `import: ./index.d.ts`，运行时拿不到实现。
    // 单测里显式指向已构建的 ESM 包，和浏览器构建的行为一致。
    alias: {
      "@site0/tijs": path.resolve(__dirname, "dist/tijs.es.js"),
    },
  },
  build: {
    // 单位是 KB
    chunkSizeWarningLimit: 800,
    outDir: "dist",
    assetsDir: "./assert",
    lib: {
      entry: "index.d.ts",
      name: "Ti",
      fileName: (format) => `tijs.${format}.js`,
    },
    sourcemap: true,
    rollupOptions: {
      external: ["vue"],
    },
  },
});
