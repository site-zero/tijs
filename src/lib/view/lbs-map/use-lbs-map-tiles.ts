import L from "leaflet";
import _ from "lodash";
import {
  getLbsMapStdTileLayer,
  isLbsMapStdTileType,
  LbsMapDrawContext,
  LbsMapProps,
  LbsMapStdTileType,
  LbsMapTileLayer,
  LbsMapTileLayerInput,
  LbsMapValueCoords,
} from "./ti-lbs-map-types";

/**
 * 解析最终挂载的内置/自定义瓦片输入列表。
 * useTileLayer 与 getBaseTileCoords 共用同一解析结果，保证缺省瓦片与坐标基线一致。
 */
export function resolveLbsMapTileLayerInputs(
  props: Pick<LbsMapProps, "valueCoords" | "tileLayer">
): LbsMapTileLayerInput[] {
  if (!props.tileLayer || _.isEmpty(props.tileLayer)) {
    const coords = props.valueCoords ?? "WGS84";
    return [
      (
        {
          GCJ02: "QQ_VECTOR_NOTE",
          BD09: "GAODE_VECTOR",
          WGS84: "GOOGLE_VECTOR_CN",
        } as Record<LbsMapValueCoords, LbsMapStdTileType>
      )[coords],
    ];
  }
  return _.isArray(props.tileLayer) ? props.tileLayer : [props.tileLayer];
}

export function useTileLayer(
  props: Pick<LbsMapProps, "valueCoords" | "tileLayer">,
  _dc: LbsMapDrawContext
) {
  // 防空
  if (!_dc.$map) {
    console.warn("Map is not initialized, cannot add tile layers.");
    return;
  }
  const tileLayerList = resolveLbsMapTileLayerInputs(props);

  // 循环处理瓦片层
  for (let it of tileLayerList) {
    createTileLayer(it).addTo(_dc.$map!);
  }
}

function createTileLayer(tileLayer: LbsMapTileLayerInput) {
  let tile: LbsMapTileLayer;
  if (isLbsMapStdTileType(tileLayer)) {
    tile = getLbsMapStdTileLayer(tileLayer);
  } else {
    tile = _.cloneDeep(tileLayer);
  }
  return L.tileLayer(tile.url, tile.options ?? {});
}
