/**
 * layout 分组聚合入口（由 node scripts/sync-com-groups.mjs 生成，请勿手改）。
 * 静态汇总本组组件真实 SFC；由运行时按组动态 import，整组一次加载就绪。
 */
import type { Component } from "vue";
import Comp0 from "../../lib/action/actionbar/TiActionBar.vue";
import Comp1 from "../../lib/shelf/block/TiBlock.vue";
import Comp2 from "../../lib/shelf/layout/grid/TiLayoutGrid.vue";
import Comp3 from "../../lib/shelf/layout/tabs/TiLayoutTabs.vue";
import Comp4 from "../../lib/action/sidebar/TiSidebar.vue";
import Comp5 from "../../lib/action/tabs/TiTabs.vue";
import Comp6 from "../../lib/view/wall/TiWall.vue";

export const components: Record<string, Component> = {
  "TiActionBar": Comp0,
  "TiBlock": Comp1,
  "TiLayoutGrid": Comp2,
  "TiLayoutTabs": Comp3,
  "TiSidebar": Comp4,
  "TiTabs": Comp5,
  "TiWall": Comp6,
};
