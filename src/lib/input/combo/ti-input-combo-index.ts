import { TiComInfo, TiComRace } from "@site0/tijs";
import { App } from "vue";
import TiInputCombo from "./TiInputCombo.vue";
import { InputComboProps } from "./input-combo-types";
import { TiInputComboMeta, en_us, zh_cn } from "./ti-input-combo-meta";
const COM_TYPE = "TiInputCombo";

const TiInputComboInfo: TiComInfo = {
  ...TiInputComboMeta,
  com: TiInputCombo,
  install: (app: App) => {
    app.component(COM_TYPE, TiInputCombo);
  },
};

export * from "./input-combo-types";
export { TiInputCombo, TiInputComboInfo };
