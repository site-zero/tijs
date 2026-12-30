import { TiComInfo, TiComRace } from "@site0/tijs";
import { App } from "vue";
import { COM_TYPES } from "../../lib-com-types";
import TiInputPassword from "./TiInputPassword.vue";
import { InputPasswordProps } from "./ti-input-password-types";
import { TiInputPasswordMeta, en_us, zh_cn } from "./ti-input-password-meta";
const COM_TYPE = "TiInputPassword";

const TiInputPasswordInfo: TiComInfo = {
  ...TiInputPasswordMeta,
  com: TiInputPassword,
  install: (app: App) => {
    app.component(COM_TYPE, TiInputPassword);
  },
};

export * from "./support";
export * from "./ti-input-password-types";
export { TiInputPassword, TiInputPasswordInfo };
