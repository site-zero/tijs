/**
 * form-select 分组聚合入口（由 node scripts/sync-com-groups.mjs 生成，请勿手改）。
 * 静态汇总本组组件真实 SFC；由运行时按组动态 import，整组一次加载就绪。
 */
import type { Component } from "vue";
import Comp0 from "../../lib/input/droplist/TiDroplist.vue";
import Comp1 from "../../lib/input/color/TiInputColor.vue";
import Comp2 from "../../lib/input/combo/TiInputCombo.vue";
import Comp3 from "../../lib/input/icon/TiInputIcon.vue";
import Comp4 from "../../lib/input/lnglat/TiInputLngLat.vue";
import Comp5 from "../../lib/input/picker/TiInputPicker.vue";
import Comp6 from "../../lib/input/multi-droplist/TiMultiDroplist.vue";
import Comp7 from "../../lib/input/transfer/TiTransfer.vue";

export const components: Record<string, Component> = {
  "TiDroplist": Comp0,
  "TiInputColor": Comp1,
  "TiInputCombo": Comp2,
  "TiInputIcon": Comp3,
  "TiInputLngLat": Comp4,
  "TiInputPicker": Comp5,
  "TiMultiDroplist": Comp6,
  "TiTransfer": Comp7,
};
