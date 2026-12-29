---
title: TiLbsMap 地图
keywords: [地图, lbs, TiLbsMap, 经纬度, leaflet, 定位, 标记点, 视图]
status: draft
---

# TiLbsMap 地图

## 介绍

`TiLbsMap` 是视图类（`VIEW`）的 Leaflet 地图组件，源码目录 `src/lib/view/lbs-map/`。它在底图上按 `valueType` 解析坐标数据、按 `displayType` 绘制点/线/面/圆等图形，并提供单点或多点拖拽编辑与信息栏。组件在注册表中通过 `defineAsyncComponent` 异步加载（`ti-lbs-map-index.ts`），异步 chunk 下载未完成时显示固定文字 `Loading TiLbsMap.vue...`（加载组件模板里 `${COM_TYPE}` 插值为 `TiLbsMap`），加载失败显示 `Fail to async load TiLbsMap.vue`。

使用前必须知道：

- **坐标链分两段**：组件先把外部 `value` 从 `valueCoords`（缺省 `"WGS84"`）转换到**底图坐标系 `baseTileCoords`** 再交给 Leaflet 绘制；底图坐标系取自实际挂载瓦片配置的 `coords`（缺省取默认瓦片配置的 `coords`，自定义瓦片未写 `coords` 时按 `"WGS84"`）。
- **支持组合有明确边界**：`GeoJSON` 输入和所有 `GeoJson` 显示分支当前**全部未实现并抛错**；`Cluster` 依赖外部插件副作用挂载 `L.markerClusterGroup`，组件源码本身未引入该插件，不列入开箱支持矩阵。单点 `obj` + `Circle` 已接通圆形绘制（见支持矩阵）。
- 地图 `<main>` 容器需要明确的宽高才能正常显示。`props.loadingRoadblock` 虽然传给内部 `TiLoading`，但 `_dc.loading` 在源码中初始化 `false` 后没有任何赋值改真的路径，因此该加载标牌**当前不会显示**。

### `valueType × displayType` 支持矩阵

下表是本组件**开箱可调用且不抛「不支持」异常**的组合边界（矩阵单元格含义：「可用」直接路由到绘制函数；「注」有特定坐标/渲染细节；「未实现」源码直接 `throw`，不列入支持能力）。

| valueType \ displayType | Point | Polyline | Polygon | Rectangle | Circle | GeoJson | Cluster |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `obj` | 可用 | 未实现 | 未实现 | 未实现 | 可用 | 未实现 | 未实现 |
| `tuple` | 可用 | 未实现 | 未实现 | 未实现 | 注 C | 未实现 | 未实现 |
| `obj-list` | 可用 | 可用 | 可用 | 注 R | 注 C | 未实现 | 见聚合说明 |
| `tuple-list` | 可用 | 可用 | 注 P | 注 R | 注 C | 未实现 | 见聚合说明 |
| `geojson` | 未实现 | 未实现 | 未实现 | 未实现 | 未实现 | 未实现 | 未实现 |

- **「未实现」格子同步抛错**（形如 `` `Polyline not support for valueType=[obj]` ``），无兜底绘制。`displayType="GeoJson"` 对任何 `valueType` 都抛；`valueType="geojson"` 对全部 7 个 `displayType` 都抛，`initMapView` 算中心也抛 `"Not implement geojson get center"`。类型联合虽声明 `geojson`/`GeoJson`，能力清单已撤下。
- **`obj + Circle`（已接通）**：直接画 `L.circle`；`circleRadius` 为 `null`/`undefined` 时自动补 `10`（米），显式正数用显式值，`circleRadius: 0` 防空静默不画。这是唯一自动补 `10` 的分支。
- **注 C（其余 Circle）**：`tuple` / `obj-list` / `tuple-list` 画圆**必须显式传 `circleRadius > 0`**，否则 `draw_point_as_circle`/`draw_list_as_circle` 直接 `return` 不画。`draw_list_as_circle` 对每个圆传 `autoFitBounds=false`，列表圆不触发 fitBounds。
- **注 P（`tuple-list` Polygon）**：`draw_tuple_list_as_polygon` 实际调 **`L.polyline`**（折线不闭合填充），合并 `polylineOptions`+`polygonOptions`。为保 legacy 视觉不改；需闭合多边形请用 `obj-list`（走 `L.polygon`）。
- **注 R（Rectangle）**：只取 `latlngs` 前两项 `[SW, NE]`（少于 2 点会解构出 `undefined`），`showMarker` 为真仍画列表点。选项依次合并 `polylineOptions`、`polygonOptions`、`rectangleOptions`，默认色 `#08F`。
- **聚合（Cluster）不入开箱支持**：`obj-list`/`tuple-list` 调 `(L as any).markerClusterGroup()`，但 `draw-cluster.ts` **未 import `'leaflet.markercluster'`**；宿主未副作用导入插件（及 CSS）时抛 `TypeError`，其余 `valueType` 的 Cluster 直接 `throw`。

### `ts` 配置示例

```ts
import type { LbsMapProps } from '@site0/tijs';

export const gcj02MapConf: LbsMapProps = {
  valueType: 'obj',
  displayType: 'Circle',
  valueCoords: 'GCJ02',
  circleRadius: 500,
  value: { lng: 116.46331, lat: 39.962606 },
  zoom: 12,
};

export const polylineMapConf: LbsMapProps = {
  valueType: 'tuple-list',
  displayType: 'Polyline',
  valueCoords: 'WGS84',
  value: [
    [39.907576, 116.391275],
    [39.916667, 116.397222],
  ],
};
```

上面元组坐标顺序为 **`[lat, lng]`**（先纬度后经度），与绘制函数 `draw_tuple_as_point` 解构 `[lat, lng]` 以及元组坐标转换 `translateCoordsForLatlngTuple` 一致；`isLngLatTuple` 判定还要求数组长度严格等于 `2` 且两项为数字，三元素带 `alt` 元组不被 `isLngLatTuple` 识别为合法元组。

## 例子

### JSON 配置

```json
{
  "valueCoords": "WGS84",
  "valueType": "obj",
  "displayType": "Point",
  "zoom": 12,
  "value": {"lng":116.391275,"lat":39.907576},
  "showInfo": {"zoom":true,"center":true,"pointerHover":true}
}
```

### Vue 标签调用

```xml
<TiLbsMap value-coords="WGS84" value-type="obj" display-type="Point" :zoom="12" :value="{ lng: 116.391275, lat: 39.907576 }" :show-info="{ zoom: true, center: true, pointerHover: true }" @change="onChange" />
```

## 控件参数

### 数据

- **`value`（`LbsMapData`，无默认值）**：主图层数据，格式必须与 `valueType` 匹配：`obj` 为 `{ lng, lat }`、`tuple` 为 `[lat, lng]`（2 个元素）、`obj-list` 为对象数组、`tuple-list` 为元组数组。`geojson` 类型值当前无绘制实现。
- **`valueType`（`"obj" | "obj-list" | "tuple" | "tuple-list" | "geojson"`，建议显式指定；未传时解析默认参数按 `"obj"`）**：`TiLbsMap` 的 `withDefaults` 并未写入 `valueType` 默认值。`getMapData` 内部 `evalMapData` 对未传的 `valueType` 走默认参数 `'obj'`（会把非 obj 数据按 `{lat,lng}` 读取），而 `getValueType()` 又试图根据已转换后的 `mapData` 推断类型——两者对省略 `valueType` 的非 `obj` 输入不一致，因此**除 `obj` 外务必显式传 `valueType`**。
- **`valueCoords`（`"WGS84" | "GCJ02" | "BD09"`，默认 `"WGS84"`）**：外部 `value` 与 `center` 的坐标系。默认 `"WGS84"` 不变；取值解释与默认输出规则见下文「坐标系与坐标链」。
- **`displayType`（`"Point" | "Polyline" | "Polygon" | "Rectangle" | "Circle" | "GeoJson" | "Cluster"`，绘制路由缺省 `"Point"`）**：主图层绘制方式。`GeoJson` 与 `geojson` 输入未实现；非默认绘制类型前先看支持矩阵。
- **`layers`（`LbsMapMarkerLayer | LbsMapMarkerLayer[]`，无默认值）**：**当前未接线**。只在类型里声明，`lbs-map` 源码没有任何 `props.layers` 消费；配置它不会叠加标记图层。多图层需求请宿主自行组合地图或待后续实现。
- **`center`（`LbsMapValue`，无默认值）**：初始中心点与缺省值兜底。作为初始视野中心时，`initMapView` 把 `center` 视为 `valueCoords` 坐标转换到底图坐标系（若 `center` 是 `obj` 对象坐标链正确）。注意当 `value` 为空且 `center` 存在时，`getMapData` 还会把 `center` 当作 `value` 的兜底主值参与绘制。当 `center` 传 `tuple` 时，`initMapView` 使用 `lnglatTupleToObj`（按 `[lng, lat]` 解构）会产生经纬颠倒，**建议 `center` 传 `{ lng, lat }` 对象形式**。
- **`circleRadius`（`number`，无全局 Prop 默认值；单位米）**：`obj + Circle` 分支未传时自动用 `10`；其余 `Circle` 分支未传或 `0` 时直接不画圆（源码无全局 Prop 默认 10）。

### 坐标系与坐标链（默认行为快照）

- 默认 `valueCoords = "WGS84"` 保持不变；`getBaseTileCoords` 现在与实际默认瓦片选择共用同一个解析函数 `resolveLbsMapTileLayerInputs`：
  - `valueCoords="WGS84"` 且未传 `tileLayer`：默认瓦片 `GOOGLE_VECTOR_CN`（`coords: "WGS84"`），`baseTileCoords = "WGS84"`。
  - `valueCoords="GCJ02"` 且未传 `tileLayer`：默认瓦片 `QQ_VECTOR_NOTE`（`coords: "GCJ02"`），`baseTileCoords = "GCJ02"`（当前基线取默认瓦片坐标系；早期版本曾硬编码 `"WGS84"`，导致 GCJ02 值先被转成 WGS84 再画到 GCJ02 腾讯图上）。修复后 GCJ02 输入到绘制层为同系恒等转换。
  - `valueCoords="BD09"` 缺省 `tileLayer`：默认瓦片仍 `GAODE_VECTOR`（`coords:"GCJ02"`），`baseTileCoords` 修后随之为 `"GCJ02"`。内置表**无 `coords:"BD09"` 瓦片**，且换算表 `BD09 → GCJ02` 为 `SAME_COORDS` 恒等（保 legacy 未改），故 BD09 值画高德瓦片仍有偏移。建议显式 BD09 自定义瓦片 `{ url, coords:"BD09" }` 或 `tileLayer="OPENSTREAT"` 等 WGS84 瓦片（走真实 `BD09→WGS84`）。
- **显式 `tileLayer`**：传一个字符串、自定义对象或数组；数组和单值最终都规范化成数组交给 `useTileLayer` 逐个挂载，而 `baseTileCoords` 取**第一个**瓦片项的 `coords`（自定义对象未写 `coords` 时取 `"WGS84"`，内置名称查表 `getLbsMapStdTileLayer`）。显式 `tileLayer` 的坐标系与 `valueCoords` 不同时，绘制数据按 `valueCoords → baseTileCoords` 转换；若传显式瓦片 `tileLayer: []` 空数组，`_.isEmpty([])` 为真，仍按缺省瓦片处理。
- 同系转换恒等；境外（`outOfChina`）`WGS84 → GCJ02` 返回原值；`BD09 → GCJ02` 为 `SAME_COORDS`（见上）。
- **初始中心 `initMapView`**：优先 `props.center`；无 `center` 且 `valueType` 为 `obj`/`tuple` 有 `value` 时取 `props.value`；否则默认北京 `{ lat: 39.907576, lng: 116.391275 }`（按 `valueCoords` 转底图系），初始用 `setView`。`$map` 分支末尾直接 `return`，其后列表初始 `fitBounds` 代码不可达。
- **`change` 与 `map:move` 默认输出坐标值不变**：
  - `change` 走 `notifyChange` → `tidyLatLngData(change, props.valuePrecision)`（`valuePrecision` 默认 `8`）：对象输出只保留 `{ lng, lat }` 两个键并四舍五入到精度位；元组输出为 `[round(第1项), round(第2项)]`（元素位置不变，保持输入的 `[lat, lng]` 顺序；额外第三元素会被丢掉）；列表输出为上述精简坐标的新数组——**列表项上原有的其他业务字段在 `change` 载荷里会被裁掉**，宿主收到后需自行按行位置/ID 合并回原业务对象。
  - `drag` 拖拽结束先把 marker 经纬度从 `baseTileCoords` 转成 `valueCoords` 再输出 `change`（单点 `obj` 输出 `{lng,lat}`，单点 `tuple` 经 `convert` 输出 `[lat,lng]`）。`obj-list` / `tuple-list` 的 `Point` 绘制函数**也支持 `editPoint="drag"`**（不限于单点，T09 旧描述偏窄）：拖动单个标记会克隆 `props.value`、替换对应下标项后发出整个列表 `change`。只有 `pin` 分支仅在单点 `draw_obj_as_point` 中接线。
  - `notifyChange` 会把精度处理后的结果与当前 `props.value` 做 `_.isEqual`：完全相等时不发 `change`（例如拖拽回原点且原值已按同样精度取整）。
  - `map:move` 发出的是 `_dc.geo.value` 对象本身（含 `zoom`、`center`、`SW`、`SE`、`NE`、`NW`、`W`、`E`、`S`、`N`），这些 `LatLng`/经纬度数值来自 Leaflet `$map.getBounds()`，属于**底图瓦片坐标系**值，没有做 `baseTileCoords → valueCoords` 逆转换（legacy 行为保持不变）。默认 `WGS84` 值 + 默认 `WGS84` 瓦片时与 `value` 同为 WGS84。
  - `pin` 仅在 `valueCoords === baseTileCoords` 时换算恒等可靠；跨坐标系时 `move` 内重复做 `value→tiles`、`moveend` 又直接以底图中心发 `change`（未做 `tiles→value`），为不改输出语义的 legacy 缺陷，**跨系请用 `drag`**。`pin` 每次重绘追加 `move`/`moveend` 监听不清理旧监听。

### 行为

- **`editPoint`（`"none" | "drag" | "pin"`，默认 `"none"`）**：`drag` 支持 `obj` 单点及列表 `Point` 绘制路径；`pin` 只在 `draw_obj_as_point` 内挂监听（单点 `obj` / `tuple` 及开启 `showMarker` 的单圆辅助 marker 等）。非绘制点路径不生效。
- **`minZoom` / `maxZoom`（`number`；`minZoom` 无组件默认值，`maxZoom` 默认 `18`）**：透传给 `L.map` 的缩放范围（`minZoom` 未传即 `undefined`，由 Leaflet 自身默认处理；类型注释里的 `minZoom` 默认 `1` 与代码 `withDefaults` 不一致，以代码为准）。
- **`zoom`（`number`，默认 `10`）**：初始缩放级别（若启用 `keepZoomBy` 且本地有记录，`loadLocalZoom` 会把 `_dc.geo.value.zoom` 设为本地值，`initMap` 优先用 `geo.zoom ?? props.zoom`）。
- **`keepZoomBy`（`KeepInfo`，无默认值）**：持久化最后缩放级别；`OnMapMove` 每次触发（不论 `cooling` 是否为 0）都会在 `_keep.enabled` 时 `save(zoom)`。
- **`autoFitBounds`（`boolean`，无默认值）**：单 `Circle` 及 `Polyline`/`Polygon`/`Rectangle` 在它为真时调 `$map.fitBounds(图形.getBounds(), props.fitBoundsOptions)`；**`Point`/`Cluster` 不调 `fitBounds`**（`multi-markers` 的 `autoFitBounds:true` 对 Point 无效），列表 `Circle` 逐圆传 `false` 不 fitBounds。
- **`fitBoundsBy`（`Vars`，无默认值）**：**当前未接线**。源码仅声明类型，从不读取；配置了没有任何效果。真正传给 `$map.fitBounds` 的是下面的 `fitBoundsOptions`。
- **`fitBoundsOptions`（`L.FitBoundsOptions`，无默认值）**：当上述绘制函数实际触发 `fitBounds` 时透传给 Leaflet `$map.fitBounds(bounds, options)`。
- **`cooling`（`number`，未传时运行期冷却值回退为 `0`）**：**`map:move` 事件的冷却开关与静默阈值（毫秒），本次已接线到 `_dc.cooling`**。Prop 本身未写进 `withDefaults`（组件实例 `props.cooling` 未传仍是 `undefined`），绘制上下文 `_dc.cooling` 初始化为 `props.cooling ?? 0` 并 `watch` 跟随更新：
  - **默认不发 `map:move`**：未传 `cooling`、`cooling: 0` 或负值时，`_dc.cooling <= 0`，`OnMapMove` 只更新 `_dc.geo` 和本地 zoom 缓存，**绝不发出 `map:move`**（当前版本严格保持这个默认回退 `0`，没有采用旧文档误写的 `500`）。
  - **显式 `cooling > 0` 尾部静默（防抖）语义**：每次 `move` 立即更新 `_dc.geo.value` 并记 `lastMove=Date.now()`；不在检查期（`!is_check_cooling`）则排 `cooling+10`ms 首查。检查条件 `Date.now()-lastMove > cooling`（**严格大于**）：满足则复位 `is_check_cooling=false` 并发**一次** `map:move`，否则每 `cooling/2`ms 复查。连续移动只合并为一次尾部事件，停手后新周期可再发。
  - **有界边界**：`watch` 只改 `_dc.cooling` 不清已排 `setTimeout`；若在尚有未决检查定时器时把 `cooling` 从 `>0` 改回 `0`，旧定时器触发检查时会因阈值变 `0` 再补发一次迟到 `map:move` 后停止（有界不多发，不会循环发）。
- **`flyToOptions`（`L.ZoomPanOptions | boolean`，无默认值）**：值变化触发 `fitView` 且 `valueType` 为 `"obj"` 时，若它为**真值**（含 `true`），调用 `$map.flyTo(center, mapZoom, _.assign({ animate: true, duration: 0.5 }, props.flyToOptions))`。传 `true` 时 `Object.assign` 不拷入自有键，等效使用 `{ animate: true, duration: 0.5 }`。
- **`moveToOptions`**（`L.ZoomPanOptions`，无默认值，不允许 `boolean`）：只有 `flyToOptions` 允许布尔值，`moveToOptions` 传 `true` 不符合 TS 类型。仅当 `flyToOptions` 为假值时，`fitView` 走 `$map.setView(center, mapZoom, _.assign({ animate: true, duration: 0.5 }, props.moveToOptions))`。两个选项都只在 `props.value` watch 触发的 `fitView`（且推断 `valueType === 'obj'`）中生效，初始 `initMapView` 不使用它们。
- **`valuePrecision`（`number`，默认 `8`）**：`change` 输出经纬度的 `Num.precise` 小数精度（组件 `withDefaults` 默认 `8`，与类型注释旧写的 `6` 不同）。
- **`displayPrecision`（`number`，无默认值；格式化函数回退 `6`）**：信息栏 `GeoStr` 显示经纬度的小数位数（`Num.precise` 后右侧补零到指定位数）。

### 外观

- **`tileLayer`（`LbsMapTileLayerInput | LbsMapTileLayerInput[]`，无默认值）**：可传内置名称字符串（如 `GAODE_ROADMAP`、`QQ_VECTOR_NOTE`、`OPENSTREAT`——内置键原名就是 `OPENSTREAT`，拼写少一个 `t`）、自定义 `{ url, options?, coords? }` 或其数组。缺省按 `valueCoords` 选内置瓦片：`WGS84 → GOOGLE_VECTOR_CN`、`GCJ02 → QQ_VECTOR_NOTE`、`BD09 → GAODE_VECTOR`。
- **`mapOptions`（`Vars`，无默认值）**：展开合并进 `L.map` 初始化参数，但模板固定后覆盖其中的 `zoomControl: true`、`attributionControl: false`、`zoom`、`minZoom`、`maxZoom`（源码在 `...(props.mapOptions || {})` 之后写死这几项，因此 `mapOptions.zoom` 等不能覆盖 Props 缩放值）。
- **`showInfo`（`LbsMapShowInfo`，无默认值）**：右下角信息栏。只要 `showInfo` 对象为真值就渲染信息栏容器；其中开关经默认值合并 `{ zoom: true, center: false, latRange: false, lngRange: false, pointerHover: false, pointerClick: false }` 再合入 `props.showInfo`——即传了 `showInfo` 但不写 `zoom` 时 `zoom` 仍显示为 `true`。
- **`loadingRoadblock`（`RoadblockProps`，无默认值）**：传给内部 `TiLoading` 的配置，但 `_dc.loading` 恒为 `false` 且无赋值点，当前不会触发显示。
- **`imageIconBase`（`string`，无默认值）**：相对图片图标前缀。仅当 `src` 不以 `http://`、`https://`、`/` 开头时拼 `` `${props.imageIconBase ?? ''}${src}` ``（未传时 `?? ''` 防空、直接用相对 `src` 不再拼 `undefined`；传了则与 legacy 逐字一致），绝对/根路径原样返回；`shadow:true` 推导的 `xxx-shadow.ext` 也走它。
- **`markerIcon` / `markerIconOptions`**：自定义标记图标 `IconInput`（支持字体图标生成 `L.divIcon` 或图片 `IconInput` 生成 `L.icon`；图片模式 `size` 选项默认 `32` 仅用于 divIcon 尺寸，图片用 `iconSize` 默认 `[24, 41]`、`iconAnchor` `[12, 41]`）。`markerIcon` 也会经 `Util.explainObj(obj, markerIcon, { evalFunc: true })` 支持按行数据解释，源码注释写「仅 pin 模式有效」不准确，普通 Point 绘制也会调用。
- **`markerPopup` / `markerPopupOptions`**：配置后绑定弹窗并立即 `.openPopup()`：字符串走内容、数组包 `<ul><li>`、普通对象生成 `<table>` 行（键经 `I18n.text`）、函数直传 `bindPopup`。TS 类型声明为 `PopupOptions`（与运行时字符串/数组分支不完全吻合，以 `LbsMapProps` 为准）；`markerPopupOptions`（`{offset}`，注释 `[0,-40]` 代码默认 `{}`）传 `bindPopup`，对象 `markerPopup` 不自动套 `offset`。
- **`markerOptions` / `polylineOptions` / `polygonOptions` / `rectangleOptions` / `circleOptions`（`L.*Options`，无默认值）**：透传 Leaflet 工厂。叠加序：`markerOptions` 叠 `{autoPan:true}`；多边形叠 `polylineOptions`+`polygonOptions`；圆叠 `polylineOptions`+`circleOptions`；矩形再叠 `rectangleOptions`；圆/多边形默认色 `#08F`。`showMarker` 在 `Polyline`/`Polygon`/`Rectangle`/单 `Circle` 为真时画顶点标记（缺省未设不画）。
- **顶层 `style` / `className`**：外层容器 class 为 `ti-lbl-map fit-parent`（源码原文是 `ti-lbl-map`，少一个 `s`），`className` 与 `style`（经 `CssUtils.toStyle`）分别合到该外层 `<div>` 的 `:class` 和 `:style` 上。

### 回调

本组件无自定义回调函数 Prop；图标与弹窗定制走 `markerIcon`（`IconInput`）与 `markerPopup`（见外观项）。

### 嵌套

本组件未提供插槽；内部结构固定为地图容器 `<main>`、可选信息栏 `.wgl-map-info` 与条件 `TiLoading`。`loadingRoadblock` 只是内部子组件参数，不是 slot。

### 事件

- **`change`**：拖拽定位（`drag` 的 `dragend`、`pin` 的 `moveend`）且精度归一后的新值与 `props.value` 不相等时触发，载荷为 `LbsMapData`（坐标系为 `valueCoords`；元组顺序、精度与列表裁剪规则见「坐标链」快照）。组件不会自动回写父组件的 `value`。
- **`map:move`**：**仅显式 `cooling > 0`** 且静默超 `cooling` ms 后触发，载荷 `_dc.geo.value`（`LBSMapGeo`：`zoom/center/SW/SE/NE/NW/W/E/S/N`）。未传 `cooling`（回退 0）时**不发**；只想要中心/zoom 展示可开 `showInfo`。事件名含冒号：模板写 `@map:move`，`h()`/JSX 监听 prop 须 `'onMap:move'`（`onMapMove` 不被匹配）。

> `CommonProps` 说明见 [共享 Props](../../10.concepts/02-common-props.md)；`style`/`className` 在本组件的落点已在上文列出。

## 更多例子

下面 3 项与 `ti-lbs-map-index.ts` 注册表 `exampleProps` **完整对应**（`comConf` 字段一致）：

### 简单地图（`simple`）

**JSON 配置**

```json
{
  "valueCoords": "WGS84",
  "zoom": 12,
  "value": {"lng":116.391275,"lat":39.907576},
  "valueType": "obj",
  "showInfo": {"zoom":true,"center":true,"pointerHover":true}
}
```

**Vue 标签**

```xml
<TiLbsMap value-coords="WGS84" :zoom="12" :value="{ lng: 116.391275, lat: 39.907576 }" value-type="obj" :show-info="{ zoom: true, center: true, pointerHover: true }" />
```

### 可拖拽点（`dragpoint`）

**JSON 配置**

```json
{
  "valueCoords": "GCJ02",
  "zoom": 12,
  "value": {"lng":116.46331,"lat":39.962606},
  "valueType": "obj",
  "editPoint": "drag",
  "showInfo": {"zoom":true,"center":true,"pointerHover":true},
  "flyToOptions": true
}
```

**Vue 标签**

```xml
<TiLbsMap value-coords="GCJ02" :zoom="12" :value="{ lng: 116.46331, lat: 39.962606 }" value-type="obj" edit-point="drag" :show-info="{ zoom: true, center: true, pointerHover: true }" :fly-to-options="true" @change="onChange" />
```

该示例未传 `tileLayer`：本次 H37 修复后默认选中 `QQ_VECTOR_NOTE`（`coords: "GCJ02"`）且 `baseTileCoords` 同为 `"GCJ02"`，初始与拖拽显示都在同一 GCJ02 底图坐标基线上（不再出现旧版转成 WGS84 画到 GCJ02 底图的错位）。`flyToOptions: true` 会在后续 `value` 被宿主更新触发 `fitView` 时走 `flyTo` 动画。示例默认未传 `cooling`，`map:move` 不发；拖拽点改值请监听 `change`。

### 多个标记点（`multi-markers`）

**JSON 配置**

```json
{
  "valueCoords": "GCJ02",
  "zoom": 12,
  "value": [{"lng":116.4026,"lat":39.9987},{"lng":116.391275,"lat":39.907576},{"lng":116.397222,"lat":39.916667},{"lng":116.407222,"lat":39.904722}],
  "valueType": "obj-list",
  "displayType": "Point",
  "markerOptions": {},
  "autoFitBounds": true,
  "showInfo": {"zoom":true,"center":true,"pointerHover":true}
}
```

**Vue 标签**

```xml
<TiLbsMap value-coords="GCJ02" :zoom="12" :value="points" value-type="obj-list" display-type="Point" :auto-fit-bounds="true" :show-info="{ zoom: true, center: true, pointerHover: true }" />
```

> 上方 `comConf` 与注册表 `multi-markers` 完整一致（含空对象 `markerOptions: {}`）。默认瓦片与基线均为 GCJ02；`autoFitBounds: true` 对 `Point` 当前不触发自动缩放，初始中心取默认北京坐标。

## 外部瓦片、Key 与网络风险

当前版本所有地图测试均为**离线测试**（stub Leaflet 图层/地图实例与假定时器），**没有请求任何外部瓦片服务、没有做真实浏览器渲染或网络限速验证**。以下风险**未在线核实**，使用者上线前必须自行实测：

- **HTTP 明文 URL 与 HTTPS 混合内容**：内置瓦片中 `GAODE_VECTOR`、`QQ_VECTOR_NOTE`、`GOOGLE_VECTOR_CN`、`GOOGLE_VECTOR`、`GOOGLE_SATElITE` 以及天地图 `TIANDITU_URL` 模板使用 `http://` 地址。部署在 HTTPS 页面下，浏览器可能按 mixed content 拦截或升级失败，导致底图空白。
- **硬编码天地图 `tk` 与配额**：内置天地图各 URL 的 `options.tk` 写死了固定 Key 字符串（`ti-lbs-map-types.ts`），其归属、配额、是否限域/失效**未核实**；商用部署建议自备 Key 并用自定义 `tileLayer`（或自行验证的 URL）替换。
- **第三方服务可用性**：`QQ_VECTOR_NOTE` 使用 `{ -y }`（TMS 倒置 y）参数与腾讯实时渲染路径、`GOOGLE_VECTOR_CN` 代码注释本身就写着「实际使用时需确认其有效性」、高德/Google/Carto/OSM 服务条款、跨域、Referer 限制与当前在线状态均未验证；`OPENSTREAT` 名称与地址沿用源码。
- **异步 chunk 网络加载**：`defineAsyncComponent` 的 loading/error 组件只有简单 `<div>` 文案（模板字符串标签，非用户 `content`），未做断网、弱网超时或 chunk 404 的真实浏览器测试。

## 总结

`TiLbsMap` 当前可靠的用法是**显式指定 `valueType`（`obj` / `tuple` / `obj-list` / `tuple-list`）+ 在支持矩阵内选 `displayType` + 配好 `valueCoords` 与匹配的瓦片 `coords`**。默认 `valueCoords` 为 `WGS84`；`GCJ02` 缺省瓦片与底图坐标基线已对齐到 `GCJ02`；`obj` 单点画圆已可用（自动补半径 10 米），但 `tuple`/列表画圆必须显式给 `circleRadius`，`tuple-list` 的 `Polygon` 当前画成折线。
## 延伸阅读

- **源码入口**
  - `src/lib/view/lbs-map/ti-lbs-map-index.ts` —— 注册表、`defineAsyncComponent` 与内置示例。
  - `src/lib/view/lbs-map/ti-lbs-map-types.ts` —— `LbsMapProps`、`LbsMapEmitter`、内置瓦片表 `LBS_MAP_DFT_TILES`。
  - `src/lib/view/lbs-map/TiLbsMap.vue` —— 视图接线、`_dc` 冷却与瓦片基线刷新。
  - `src/lib/view/lbs-map/use-lbs-map.ts` —— `useLbsMap`、`getBaseTileCoords`、图标路径与冷却事件实现。
  - `src/lib/view/lbs-map/use-lbs-map-tiles.ts` —— `resolveLbsMapTileLayerInputs` 与瓦片挂载。
  - `src/lib/view/lbs-map/use-lbs-map-view.ts`、`use-lbs-map-data.ts` —— 地图初始化、视野和 `getMapData` 坐标转换。
  - `src/lib/view/lbs-map/draw/` —— 各 `displayType` 绘制实现与路由矩阵。
- **相关文档**
  - 占位标牌（加载态）：[ti-roadblock](ti-roadblock.md)。
  - 加载标牌实现：[ti-loading](ti-loading.md)。
  - 坐标系换算源码：`src/lib/view/lbs-map/gis/use-lbs-coords.ts`（含 `translateCoordsForLatlngObj` 等函数）。
