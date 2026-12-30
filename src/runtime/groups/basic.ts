/**
 * basic 分组聚合入口（由 node scripts/sync-com-groups.mjs 生成，请勿手改）。
 * 静态汇总本组组件真实 SFC；由运行时按组动态 import，整组一次加载就绪。
 */
import type { Component } from "vue";
import Comp0 from "../../lib/action/button/TiButton.vue";
import Comp1 from "../../lib/tile/crumb/TiCrumb.vue";
import Comp2 from "../../lib/action/drop-tag/TiDropTag.vue";
import Comp3 from "../../lib/tile/icon/TiIcon.vue";
import Comp4 from "../../lib/tile/label/TiLabel.vue";
import Comp5 from "../../lib/tile/label-tags/TiLabelTags.vue";
import Comp6 from "../../lib/view/loading/TiLoading.vue";
import Comp7 from "../../lib/view/process/TiProcess.vue";
import Comp8 from "../../lib/tile/progress-bar/TiProgressBar.vue";
import Comp9 from "../../lib/view/roadblock/TiRoadblock.vue";
import Comp10 from "../../lib/tile/tags/TiTags.vue";
import Comp11 from "../../lib/tile/text-snippet/TiTextSnippet.vue";

export const components: Record<string, Component> = {
  "TiButton": Comp0,
  "TiCrumb": Comp1,
  "TiDropTag": Comp2,
  "TiIcon": Comp3,
  "TiLabel": Comp4,
  "TiLabelTags": Comp5,
  "TiLoading": Comp6,
  "TiProcess": Comp7,
  "TiProgressBar": Comp8,
  "TiRoadblock": Comp9,
  "TiTags": Comp10,
  "TiTextSnippet": Comp11,
};
