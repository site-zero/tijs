import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from "../../lib-com-types";
import { LbsMapProps } from "./ti-lbs-map-types";
import type { ComGroup } from "../../../core/load-mode";

export const COM_TYPE = COM_TYPES.LbsMap;
export const en_us = {
  "com-name": "Map",
  "example-dragpoint": "Dragable Point",
  "example-multi-markers": "Multi Markers",
};
export const zh_cn = {
  "com-name": "地图",
  "example-dragpoint": "可拖拽点",
  "example-multi-markers": "多个标记点",
};

/** TiLbsMap 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiLbsMapMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "fas-map-location-dot",
  race: TiComRace.VIEW,
  name: COM_TYPE,
  text: "i18n:ti-lbs-map-com-name",
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  defaultProps: "simple",
  exampleProps: [
    //------------------- 简单
    {
      name: "simple",
      text: "i18n:simple",
      comConf: {
        valueCoords: "WGS84",
        zoom: 12,
        value: {
          lng: 116.391275,
          lat: 39.907576,
        },
        valueType: "obj",
        showInfo: {
          zoom: true,
          center: true,
          pointerHover: true,
        },
      } as LbsMapProps,
    },
    //------------------- 可拖拽点
    {
      name: "dragpoint",
      text: "i18n:ti-lbs-map-example-dragpoint",
      comConf: {
        valueCoords: "GCJ02",
        zoom: 12,
        value: {
          lng: 116.46331,
          lat: 39.962606,
        },
        valueType: "obj",
        editPoint: "drag",
        showInfo: {
          zoom: true,
          center: true,
          pointerHover: true,
        },
        flyToOptions: true,
      } as LbsMapProps,
    },
    //------------------- 多个标记点
    {
      name: "multi-markers",
      text: "i18n:ti-lbs-map-example-multi-markers",
      comConf: {
        valueCoords: "GCJ02",
        zoom: 12,
        value: [
          // 鸟巢
          { lng: 116.4026, lat: 39.9987 },
          // 颐和园（东宫门）
          { lng: 116.391275, lat: 39.907576 },
          // 天坛
          { lng: 116.397222, lat: 39.916667 },
          // 北京站
          { lng: 116.407222, lat: 39.904722 },
        ],
        valueType: "obj-list",
        displayType: "Point",
        // 这里用来设置marker 图标具体样式
        markerOptions: {},
        autoFitBounds: true,
        showInfo: {
          zoom: true,
          center: true,
          pointerHover: true,
        },
      } as LbsMapProps,
    },
  ],
  group: "map" as const,
};
