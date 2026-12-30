/**
 * filter 分组聚合入口（由 node scripts/sync-com-groups.mjs 生成，请勿手改）。
 * 静态汇总本组组件真实 SFC；由运行时按组动态 import，整组一次加载就绪。
 */
import type { Component } from "vue";
import Comp0 from "../../lib/view/combo-filter/TiComboFilter.vue";
import Comp1 from "../../lib/view/filter/_old/TiFilter.vue";
import Comp2 from "../../lib/edit/filter-bar/TiFilterBar.vue";
import Comp3 from "../../lib/action/pager/TiPager.vue";
import Comp4 from "../../lib/edit/sorter/TiSorter.vue";

export const components: Record<string, Component> = {
  "TiComboFilter": Comp0,
  "TiFilter": Comp1,
  "TiFilterBar": Comp2,
  "TiPager": Comp3,
  "TiSorter": Comp4,
};
