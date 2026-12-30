import { TiComInfo, TiComRace, TiEditRichProseProps } from "@site0/tijs";
import { App, defineAsyncComponent } from "vue";
import { COM_TYPES } from "../../../lib-com-types";
import { TiEditRichProseMeta } from "./ti-edit-rich-prose-meta";
const COM_TYPE = "TiEditRichProse";

const TiEditRichProse = defineAsyncComponent({
  loader: () => import("./TiEditRichProse.vue"),
  loadingComponent: {
    template: `<div>Loading ${COM_TYPE}.vue...</div>`,
  },
  errorComponent: {
    template: `<div>Fail to async load ${COM_TYPE}.vue</div>`,
  },
});

const TiEditRichProseInfo: TiComInfo = {
  ...TiEditRichProseMeta,
  com: TiEditRichProse,
  install: (app: App) => {
    app.component(COM_TYPE, TiEditRichProse);
  },
};

export * from "./ti-edit-rich-prose-types";
export { TiEditRichProse, TiEditRichProseInfo };
