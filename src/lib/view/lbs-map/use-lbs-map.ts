import L from "leaflet";
import _ from "lodash";
import { IconInput, LogicType } from "../../../_type";
import { Icons, Num } from "../../../core";
import { useKeep } from "../../_features";
import { translateCoordsForLatlngObj } from "./gis/use-lbs-coords";
import { tidyLatLngData } from "./gis/use-lbs-support";
import { resolveLbsMapTileLayerInputs } from "./use-lbs-map-tiles";
import {
  getLbsMapStdTileLayer,
  isLngLatObj,
  isLngLatTuple,
  isLbsMapStdTileType,
  LngLatObj,
  LbsMapData,
  LbsMapDrawContext,
  LbsMapEditMarkerIconOptions,
  LbsMapEmitter,
  LbsMapProps,
  LbsMapTileLayer,
  LbsMapValueCoords,
  LbsMapValueType,
} from "./ti-lbs-map-types";

export type LbsMapApi = ReturnType<typeof useLbsMap>;

export type LbsMapIconOptions = {
  // 整体大小，默认 32
  size?: number;
  className?: any;
  color?: LogicType;
  // 图标大小: [24, 41]
  iconSize?: [number, number];
  // 锚点位置: [12, 41]
  iconAnchor?: [number, number];
  // 显示阴影
  shadow?: boolean | string;
  // 阴影大小: [41, 41]
  shadowSize?: [number, number];
  // 阴影锚点: [12, 41]
  shadowAnchor?: [number, number];
};

/**
 * 该函数用于初始化 LBS 地图相关功能，处理地图的图标、坐标转换、事件响应等操作。
 *
 * @param props - LBS 地图的属性配置
 * @param _dc - LBS 地图的绘制上下文
 * @param emit - 用于触发事件函数
 * @returns 返回一个包含各种地图操作方法的接口对象
 */
export function useLbsMap(
  props: LbsMapProps,
  _dc: LbsMapDrawContext,
  emit: LbsMapEmitter
) {
  //--------------------------------------------
  // 初始化设置基础瓦片层坐标系
  _dc.baseTileCoords = getBaseTileCoords(props);
  //--------------------------------------------
  // 持久化
  //--------------------------------------------
  const _keep = useKeep(props.keepZoomBy);
  function loadLocalZoom() {
    _dc.geo.value.zoom = _keep.loadNumber(props.zoom);
  }
  //--------------------------------------------
  // 帮助方法
  //--------------------------------------------
  function Icon(
    urlOrIcon: IconInput,
    options: LbsMapEditMarkerIconOptions = {}
  ) {
    if (!urlOrIcon) return new L.Icon.Default();

    let {
      size = 32,
      className,
      color = "primary",
      iconSize = [24, 41],
      iconAnchor = [12, 41],
      shadow = true,
      shadowSize = [41, 41],
      shadowAnchor = [12, 41],
    } = options;

    // Eval the icon
    let icon = Icons.toIconObj(urlOrIcon);

    // Font / Emoji / Inline SVG
    if (icon.type !== "image" && !(icon.type === "svg" && icon.link !== false)) {
      let html = Icons.iconHtml(icon);
      let ansz = size / 2;
      return L.divIcon({
        className: `ti-gsi-mark-icon 
                        is-size-${size} 
                        is-color-${color}
                        ${shadow ? "has-shadow" : ""}`,
        html,
        iconSize: [size, size],
        iconAnchor: [ansz, ansz],
      });
    }

    // Image / linked SVG Icon
    const src = Icons.toIconSrc(icon as any);
    const cleanUrl = src.split(/[?#]/)[0];
    let shadowUrl: string | undefined = undefined;
    if (shadow && !/^data:/i.test(src)) {
      if (_.isBoolean(shadow)) {
        const idx = cleanUrl.lastIndexOf(".");
        if (idx > 0) {
          shadowUrl = `${cleanUrl.slice(0, idx)}-shadow.${cleanUrl.slice(idx + 1)}`;
        }
      } else {
        shadowUrl = shadow;
      }
      if (shadowUrl) shadowUrl = GetIconSrc(shadowUrl);
    }
    return L.icon({
      iconUrl: GetIconSrc(src),
      className,
      iconSize,
      iconAnchor,
      shadowUrl,
      shadowSize,
      shadowAnchor,
    });
  }
  //--------------------------------------
  function GetIconSrc(src: string) {
    if (/^(https?:\/\/|\/|data:|blob:)/i.test(src)) {
      return src;
    }
    return `${props.imageIconBase ?? ""}${src}`;
  }
  //--------------------------------------
  function GeoStr(v?: number) {
    if (_.isUndefined(v)) return "";

    let p = props.displayPrecision ?? 6;
    let s = "" + Num.precise(v, p);
    let ss = s.split(".");
    ss[1] = _.padEnd(ss[1], p, "0");
    return ss.join(".");
  }
  //--------------------------------------
  function GeoPointStr(obj?: LngLatObj) {
    if (!obj) {
      return "";
    }
    let ss = [GeoStr(obj.lat), GeoStr(obj.lng)];
    return ss.join(", ");
  }
  //--------------------------------------
  function getValueType(): LbsMapValueType {
    if (props.valueType) {
      return props.valueType;
    }
    let mapData = _dc.mapData.value;
    // 默认采用 obj
    if (!mapData) {
      return "obj";
    }
    // 自动判断值的类型
    if (isLngLatObj(mapData)) {
      return "obj";
    }
    if (isLngLatTuple(mapData)) {
      return "tuple";
    }
    // 数组的话，深入看一看是那种类型
    else if (_.isArray(mapData)) {
      if (isLngLatObj(mapData[0])) {
        return "obj-list";
      }
      if (isLngLatTuple(mapData[0])) {
        return "tuple-list";
      }
    }
    // 其他就认为 GEOJSON
    return "geojson";
  }
  //--------------------------------------
  // 数据转换方法
  //--------------------------------------
  function trans_obj_from_tiles_to_value(obj: LngLatObj) {
    return translateCoordsForLatlngObj(
      _dc.baseTileCoords,
      props.valueCoords ?? "WGS84",
      obj
    );
  }
  function trans_obj_from_value_to_tiles(obj: LngLatObj) {
    return translateCoordsForLatlngObj(
      props.valueCoords ?? "WGS84",
      _dc.baseTileCoords,
      obj
    );
  }
  //--------------------------------------
  // 地图控制方法
  //--------------------------------------
  function fitView() {
    const { $map } = _dc;
    if (!$map) return;

    // 准备地图数据
    let mapData = _dc.mapData.value;
    let valueType = getValueType();

    // 获取当前缩放
    let mapZoom = $map.getZoom();

    // 准备移动地图的方法
    const __move_to = (center: L.LatLngExpression) => {
      if (props.flyToOptions) {
        $map.flyTo(
          center,
          mapZoom,
          _.assign({ animate: true, duration: 0.5 }, props.flyToOptions)
        );
      } else {
        $map.setView(
          center,
          mapZoom,
          _.assign({ animate: true, duration: 0.5 }, props.moveToOptions)
        );
      }
    };

    // 根据类型自动移动地图中心点
    if ("obj" == valueType) {
      __move_to(mapData as LngLatObj);
    }
  }

  //--------------------------------------
  // 响应事件
  //--------------------------------------
  function OnMapMove(_evt: L.LeafletEvent) {
    let { $map } = _dc;
    if (!$map) {
      return;
    }
    //console.log("map move", $map.getZoom());
    let now = Date.now();
    let bou = $map.getBounds();
    _dc.geo.value = {
      zoom: $map.getZoom(),
      center: bou.getCenter(),
      SW: bou.getSouthWest(),
      SE: bou.getSouthEast(),
      NE: bou.getNorthEast(),
      NW: bou.getNorthWest(),
      W: bou.getWest(),
      E: bou.getEast(),
      S: bou.getSouth(),
      N: bou.getNorth(),
    };
    // Keep zoom in local
    if (_keep.enabled) {
      _keep.save(_dc.geo.value.zoom);
    }
    // If cooling, notify
    if (!_dc.is_check_cooling && _dc.cooling > 0) {
      _dc.is_check_cooling = true;
      window.setTimeout(() => {
        checkMoveCooling();
      }, _dc.cooling + 10);
    }
    // lastMove for cooling
    _dc.lastMove = now;
  }
  //--------------------------------------
  function OnMapPointerClick(evt: L.LeafletMouseEvent) {
    _dc.pointerClick.value = evt.latlng;
  }
  //--------------------------------------
  function OnMapPointerMove(evt: L.LeafletMouseEvent) {
    _dc.pointerHover.value = evt.latlng;
  }

  //--------------------------------------
  // 通知改动
  //--------------------------------------
  function checkMoveCooling() {
    let now = Date.now();
    let isCooling = now - _dc.lastMove > _dc.cooling;
    if (isCooling || !_dc.lastMove) {
      _dc.is_check_cooling = false;
      //console.log("notify map move", this.geo)
      emit("map:move", _dc.geo.value);
    } else {
      window.setTimeout(() => {
        checkMoveCooling();
      }, _dc.cooling / 2);
    }
  }
  //--------------------------------------
  function notifyChange(change: LbsMapData) {
    let delta = tidyLatLngData(change, props.valuePrecision);
    if (!_.isEqual(delta, props.value)) {
      emit("change", delta);
    }
  }

  //--------------------------------------
  // 返回特性
  //--------------------------------------
  return {
    loadLocalZoom,
    Icon,
    GetIconSrc,
    GeoStr,
    GeoPointStr,
    getValueType,
    // 数据转换方法
    trans_obj_from_tiles_to_value,
    trans_obj_from_value_to_tiles,
    // 地图控制方法
    fitView,
    // 响应事件
    OnMapMove,
    OnMapPointerClick,
    OnMapPointerMove,
    // 通知改动
    checkMoveCooling,
    notifyChange,
  };
}

export function getBaseTileCoords(props: LbsMapProps): LbsMapValueCoords {
  const tl = _.first(resolveLbsMapTileLayerInputs(props));
  if (!tl) {
    return "WGS84";
  }
  let tile: LbsMapTileLayer | undefined;
  if (isLbsMapStdTileType(tl)) {
    tile = getLbsMapStdTileLayer(tl);
  } else if (typeof tl === "object") {
    tile = tl;
  }
  return tile?.coords ?? "WGS84";
}
