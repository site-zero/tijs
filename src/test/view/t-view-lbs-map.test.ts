// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { computed, createApp, h, nextTick, reactive, ref, unref } from 'vue';
import L from 'leaflet';
import { installTiComponents } from '@site0/tijs';
import TiLbsMap from '../../lib/view/lbs-map/TiLbsMap.vue';
vi.mock('../../index', async () => await import('@site0/tijs'));
import type { LbsMapDrawContext, LbsMapProps } from '../../lib/view/lbs-map/ti-lbs-map-types';
import { getBaseTileCoords, useLbsMap } from '../../lib/view/lbs-map/use-lbs-map';
import { resolveLbsMapTileLayerInputs, useTileLayer } from '../../lib/view/lbs-map/use-lbs-map-tiles';
import { getMapData } from '../../lib/view/lbs-map/use-lbs-map-data';
import { draw_map_data } from '../../lib/view/lbs-map/draw';

class RO {
  constructor(_cb: any) {}
  observe() {}
  unobserve() {}
  disconnect() {}
}
(globalThis as any).ResizeObserver = (globalThis as any).ResizeObserver || RO;

function makeLayer(): any {
  const layer: any = {
    addTo: vi.fn(() => layer), addLayer: vi.fn(() => layer), removeLayer: vi.fn(() => layer),
    clearLayers: vi.fn(), on: vi.fn(() => layer), off: vi.fn(() => layer),
    setLatLng: vi.fn(), getLatLng: vi.fn(() => ({ lat: 10, lng: 20 })),
    getBounds: vi.fn(() => ({ getCenter: () => ({ lat: 1, lng: 2 }) })),
    bindPopup: vi.fn(() => layer), openPopup: vi.fn(() => layer),
    fitBounds: vi.fn(() => layer), dragging: { enable: vi.fn() },
  };
  return layer;
}
function makeBounds(lat = 39.9, lng = 116.4) {
  return {
    getCenter: () => ({ lat, lng }), getSouthWest: () => ({ lat: lat - 0.1, lng: lng - 0.1 }),
    getSouthEast: () => ({ lat: lat - 0.1, lng: lng + 0.1 }), getNorthEast: () => ({ lat: lat + 0.1, lng: lng + 0.1 }),
    getNorthWest: () => ({ lat: lat + 0.1, lng: lng - 0.1 }),
    getWest: () => lng - 0.1, getEast: () => lng + 0.1, getSouth: () => lat - 0.1, getNorth: () => lat + 0.1,
  };
}
function makeDc(mapData: any, baseTileCoords: 'WGS84' | 'GCJ02' | 'BD09' = 'WGS84'): LbsMapDrawContext {
  return {
    $map: makeLayer(), $live: makeLayer(), mapData: computed(() => mapData), geo: ref({}),
    baseTileCoords, lastMove: 0, loading: false, pointerClick: ref(), pointerHover: ref(),
    cooling: 0, is_check_cooling: false, resizeObserver: null,
  } as unknown as LbsMapDrawContext;
}
function fakeApiForDraw(valueType: any) {
  return {
    getValueType: () => valueType,
    trans_obj_from_tiles_to_value: (o: any) => o, trans_obj_from_value_to_tiles: (o: any) => o,
    notifyChange: vi.fn(), Icon: () => ({}), fitView: vi.fn(),
  } as any;
}
function withBounds(map: any, zoom = 12) {
  map.getZoom = () => zoom;
  map.getBounds = () => makeBounds(1, 2);
  return map;
}
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('H37 默认瓦片与基线坐标同源（修前红）', () => {
  it('缺省 tileLayer 时基线等于默认瓦片 coords，解析列表与 useTileLayer 一致', () => {
    expect(getBaseTileCoords({ valueCoords: 'GCJ02' } as LbsMapProps)).toBe('GCJ02');
    expect(getBaseTileCoords({ valueCoords: 'WGS84' } as LbsMapProps)).toBe('WGS84');
    expect(getBaseTileCoords({ valueCoords: 'BD09' } as LbsMapProps)).toBe('GCJ02');
    expect(resolveLbsMapTileLayerInputs({ valueCoords: 'GCJ02' })).toEqual(['QQ_VECTOR_NOTE']);
    expect(resolveLbsMapTileLayerInputs({ valueCoords: 'WGS84' })).toEqual(['GOOGLE_VECTOR_CN']);
    expect(resolveLbsMapTileLayerInputs({ valueCoords: 'BD09' })).toEqual(['GAODE_VECTOR']);
    expect(resolveLbsMapTileLayerInputs({ valueCoords: 'GCJ02', tileLayer: [] })).toEqual(['QQ_VECTOR_NOTE']);
    const added: any[] = [];
    const spy = vi.spyOn(L, 'tileLayer').mockImplementation((url: any, opts: any) => {
      const layer: any = { url, opts, addTo: vi.fn(() => layer) }; added.push(layer); return layer;
    });
    const $map = makeLayer();
    useTileLayer({ valueCoords: 'GCJ02' }, { $map } as any);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(added[0].opts).toMatchObject({ type: 'vector', style: '0' });
    expect(added[0].addTo.mock.calls[0][0]).toBe($map);
  });

  it('显式 tileLayer 基线取首项 coords，无 coords 回退 WGS84；跨坐标系转换保留 legacy', () => {
    expect(getBaseTileCoords({ valueCoords: 'GCJ02', tileLayer: 'OPENSTREAT' } as LbsMapProps)).toBe('WGS84');
    expect(getBaseTileCoords({ valueCoords: 'WGS84', tileLayer: ['GAODE_ROADMAP', 'OPENSTREAT'] } as LbsMapProps)).toBe('GCJ02');
    expect(getBaseTileCoords({ valueCoords: 'WGS84', tileLayer: { url: 'https://example.test/{z}/{x}/{y}.png', coords: 'GCJ02' } } as any)).toBe('GCJ02');
    expect(getBaseTileCoords({ valueCoords: 'GCJ02', tileLayer: { url: 'https://example.test/{z}/{x}/{y}.png' } } as any)).toBe('WGS84');
    const gcjVal = { lng: 116.46331, lat: 39.962606 };
    const p1 = { value: gcjVal, valueType: 'obj', valueCoords: 'GCJ02', tileLayer: 'OPENSTREAT' } as LbsMapProps;
    const onWgs = getMapData(p1, getBaseTileCoords(p1)) as any;
    expect(onWgs).not.toBeNull();
    expect(onWgs.lng).not.toBeCloseTo(116.46331, 5);
    expect(onWgs.lat).not.toBeCloseTo(39.962606, 5);
    const onGcj = getMapData({ value: { lng: 116.391275, lat: 39.907576 }, valueType: 'obj', valueCoords: 'WGS84' }, 'GCJ02') as any;
    expect(onGcj.lng).not.toBeCloseTo(116.391275, 5);
  });
});

describe('坐标与 change/map:move legacy 快照（修前修后均绿）', () => {
  it('默认 WGS84、bunya tuple 与修后 GCJ02 缺省瓦片的 getMapData 快照', () => {
    const objProps = { value: { lng: 116.391275, lat: 39.907576 }, valueType: 'obj' } as LbsMapProps;
    expect(getBaseTileCoords(objProps)).toBe('WGS84');
    expect(getMapData(objProps, 'WGS84')).toEqual({ lng: 116.391275, lat: 39.907576 });
    // 外部只读样本：bunya/bunya-app/src/components/view/test2/cases/TiLbsMap.ts
    const bunyaProps = { value: [31.2304, 121.4737], valueType: 'tuple' } as LbsMapProps;
    expect(getBaseTileCoords(bunyaProps)).toBe('WGS84');
    expect(getMapData(bunyaProps, 'WGS84')).toEqual([31.2304, 121.4737]);
  });

  it('H37 修后 GCJ02 缺省瓦片与基线同系，getMapData 恒等不偏移（修前红）', () => {
    const gcjProps = { value: { lng: 116.46331, lat: 39.962606 }, valueType: 'obj', valueCoords: 'GCJ02' } as LbsMapProps;
    expect(getBaseTileCoords(gcjProps)).toBe('GCJ02');
    expect(getMapData(gcjProps, getBaseTileCoords(gcjProps))).toEqual({ lng: 116.46331, lat: 39.962606 });
  });

  it('notifyChange 精度四舍五入、键裁剪、元组顺序与相等抑制快照', () => {
    const emitted: any[] = [];
    const props = reactive({ value: { lng: 116.391275, lat: 39.907576 }, valueType: 'obj', valueCoords: 'WGS84', valuePrecision: 4 }) as unknown as LbsMapProps;
    const api = useLbsMap(props, makeDc(props.value), ((ev: string, p: any) => emitted.push([ev, p])) as any);
    api.notifyChange({ lng: 116.391234567, lat: 39.90756123, alt: 99 } as any);
    expect(emitted).toEqual([['change', { lng: 116.3912, lat: 39.9076 }]]);
    emitted.length = 0;
    props.value = { lng: 116.3912, lat: 39.9076 } as any;
    api.notifyChange({ lng: 116.391234, lat: 39.907562 } as any);
    expect(emitted).toEqual([]);
    api.notifyChange([39.90756123, 116.391234567] as any);
    expect(emitted).toEqual([['change', [39.9076, 116.3912]]]);
    emitted.length = 0;
    api.notifyChange([{ id: 1, lng: 116.123456789, lat: 39.123456789, text: 'x' }] as any);
    expect(emitted).toEqual([['change', [{ lng: 116.1235, lat: 39.1235 }]]]);
  });

  it('默认 WGS84 下 dragend 对 obj 与 tuple 输出 value 坐标系快照', () => {
    for (const [vt, value, ll, moved, chg] of [
      ['obj', { lng: 116.391275, lat: 39.907576 }, { lat: 39.907576, lng: 116.391275 }, { lat: 39.908576, lng: 116.392275 }, { lng: 116.392275, lat: 39.908576 }],
      ['tuple', [31.2304, 121.4737], { lat: 31.2304, lng: 121.4737 }, { lat: 31.2314, lng: 121.4747 }, [31.2314, 121.4747]],
    ] as const) {
      let createdLatLng: any;
      const marker = makeLayer();
      const orig = vi.spyOn(L, 'marker').mockImplementation((latlng: any) => { createdLatLng = latlng; return marker; });
      const emitted: any[] = [];
      const props = { value, valueType: vt, valueCoords: 'WGS84', editPoint: 'drag' } as LbsMapProps;
      const dc = makeDc(getMapData(props, 'WGS84'));
      const api = useLbsMap(props, dc, ((ev: string, p: any) => emitted.push([ev, p])) as any);
      const $map = makeLayer();
      $map.getCenter = () => ({ lat: 39.907576, lng: 116.391275 });
      draw_map_data({ _dc: { ...dc, $map, $live: makeLayer() } as any, props: { ...props, markerOptions: { draggable: true } }, api, showMarker: true } as any);
      expect(unref(createdLatLng)).toEqual(ll);
      const drag = marker.on.mock.calls.find((c: any) => c[0] === 'dragend');
      expect(drag).toBeTruthy();
      (drag as any)[1]({ target: { getLatLng: () => moved } });
      expect(emitted).toEqual([['change', chg]]);
      orig.mockRestore();
    }
  });

  it('map:move geo 键集合与底图原值快照（cooling=100 时发出）', () => {
    const emitted: any[] = [];
    const dc = makeDc(null); dc.cooling = 100;
    (dc.$map as any).getBounds = () => ({
      ...makeBounds(39.9, 116.4), getWest: () => 116.3, getEast: () => 116.5, getSouth: () => 39.8, getNorth: () => 40.0,
    });
    (dc.$map as any).getZoom = () => 13;
    const api = useLbsMap({ valueCoords: 'WGS84' } as LbsMapProps, dc, ((ev: string, p: any) => emitted.push([ev, p])) as any);
    vi.useFakeTimers(); vi.setSystemTime(100000);
    api.OnMapMove({} as any);
    expect(Object.keys(dc.geo.value).sort()).toEqual(['E', 'N', 'NE', 'NW', 'S', 'SE', 'SW', 'W', 'center', 'zoom']);
    expect(dc.geo.value).toMatchObject({ zoom: 13, W: 116.3, E: 116.5, S: 39.8, N: 40.0 });
    expect(emitted).toEqual([]);
    vi.advanceTimersByTime(111);
    expect(emitted).toHaveLength(1);
    expect(emitted[0][0]).toBe('map:move');
    expect(emitted[0][1]).toBe(dc.geo.value);
  });
});

describe('obj Circle 与 5×7 矩阵（修前 obj Circle 红）', () => {
  it('obj + Circle 显式半径画到 $live；未传补 10；显式 0 不画；circleOptions 叠 polylineOptions', () => {
    const fakeCircle = makeLayer();
    const spy = vi.spyOn(L, 'circle').mockReturnValue(fakeCircle);
    const $live = makeLayer();
    draw_map_data({
      _dc: { ...makeDc({ lat: 39.9, lng: 116.4 }), $live } as any,
      props: { valueType: 'obj', displayType: 'Circle', circleRadius: 250, circleOptions: { color: '#123456' } },
      api: fakeApiForDraw('obj'),
    } as any);
    expect(spy).toHaveBeenCalledTimes(1);
    expect((spy.mock.calls[0] as any)[0]).toEqual({ lat: 39.9, lng: 116.4 });
    expect((spy.mock.calls[0] as any)[1]).toMatchObject({ radius: 250, color: '#123456' });
    expect(fakeCircle.addTo).toHaveBeenCalledWith($live);
    spy.mockClear();
    draw_map_data({
      _dc: { ...makeDc({ lat: 1, lng: 2 }), $live: makeLayer() } as any,
      props: { valueType: 'obj', displayType: 'Circle', polylineOptions: { color: '#000', weight: 3 }, circleOptions: { color: '#fff' } },
      api: fakeApiForDraw('obj'),
    } as any);
    expect((spy.mock.calls[0] as any)[1]).toMatchObject({ radius: 10, color: '#fff', weight: 3 });
    spy.mockClear();
    draw_map_data({
      _dc: { ...makeDc({ lat: 1, lng: 2 }), $live: makeLayer() } as any,
      props: { valueType: 'obj', displayType: 'Circle', circleRadius: 0 },
      api: fakeApiForDraw('obj'),
    } as any);
    expect(spy).not.toHaveBeenCalled();
  });

  it('单 tuple Circle 无半径不画、有半径画且 autoFitBounds 生效；列表 Circle 不触发 fitBounds', () => {
    const spy = vi.spyOn(L, 'circle').mockReturnValue(makeLayer());
    const $map = makeLayer();
    const run = (valueType: string, circleRadius?: number) => draw_map_data({
      _dc: { ...makeDc(valueType === 'tuple' ? [39.9, 116.4] : [[39.9, 116.4], [39.91, 116.41]] as any), $map } as any,
      props: { valueType, displayType: 'Circle', circleRadius, autoFitBounds: true },
      api: fakeApiForDraw(valueType),
    } as any);
    run('tuple'); expect(spy).not.toHaveBeenCalled();
    run('tuple', 100);
    expect(spy).toHaveBeenCalledTimes(1);
    expect($map.fitBounds).toHaveBeenCalledTimes(1);
    $map.fitBounds.mockClear(); spy.mockClear();
    run('tuple-list', 100);
    expect(spy).toHaveBeenCalledTimes(2);
    expect($map.fitBounds).not.toHaveBeenCalled();
  });

  it('完整 5×7 valueType × displayType 矩阵与 tuple-list Polygon=polyline 快照', () => {
    const values: Record<string, any> = {
      obj: { lat: 39.9, lng: 116.4 }, tuple: [39.9, 116.4],
      'obj-list': [{ lat: 39.9, lng: 116.4 }, { lat: 39.91, lng: 116.41 }],
      'tuple-list': [[39.9, 116.4], [39.91, 116.41]],
      geojson: { type: 'Feature', geometry: { type: 'Point', coordinates: [116.4, 39.9] } },
    };
    // 列序 Point/Polyline/Polygon/Rectangle/Circle/GeoJson/Cluster：k=可画不抛，x=抛异常（tuple-list 的 Polygon 另断言 polyline）
    const cols = ['Point', 'Polyline', 'Polygon', 'Rectangle', 'Circle', 'GeoJson', 'Cluster'];
    const rowsSpec: Record<string, string> = { obj: 'kxxxkxx', tuple: 'kxxxkxx', 'obj-list': 'kkkkkxx', 'tuple-list': 'kkkkkxx', geojson: 'xxxxxxx' };
    const expected: Record<string, string> = {};
    for (const [k, code] of Object.entries(rowsSpec)) [...code].forEach((ch, i) => { expected[`${k}/${cols[i]}`] = ch === 'x' ? 'throw' : 'ok'; });
    const hadCluster = Object.prototype.hasOwnProperty.call(L, 'markerClusterGroup');
    const savedCluster = (L as any).markerClusterGroup;
    try {
      delete (L as any).markerClusterGroup;
      for (const vt of Object.keys(values)) {
        for (const dt of ['Point', 'Polyline', 'Polygon', 'Rectangle', 'Circle', 'GeoJson', 'Cluster']) {
          const spC = vi.spyOn(L, 'circle').mockReturnValue(makeLayer());
          const spL = vi.spyOn(L, 'polyline').mockReturnValue(makeLayer());
          const spP = vi.spyOn(L, 'polygon').mockReturnValue(makeLayer());
          vi.spyOn(L, 'rectangle').mockReturnValue(makeLayer());
          vi.spyOn(L, 'marker').mockImplementation(() => makeLayer());
          let threw = false;
          try {
            draw_map_data({
              _dc: { ...makeDc(values[vt]), $map: makeLayer(), $live: makeLayer() } as any,
              props: { valueType: vt, displayType: dt, circleRadius: 50 }, api: fakeApiForDraw(vt),
            } as any);
          } catch (_e) { threw = true; }
          const key = `${vt}/${dt}`;
          expect(threw, key).toBe(expected[key] === 'throw');
          if (key === 'tuple-list/Polygon') {
            expect(spL).toHaveBeenCalledTimes(1);
            expect(spP).not.toHaveBeenCalled();
          }
          if (key === 'obj-list/Polygon') expect(spP).toHaveBeenCalledTimes(1);
          spC.mockRestore(); spL.mockRestore(); spP.mockRestore();
          vi.mocked(L.rectangle).mockRestore(); vi.mocked(L.marker).mockRestore();
        }
      }
    } finally {
      if (hadCluster) (L as any).markerClusterGroup = savedCluster;
    }
  });
});

describe('GetIconSrc imageIconBase 防空（修前红）', () => {
  it('未传 imageIconBase 相对路径原样返回，绝对/根路径与显式前缀不变', () => {
    const api = useLbsMap({ valueCoords: 'WGS84' } as LbsMapProps, makeDc(null), (() => {}) as any);
    expect(api.GetIconSrc('pin/a.png')).toBe('pin/a.png');
    expect(api.GetIconSrc('/static/a.png')).toBe('/static/a.png');
    expect(api.GetIconSrc('https://cdn.example.com/a.png')).toBe('https://cdn.example.com/a.png');
    const apiBase = useLbsMap({ valueCoords: 'WGS84', imageIconBase: '/resources/icons/' } as LbsMapProps, makeDc(null), (() => {}) as any);
    expect(apiBase.GetIconSrc('out/abc.png')).toBe('/resources/icons/out/abc.png');
  });
});

describe('H38 cooling 默认不发与节流时间语义（组件级修前红）', () => {
  it('hook 级未传 cooling（回退 0）/0/负值不发 map:move 但 geo 立即更新', () => {
    vi.useFakeTimers(); vi.setSystemTime(50000);
    for (const cooling of [undefined, 0, -5]) {
      const emitted: any[] = [];
      const dc = makeDc(null); dc.cooling = cooling ?? 0;
      withBounds(dc.$map, 11);
      const api = useLbsMap({ valueCoords: 'WGS84' } as LbsMapProps, dc, ((ev: string, p: any) => emitted.push([ev, p])) as any);
      api.OnMapMove({} as any);
      vi.advanceTimersByTime(2000);
      expect(emitted).toEqual([]);
      expect(dc.geo.value.zoom).toBe(11);
    }
  });

  it('hook 级显式 cooling=100：严格大于阈值才发，连续 move 合并一次且第二轮只再发一次', () => {
    vi.useFakeTimers(); vi.setSystemTime(100000);
    const emitted: any[] = [];
    const dc = makeDc(null); dc.cooling = 100;
    withBounds(dc.$map, 12);
    const api = useLbsMap({ valueCoords: 'WGS84' } as LbsMapProps, dc, ((ev: string, p: any) => emitted.push([ev, p])) as any);
    api.OnMapMove({} as any); // t=0 定时器排在 +110
    vi.advanceTimersByTime(80);
    api.OnMapMove({} as any); // t=80 lastMove 更新为 80
    vi.advanceTimersByTime(30); // t=110 检查：110-80=30 <=100 -> 排在 t=160
    expect(emitted).toEqual([]);
    api.OnMapMove({} as any); // t=110 lastMove=110
    vi.advanceTimersByTime(100); // 推进到 t=210：t=160 检查差 50 再排 t=210，t=210 检查差恰为 100（非严格 >）仍不发
    expect(emitted).toEqual([]);
    vi.advanceTimersByTime(51); // t=210 排的定时器在 t=260 触发：差 150>100，发出第 1 次
    expect(emitted).toHaveLength(1);
    api.OnMapMove({} as any); // t=261 开启新周期，定时器在 t=371
    vi.advanceTimersByTime(111); // 到 t=372，t=371 定时器差 110>100 发出第 2 次
    expect(emitted).toHaveLength(2);
    vi.advanceTimersByTime(500);
    expect(emitted).toHaveLength(2); // 无重复残留计时器多发
  });

  it('组件级 TiLbsMap：未传 cooling 时 _dc.cooling=0 不发 map:move、显式 50 接线发、动态改 0 停发', async () => {
    (globalThis as any).ResizeObserver = RO;
    const moveHandlers: Array<() => void> = [];
    const fakeMap: any = {
      on: vi.fn((ev: string, cb: any) => { if (ev === 'move') moveHandlers.push(cb); return fakeMap; }),
      off: vi.fn(() => fakeMap), remove: vi.fn(), setView: vi.fn(() => fakeMap), flyTo: vi.fn(() => fakeMap),
      fitBounds: vi.fn(() => fakeMap), invalidateSize: vi.fn(() => fakeMap), addLayer: vi.fn(() => fakeMap),
      getZoom: vi.fn(() => 12), getCenter: vi.fn(() => ({ lat: 39.9, lng: 116.4 })),
      getBounds: vi.fn(() => makeBounds(39.9, 116.4)),
    };
    vi.spyOn(L, 'map').mockReturnValue(fakeMap);
    vi.spyOn(L, 'tileLayer').mockImplementation(() => ({ addTo: vi.fn(() => ({})) } as any));
    vi.spyOn(L.control, 'scale').mockReturnValue({ addTo: vi.fn(() => ({})) } as any);
    const liveGroup: any = { clearLayers: vi.fn(), addLayer: vi.fn(), addTo: vi.fn(() => liveGroup) };
    vi.spyOn(L, 'layerGroup').mockImplementation(() => liveGroup as any);
    const mountMap = async (props: Record<string, any>, onMapMove: any) => {
      const before = moveHandlers.length;
      const state = reactive({ ...props });
      const el = document.createElement('div'); document.body.appendChild(el);
      const mountErrors: string[] = [];
      const app = createApp({ render: () => h(TiLbsMap as any, { ...state, 'onMap:move': onMapMove }) });
      installTiComponents(app); app.config.warnHandler = () => {}; app.config.errorHandler = (e: any) => mountErrors.push(String(e?.stack || e));
      app.mount(el);
      for (let i = 0; i < 100 && moveHandlers.length <= before; i++) { await Promise.resolve(); await nextTick(); }
      expect(moveHandlers.length, JSON.stringify(mountErrors)).toBeGreaterThan(before);
      return { app, el, state };
    };
    try {
      const dMoves: any[] = [];
      const m1 = await mountMap({ value: { lng: 116.4, lat: 39.9 }, valueType: 'obj' }, (p: any) => dMoves.push(p));
      vi.useFakeTimers(); vi.setSystemTime(200000);
      const h1 = moveHandlers.at(-1)!; h1(); h1();
      vi.advanceTimersByTime(3000);
      expect(dMoves).toEqual([]);
      m1.app.unmount(); m1.el.remove();

      vi.useRealTimers();
      const eMoves: any[] = [];
      const m2 = await mountMap({ value: { lng: 116.4, lat: 39.9 }, valueType: 'obj', cooling: 50 }, (p: any) => eMoves.push(p));
      vi.useFakeTimers(); vi.setSystemTime(300000);
      const h2 = moveHandlers.at(-1)!; h2(); h2(); h2();
      vi.advanceTimersByTime(60);
      expect(eMoves).toHaveLength(1);
      m2.state.cooling = 0; await nextTick();
      h2(); h2(); vi.advanceTimersByTime(5000);
      expect(eMoves).toHaveLength(1);
      m2.app.unmount(); m2.el.remove();
    } finally { vi.useRealTimers(); }
  }, 30000);



});
