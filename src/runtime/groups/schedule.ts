/**
 * schedule 分组聚合入口（由 node scripts/sync-com-groups.mjs 生成，请勿手改）。
 * 静态汇总本组组件真实 SFC；由运行时按组动态 import，整组一次加载就绪。
 */
import type { Component } from "vue";
import Comp0 from "../../lib/shelf/calendar/TiCalendar.vue";
import Comp1 from "../../lib/shelf/time-slots/TiTimeSlots.vue";
import Comp2 from "../../lib/shelf/weeks/TiWeeks.vue";

export const components: Record<string, Component> = {
  "TiCalendar": Comp0,
  "TiTimeSlots": Comp1,
  "TiWeeks": Comp2,
};
