import { App, defineAsyncComponent } from "vue";
import { TiComInfo, TiComRace } from "../../../_type";
import { COM_TYPES } from "../../lib-com-types";
import { LbsMapProps } from "./ti-lbs-map-types";
import { TiLbsMapMeta } from "./ti-lbs-map-meta";
const COM_TYPE = "TiLbsMap";

const TiLbsMap = defineAsyncComponent({
  loader: () => import("./TiLbsMap.vue"),
  loadingComponent: {
    template: `<div>Loading ${COM_TYPE}.vue...</div>`,
  },
  errorComponent: {
    template: `<div>Fail to async load ${COM_TYPE}.vue</div>`,
  },
});

const TiLbsMapInfo: TiComInfo = {
  ...TiLbsMapMeta,
  com: TiLbsMap,
  install: (app: App) => {
    app.component(COM_TYPE, TiLbsMap);
  },
};

export * from "./gis";
export * from "./ti-lbs-map-types";
export { TiLbsMap, TiLbsMapInfo };
