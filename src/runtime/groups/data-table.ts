/**
 * data-table 分组聚合入口（由 node scripts/sync-com-groups.mjs 生成，请勿手改）。
 * 静态汇总本组组件真实 SFC；由运行时按组动态 import，整组一次加载就绪。
 */
import type { Component } from "vue";
import Comp0 from "../../lib/view/list/TiList.vue";
import Comp1 from "../../lib/view/table/TiTable.vue";
import Comp2 from "../../lib/view/tree/TiTree.vue";
import Comp3 from "../../lib/view/tree-table/TiTreeTable.vue";

export const components: Record<string, Component> = {
  "TiList": Comp0,
  "TiTable": Comp1,
  "TiTree": Comp2,
  "TiTreeTable": Comp3,
};
