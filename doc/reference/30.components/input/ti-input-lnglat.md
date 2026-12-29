---
title: TiInputLngLat 经纬度
keywords: [经纬度, 坐标, lnglat, TiInputLngLat, 地图选点, 地图编辑器, INPUT]
status: done
---

# TiInputLngLat 经纬度

## 介绍

`TiInputLngLat` 是输入类（`INPUT`）的经纬度录入控件：上下两个数字框分别显示经度、纬度，
右侧一个操作条提供「地图选点 / 复制 / 清空」。点击地图选点按钮会打开地图编辑器，在地图上
拖拽标记点或移动地图中心点来落定坐标，再写回数值框。

使用时需要注意：

- **元组输入与 legacy 输出顺序不同（最重要）**：输入解析按 `[lng, lat]`（`lnglatTupleToObj` 解构 `[lng, lat, alt]`），且 `isLngLatTuple` **只认长度恰好为 2、前两项均为 number 的数组**（长度 3 的数组即使第三项是 `undefined` 也返回 `false`）。但缺省 / 传 `tupleOrder: "lat-lng"` 的 legacy 元组输出是 **`[lat, lng, alt]`（长度 3，经纬对调且多带第三元）**。
- **受控写回后果**：legacy 元组输出 `[lat, lng, alt]` 写回 `:value` 后不满足 `isLngLatTuple`，两个数值框都会变空（`lat` / `lng` 均回退 `undefined`）；下一轮手打会落到 `{ lat: 0, lng: 0 }` 兜底基准再叠加本次修改（实测再输纬度 `40.1` 输出 `[40.1, 0, undefined]`）。因此 legacy tuple 不能把输出原样喂回 `:value` 当往返契约。
- **新用户推荐**：需要元组往返时显式传 `valueType: "tuple"` + `tupleOrder: "lng-lat"`（下方最小例即推荐模式），输出规范二元组 `[lng, lat]`，可直接写回 `:value`；或使用对象形态 `{ lat, lng }`。
- 坐标系 `valueCoords` 组件自身未设 `withDefaults`，未传时透传给地图按默认 `WGS84` 处理（类型注释默认 `WGS84`），国内火星坐标系传 `GCJ02`。
- 精度与手打：`valuePrecision` 只传给地图选点弹窗（地图未收到时默认 **8** 位小数，不是 6）；**手打输入不做小数位舍入**。`canInput` 默认 `false`，为 `false` 或 `readonly` 时数值框只读，须走地图选点。

源码目录：`src/lib/input/lnglat/`。

## 例子

### JSON 配置

```json
{
  "value": [116.402893, 39.968706],
  "valueType": "tuple",
  "tupleOrder": "lng-lat",
  "canInput": true
}
```

### Vue 标签调用

```xml
<TiInputLngLat
  :value="[116.402893, 39.968706]"
  value-type="tuple"
  tuple-order="lng-lat"
  :can-input="true"
  @change="onChange"
/>
```

上面是推荐显式模式：输入 `[lng, lat]`，`change` 输出也是 `[lng, lat]` 二元组。外层用受控写法 `:value="pos"` + `@change="v => pos = v"` 写回即可闭环（本组件走 `value` + `change`，未声明 `modelValue` / `update:modelValue`，不要写裸 `v-model` 或 `v-model:value`）。

## 控件参数

### 数据

- **`value`（`LbsMapValue`，无默认值）**：当前坐标；对象 `{ lat, lng, alt? }` 或元组。**元组输入必须是恰好 2 个元素的 `[lng, lat]`**（`LngLatTuple` 类型签名虽写作 `[number, number, number?]`、历史注释有 `[lat, lng]` 字样，但运行时判定与解析实现均以「长度 2、`[lng, lat]`」为准）。
- **`valueType`（`"obj" | "tuple"`，无 `withDefaults` 默认）**：输出形态；未传时按 `props.value` 推断（`isLngLatObj` → `'obj'`，`isLngLatTuple` → `'tuple'`，都不满足回退 `'obj'`）。
- **`tupleOrder`（`"lng-lat" | "lat-lng"`，无默认值，新增可选参数）**：只作用于元组形态的 `change` 输出与全量复制（二者共用 `toLatLngValue`）。缺省或 `"lat-lng"` 保持 legacy `[lat, lng, alt]`（长度 3）；`"lng-lat"` 输出规范二元 `[lng, lat]`（满足 `isLngLatTuple`）。**不影响 `obj` 输出**，`obj` 输出恒为 `{ lat, lng }`（不保留 `alt`）。
- **`valuePrecision`（`number`，无组件默认值）**：地图选点弹窗的坐标精度，未传时地图内部默认补成 `8`；手打输入路径不读取它、不做精度舍入。
- **`valueCoords`（`LbsMapValueCoords`，未传时地图按 `"WGS84"`）**：值的坐标系，如 `WGS84`、`GCJ02`。

### 行为

- **`editPoint`（`"drag" | "pin"`，无默认值）**：地图编辑模式——`"drag"` 拖拽标记点选点，
  `"pin"` 移动地图中心选点。
- **`readonly`（`boolean`，无默认值）**：只读时两个数值输入框只读，地图选点按钮 `disabled` 且 `doEditPoint` 首行也有 `if (props.readonly) return` 守卫（不开弹窗），清空按钮 `disabled`。
- **`canInput`（`boolean`，默认 `false`）**：是否允许直接在数值框键入经纬度；只读下强制不可输入。
- **手打数值整理（`onUpdate`，legacy 不改）**：值为 `null` / `undefined` 时该坐标按 `0` 处理；否则 `val * 1` 转数字，`NaN` 兜底为 `-1`；不四舍五入。结果与 `props.value` 按 `_.isEqual` 相等时不发 `change`。
- **手打 `obj` 原地修改边界（legacy 不改）**：当 `props.value` 是对象时，`getLatLngObj()` 直接返回 `props.value` 原引用，`_.assign(lal, delta)` 会**就地修改 `props.value`**，随后 `_.isEqual(props.value, val)` 恒为真导致**不发出 `change`**（实测 `lng` 被改成 `118`、对象引用不变、0 次 emit）。手打场景建议使用元组 + `tupleOrder: "lng-lat"`，或使用地图选点（弹窗返回新对象 `re`，不经 `props.value` 引用，不受影响）。

### 外观

- **`boxAspect`（`BoxAspectProps`，无默认值）**：两个数值输入框的外观通道（字号、内边距、
  圆角等），默认 `boxFontSize: "s"`、`boxPadding: "m"`、`boxRadius: "s"`。
- **`mapOptions`（`LbsMapProps`，无默认值）**：地图编辑器的定制属性，如初始 `zoom`、
  `flyToOptions`、`keepZoomBy`（按 key 记忆缩放级别）。

### 回调

- **`actions`（`ActionBarItemRefer[]`，无默认值）**：定制右侧操作条按钮；内置快捷项
  `COPY`（复制）、`EDIT`（地图选点）、`CLEAR`（清空）。未声明时默认渲染一个下拉按钮，
  内含 `COPY / EDIT / CLEAR`。

### 嵌套

本组件未提供插槽。

### 事件

- **`change`**：载荷为 `LbsMapValue | null`；地图选点确认（取消不发）、`canInput` 下直接键入产生不同值时触发（`obj` 手打原地变异例外见「行为」节），清空时发 `null`。元组输出的元素顺序由 `tupleOrder` 决定。

> 本组件同时继承 `CommonProps`（`className`、`style`），字段含义见
> [共享 Props](../../10.concepts/02-common-props.md)。

## 更多例子

以下示例与注册表 `exampleProps` 一一对应。

### 拖拽编辑（`drag`）

**JSON 配置**

```json
{
  "value": { "lat": 39.968706, "lng": 116.402893 },
  "editPoint": "drag",
  "canInput": false,
  "mapOptions": { "flyToOptions": true }
}
```

**Vue 标签**

```xml
<TiInputLngLat
  :value="{ lat: 39.968706, lng: 116.402893 }"
  edit-point="drag"
  :can-input="false"
  :map-options="{ flyToOptions: true }"
/>
```

### 移动编辑（`pin`）

**JSON 配置**

```json
{
  "editPoint": "pin",
  "canInput": false,
  "valueCoords": "GCJ02",
  "valuePrecision": 8,
  "mapOptions": { "zoom": 15 }
}
```

**Vue 标签**

```xml
<TiInputLngLat
  edit-point="pin"
  :can-input="false"
  value-coords="GCJ02"
  :value-precision="8"
  :map-options="{ zoom: 15 }"
/>
```

### 自由编辑（`free`）

**JSON 配置**

```json
{
  "editPoint": "drag",
  "canInput": true,
  "mapOptions": { "keepZoomBy": "Demo-InputLngLat-Zoom" }
}
```

**Vue 标签**

```xml
<TiInputLngLat
  edit-point="drag"
  :can-input="true"
  :map-options="{ keepZoomBy: 'Demo-InputLngLat-Zoom' }"
/>
```

## 模式对照

**显式 legacy 元组对照（仅用于兼容旧消费者）**

```json
{
  "value": [116.402893, 39.968706],
  "valueType": "tuple",
  "tupleOrder": "lat-lng",
  "canInput": true
}
```

```xml
<TiInputLngLat
  :value="[116.402893, 39.968706]"
  value-type="tuple"
  tuple-order="lat-lng"
  :can-input="true"
  @change="onLegacyChange"
/>
```

上例不传 `tupleOrder` 效果完全相同：手打经度 `'117.5'` 发出 `[39.968706, 117.5, undefined]`（长度 3）。受控写回参考（仅对 `tupleOrder: "lng-lat"` 安全往返）：

```ts
import { ref } from 'vue';
import type { LbsMapValue } from '@site0/tijs';

export const pos = ref<LbsMapValue | undefined>([116.402893, 39.968706]);

export function onChange(v: LbsMapValue | null) {
  pos.value = v ?? undefined;
}
```

## 总结

`TiInputLngLat` 适合需要落到地图上的坐标录入：门店选址、设备打点、地址地理编码结果回写。
只需要展示坐标字符串时用 `TiLabel`；需要全屏地图选点而非小控件时，直接使用 `TiLbsMap`
视图组件。接入新代码时务必显式选择 `tupleOrder: "lng-lat"`（或 `obj`）避免 legacy `[lat, lng, alt]` 经纬对调；坐标系与地图精度要和后端约定一致，`WGS84` / `GCJ02` 混用会造成点位偏移，手打数值不做精度舍入。

## 延伸阅读

- **源码入口**
  - `src/lib/input/lnglat/ti-input-lnglat-index.ts` —— 注册表信息与示例配置。
  - `src/lib/input/lnglat/ti-input-lnglat-types.ts` —— `InputLngLatProps`、
    `InputLngLatEmitter`。
  - `src/lib/input/lnglat/TiInputLngLat.vue` —— 双数值框 + 操作条视图。
  - `src/lib/input/lnglat/use-input-lnglat-api.ts` —— 坐标更新、复制与地图选点接线。
- **相关文档**
  - 地图视图组件：[TiLbsMap 地图](../view/ti-lbs-map.md)。
  - 共享 Props：[共享 Props](../../10.concepts/02-common-props.md)。
