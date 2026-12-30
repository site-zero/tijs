import { TiComInfo, TiComRace } from "@site0/tijs";
import { App } from "vue";
import { COM_TYPES } from "../../lib-com-types";
import TiCrumb from "./TiCrumb.vue";
import * as example from "./example/index";
import { TiCrumbMeta, en_us, zh_cn } from "./ti-crumb-meta";
const COM_TYPE = "TiCrumb";

const TiCrumbInfo: TiComInfo = {
  ...TiCrumbMeta,
  com: TiCrumb,
  install: (app: App) => {
    app.component(COM_TYPE, TiCrumb);
  },
};

export * from "./ti-crumb-types";
export { TiCrumb, TiCrumbInfo };
