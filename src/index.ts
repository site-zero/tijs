export * from "./_type";
export * from "./core";
export * from "./lib";
export { en_us, zh_cn };

// import './style.scss';

import en_us from "./i18n/en-us";
import zh_cn from "./i18n/zh-cn";
import { installDefaultTiComs } from "./core/preload-default-coms";

// 生产包根入口导入即预填（ti-coms.ts 已承担源码侧导入预填；测试态跳过避免源码循环链重复预填）
if (!import.meta.env.VITEST) {
  installDefaultTiComs();
}
