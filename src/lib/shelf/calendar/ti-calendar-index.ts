import { CalendarProps, TiComInfo, TiComRace } from "@site0/tijs";
import { App } from "vue";
import TiCalendar from "./TiCalendar.vue";
import { TiCalendarMeta, en_us, zh_cn } from "./ti-calendar-meta";
const COM_TYPE = "TiCalendar";

const TiCalendarInfo: TiComInfo = {
  ...TiCalendarMeta,
  com: TiCalendar,
  install: (app: App) => {
    app.component(COM_TYPE, TiCalendar);
  },
};

export * from "./ti-calendar-types";
export { TiCalendar, TiCalendarInfo };
