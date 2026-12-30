import { App } from "vue";
import { TiComInfo, TiComRace } from "../../../_type";
import { COM_TYPES } from "../../lib-com-types";
import TiIcon from "./TiIcon.vue";
import { IconProps } from "./ti-icon-types";
import { TiIconMeta, en_us, zh_cn } from "./ti-icon-meta";
const COM_TYPE = "TiIcon";

const TiIconInfo: TiComInfo = {
  ...TiIconMeta,
  com: TiIcon,
  install: (app: App) => {
    app.component(COM_TYPE, TiIcon);
  },
};

export { TiIcon, TiIconInfo };
export * from "./ti-icon-types";
