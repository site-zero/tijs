/**
 * form-date 分组聚合入口（由 node scripts/sync-com-groups.mjs 生成，请勿手改）。
 * 静态汇总本组组件真实 SFC；由运行时按组动态 import，整组一次加载就绪。
 */
import type { Component } from "vue";
import Comp0 from "../../lib/input/date/TiInputDate.vue";
import Comp1 from "../../lib/input/date-range/TiInputDateRange.vue";
import Comp2 from "../../lib/input/datetime/TiInputDatetime.vue";
import Comp3 from "../../lib/input/time/TiInputTime.vue";

export const components: Record<string, Component> = {
  "TiInputDate": Comp0,
  "TiInputDateRange": Comp1,
  "TiInputDatetime": Comp2,
  "TiInputTime": Comp3,
};
