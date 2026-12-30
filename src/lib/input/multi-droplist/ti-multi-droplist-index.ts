import { App } from "vue";
import { TiComInfo, TiComRace } from "../../../_type";
import { COM_TYPES } from "../../lib-com-types";
import TiMultiDroplist from "./TiMultiDroplist.vue";
import example from "./example";
import { TiMultiDroplistMeta, en_us, zh_cn } from "./ti-multi-droplist-meta";
const COM_TYPE = "TiMultiDroplist";

const TiMultiDroplistInfo: TiComInfo = {
  ...TiMultiDroplistMeta,
  com: TiMultiDroplist,
  install: (app: App) => {
    app.component(COM_TYPE, TiMultiDroplist);
  },
};

export * from "./ti-multi-droplist-types";
export { TiMultiDroplist, TiMultiDroplistInfo };
