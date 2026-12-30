/**
 * html-content 分组聚合入口（由 node scripts/sync-com-groups.mjs 生成，请勿手改）。
 * 静态汇总本组组件真实 SFC；由运行时按组动态 import，整组一次加载就绪。
 */
import type { Component } from "vue";
import Comp0 from "../../lib/view/falls/TiFalls.vue";
import Comp1 from "../../lib/tile/html-frame/TiHtmlFrame.vue";
import Comp2 from "../../lib/view/html-page/TiHtmlPage.vue";
import Comp3 from "../../lib/tile/html-snippet/TiHtmlSnippet.vue";
import Comp4 from "../../lib/tile/image/TiImage.vue";
import Comp5 from "../../lib/tile/thumb/TiThumb.vue";

export const components: Record<string, Component> = {
  "TiFalls": Comp0,
  "TiHtmlFrame": Comp1,
  "TiHtmlPage": Comp2,
  "TiHtmlSnippet": Comp3,
  "TiImage": Comp4,
  "TiThumb": Comp5,
};
