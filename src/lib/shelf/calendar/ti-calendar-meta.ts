import type { CalendarProps } from "./ti-calendar-types";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import type { App } from "vue";
import type { ComGroup } from "../../../core/load-mode";

export const COM_TYPE = "TiCalendar";
export const en_us = {
  "com-name": "Calendar",
};
export const zh_cn = {
  "com-name": "日历",
};

/** TiCalendar 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiCalendarMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "fas-calendar-days",
  race: TiComRace.SHELF,
  name: COM_TYPE,
  text: "i18n:ti-calendar-com-name",
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    margin: "10px auto",
    width: "min-content",
  },
  defaultProps: "simple",
  exampleProps: [
    {
      name: "simple",
      text: "i18n:simple",
      comConf: {
        width: "280px",
        height: "260px",
        value: "2025-08-16",
        cellRadius: "t",
      } as CalendarProps,
    },
  ],
  group: "schedule" as const,
};