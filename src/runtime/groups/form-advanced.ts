/**
 * form-advanced 分组聚合入口（由 node scripts/sync-com-groups.mjs 生成，请勿手改）。
 * 静态汇总本组组件真实 SFC；由运行时按组动态 import，整组一次加载就绪。
 */
import type { Component } from "vue";
import Comp0 from "../../lib/edit/batch-form/name/BatchFormName.vue";
import Comp1 from "../../lib/edit/batch-form/TiBatchForm.vue";
import Comp2 from "../../lib/edit/pair/TiEditPairs.vue";
import Comp3 from "../../lib/edit/edit-records/TiEditRecords.vue";

export const components: Record<string, Component> = {
  "BatchFormName": Comp0,
  "TiBatchForm": Comp1,
  "TiEditPairs": Comp2,
  "TiEditRecords": Comp3,
};
