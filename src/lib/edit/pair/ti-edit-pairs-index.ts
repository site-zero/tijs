import { TiComInfo, TiComRace } from "@site0/tijs";
import { App } from "vue";
import TiEditPairs from "./TiEditPairs.vue";
import { EditPairsProps } from "./edit-pairs-types";
import { TiEditPairsMeta, en_us, zh_cn } from "./ti-edit-pairs-meta";
const COM_TYPE = "TiEditPairs";

const TiEditPairsInfo: TiComInfo = {
  ...TiEditPairsMeta,
  com: TiEditPairs,
  install: (app: App) => {
    app.component(COM_TYPE, TiEditPairs);
  },
};

export * from "./edit-pairs-types";
export { TiEditPairs, TiEditPairsInfo };
