import { App } from "vue";
import { TiComInfo, TiComRace } from "../../../_type";
import { COM_TYPES } from "../../lib-com-types";
import TiCheckList from "./TiCheckList.vue";
import example from "./example";
import { TiCheckListMeta, en_us, zh_cn } from "./ti-check-list-meta";
const COM_TYPE = "TiCheckList";

const TiCheckListInfo: TiComInfo = {
  ...TiCheckListMeta,
  com: TiCheckList,
  install: (app: App) => {
    app.component(COM_TYPE, TiCheckList);
  },
};

export * from "./ti-check-list-types";
export { TiCheckList, TiCheckListInfo };
