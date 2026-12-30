import { App } from "vue";
import { TiComInfo, TiComRace } from "../../../_type";
import { COM_TYPES } from "../../lib-com-types";
import TiDropTag from "./TiDropTag.vue";
import { DropTagProps } from "./ti-drop-tag-types";
import { TiDropTagMeta, en_us, zh_cn } from "./ti-drop-tag-meta";
const COM_TYPE = "TiDropTag";

const TiDropTagInfo: TiComInfo = {
  ...TiDropTagMeta,
  com: TiDropTag,
  install: (app: App) => {
    app.component(COM_TYPE, TiDropTag);
  },
};

export * from "./ti-drop-tag-types";
export type { DropTagApi } from "./use-drop-tag-api";
export { TiDropTag, TiDropTagInfo };
