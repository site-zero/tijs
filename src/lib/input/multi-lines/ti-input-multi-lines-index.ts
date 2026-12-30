import { TiComInfo, TiComRace, InputMultiLinesProps } from "@site0/tijs";
import { App } from "vue";
import TiInputMultiLines from "./TiInputMultiLines.vue";
import { TiInputMultiLinesMeta, en_us, zh_cn } from "./ti-input-multi-lines-meta";
const COM_TYPE = "TiInputMultiLines";

const TiInputMultiLinesInfo: TiComInfo = {
  ...TiInputMultiLinesMeta,
  com: TiInputMultiLines,
  install: (app: App) => {
    app.component(COM_TYPE, TiInputMultiLines);
  },
};

export * from "./ti-input-multi-lines-types";
export { TiInputMultiLines, TiInputMultiLinesInfo };
