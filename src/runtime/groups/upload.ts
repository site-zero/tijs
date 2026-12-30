/**
 * upload 分组聚合入口（由 node scripts/sync-com-groups.mjs 生成，请勿手改）。
 * 静态汇总本组组件真实 SFC；由运行时按组动态 import，整组一次加载就绪。
 */
import type { Component } from "vue";
import Comp0 from "../../lib/tile/upload/bar/TiUploadBar.vue";
import Comp1 from "../../lib/tile/upload/tile/TiUploadTile.vue";

export const components: Record<string, Component> = {
  "TiUploadBar": Comp0,
  "TiUploadTile": Comp1,
};
