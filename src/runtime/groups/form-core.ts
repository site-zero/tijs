/**
 * form-core 分组聚合入口（由 node scripts/sync-com-groups.mjs 生成，请勿手改）。
 * 静态汇总本组组件真实 SFC；由运行时按组动态 import，整组一次加载就绪。
 */
import type { Component } from "vue";
import Comp0 from "../../lib/input/check/TiCheck.vue";
import Comp1 from "../../lib/input/checklist/TiCheckList.vue";
import Comp2 from "../../lib/shelf/form/TiForm.vue";
import Comp3 from "../../lib/shelf/grid-fields/TiGridFields.vue";
import Comp4 from "../../lib/input/box3/TiInputBox3.vue";
import Comp5 from "../../lib/input/code/TiInputCode.vue";
import Comp6 from "../../lib/input/group/TiInputGroup.vue";
import Comp7 from "../../lib/input/multi-lines/TiInputMultiLines.vue";
import Comp8 from "../../lib/input/num/TiInputNum.vue";
import Comp9 from "../../lib/input/num-range/TiInputNumRange.vue";
import Comp10 from "../../lib/input/num-unit/TiInputNumUnit.vue";
import Comp11 from "../../lib/input/passwd/TiInputPassword.vue";
import Comp12 from "../../lib/input/text/TiInputText.vue";
import Comp13 from "../../lib/input/radiolist/TiRadioList.vue";
import Comp14 from "../../lib/input/score/TiScore.vue";
import Comp15 from "../../lib/input/switcher/TiSwitcher.vue";
import Comp16 from "../../lib/shelf/form/TiTabsForm.vue";
import Comp17 from "../../lib/input/toggle/TiToggle.vue";

export const components: Record<string, Component> = {
  "TiCheck": Comp0,
  "TiCheckList": Comp1,
  "TiForm": Comp2,
  "TiGridFields": Comp3,
  "TiInput": Comp4,
  "TiInputCode": Comp5,
  "TiInputGroup": Comp6,
  "TiInputMultiLines": Comp7,
  "TiInputNum": Comp8,
  "TiInputNumRange": Comp9,
  "TiInputNumUnit": Comp10,
  "TiInputPassword": Comp11,
  "TiInputText": Comp12,
  "TiRadioList": Comp13,
  "TiScore": Comp14,
  "TiSwitcher": Comp15,
  "TiTabsForm": Comp16,
  "TiToggle": Comp17,
};
