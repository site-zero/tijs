import { InputBoxProps, TiComInfo, TiComRace } from "@site0/tijs";
import { App } from "vue";
import { MOCK_ANIMALS } from "./example/mock-animals";
import TiInputBox3 from "./TiInputBox3.vue";
import { TiInputBox3Meta, en_us, zh_cn } from "./ti-input-box3-meta";
const COM_TYPE = "TiInput";

const TiInputBox3Info: TiComInfo = {
  ...TiInputBox3Meta,
  com: TiInputBox3,
  install: (app: App) => {
    app.component(COM_TYPE, TiInputBox3);
  },
};

export * from "./_fea";
export * from "./ti-input-box3-types";
export { TiInputBox3 as TiInput, TiInputBox3Info as TiInputInfo };
