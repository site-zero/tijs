// @vitest-environment happy-dom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, reactive } from 'vue';
import { installTiComponents, useLargeScrolling, useObjColumns, TiTable, type LargeScrollingState, type TableProps } from '@site0/tijs';
import { buildTableColumnsMap } from '../../lib/view/table/build-table-column';

class RO {
  constructor(_cb: any) {}
  observe() {}
  unobserve() {}
  disconnect() {}
}
beforeAll(() => {
  (globalThis as any).ResizeObserver = RO;
  (window as any).ResizeObserver = RO;
  if (!(HTMLElement.prototype as any).scrollIntoView) (HTMLElement.prototype as any).scrollIntoView = () => {};
  HTMLElement.prototype.getBoundingClientRect = function () {
    const width = (this.getAttribute('class') || '').includes('table-cell') ? 200 : 800;
    const height = this.tagName === 'MAIN' ? 320 : 32;
    return { width, height, top: 0, left: 0, right: width, bottom: height, x: 0, y: 0, toJSON() { return {}; } } as DOMRect;
  };
});

const cleanups: Array<() => void> = [];
afterEach(async () => {
  while (cleanups.length) cleanups.pop()!();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
  vi.useRealTimers();
});
function mountTable(props: Record<string, any>, listeners: Record<string, any> = {}) {
  const state = reactive({ data: [], columns: [], ...props });
  const el = document.createElement('div'); document.body.appendChild(el);
  const app = createApp({ render: () => h(TiTable as any, { ...state, ...listeners }) });
  installTiComponents(app); app.config.warnHandler = () => {}; app.mount(el);
  cleanups.push(() => { app.unmount(); el.remove(); });
  return { el, app, state: state as Record<string, any> };
}
async function flush(ms = 25) {
  await nextTick();
  await new Promise((r) => setTimeout(r, ms));
  await nextTick();
}
function findVnodes(vnode: any, pred: (v: any) => boolean, out: any[] = []): any[] {
  if (!vnode) return out;
  if (pred(vnode)) out.push(vnode);
  if (Array.isArray(vnode.children)) vnode.children.forEach((c: any) => findVnodes(c, pred, out));
  if (vnode.component) findVnodes(vnode.component.subTree, pred, out);
  return out;
}
function emitFirstCell(app: any, p: { uniqKey: string; name: string; value: any; oldVal: any; colIndex: number }) {
  const rows = findVnodes(app._instance.subTree, (v) => v.type?.name === 'TableRow');
  expect(rows.length).toBeGreaterThan(0);
  rows[0].props.onCellChange({ ...p, rowIndex: 0 });
}

describe('F14 Table 顶层 style（修前红）', () => {
  it('style 绑定到根 .ti-table 并经 toStyle 转 px 且响应式，mainStyle 在 <main>，className 合并', async () => {
    const t = mountTable({
      className: 'my-top extra-cls', style: { marginTop: 12, opacity: 0.5, backgroundColor: 'rgb(1, 2, 3)' },
      mainStyle: { paddingLeft: '3px' }, data: [{ id: 'r1', name: 'A' }], columns: [{ name: 'id' }, { name: 'name' }],
    });
    await flush(30);
    const root = t.el.querySelector('.ti-table') as HTMLElement;
    const main = root.querySelector('main') as HTMLElement;
    expect(root.classList.contains('my-top') && root.classList.contains('extra-cls')).toBe(true);
    expect(root.style.marginTop).toBe('12px');
    expect(Number(root.style.opacity)).toBeCloseTo(0.5, 5);
    expect(main.style.paddingLeft).toBe('3px');
    expect(root.style.paddingLeft).toBe('');
    t.state.style = { marginTop: 20 }; await flush(10);
    expect(root.style.marginTop).toBe('20px');
  });
  it('未传 style 时根无自定义 margin-top 内联样式', async () => {
    const t = mountTable({ data: [], columns: [{ name: 'id' }] });
    await flush(20);
    expect(((t.el.querySelector('.ti-table') as HTMLElement).getAttribute('style') || '')).not.toContain('margin-top');
  });
});

describe('F23 单击/双击事件边界与外部用法 legacy', () => {
  it('单击发 select 不发公开 cell-open/cell-select；双击数据格发 cell-open 而非 open', async () => {
    const ev = { cellOpen: [] as any[], select: [] as any[], cellSelect: [] as any[], open: [] as any[] };
    const t = mountTable({
      data: [{ id: 'r1', name: 'A', age: 30 }, { id: 'r2', name: 'B', age: 40 }],
      columns: [{ name: 'name' }, { name: 'age' }], showChecker: false, showRowIndex: false,
    }, {
      'onCell-open': (p: any) => ev.cellOpen.push(p), onSelect: (p: any) => ev.select.push(p),
      onCellSelect: (p: any) => ev.cellSelect.push(p), onOpen: (p: any) => ev.open.push(p),
    });
    await flush(40);
    const cells = t.el.querySelectorAll('.table-cell.as-body');
    expect(cells.length).toBeGreaterThanOrEqual(2);
    (cells[1] as HTMLElement).click(); await flush(10);
    expect(ev.cellOpen).toHaveLength(0);
    expect(ev.cellSelect).toHaveLength(0);
    expect(ev.select.length).toBeGreaterThan(0);
    const sel = ev.select.at(-1);
    expect(sel.column?.name || sel.colIndex).toBeTruthy();
    expect(typeof sel.colIndex).toBe('number');
    (cells[0] as HTMLElement).dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); await flush(10);
    expect(ev.cellOpen).toHaveLength(1);
    expect(ev.cellOpen[0]).toMatchObject({ rowIndex: 0 });
    expect(ev.cellOpen[0].colUniqKey).toBeTruthy();
    expect(ev.cellOpen[0].row.id).toBe('r1');
    expect(ev.open).toHaveLength(0);
  });

  it('外部 bunya TiTable.ts 字符串列引用经 useObjColumns 注册预设后构建；未注册抛 Fail to found column', () => {
    const ocs = useObjColumns();
    for (const key of ['op.incoterm', 'op.house_bill', 'op.weight']) ocs.addColumnIfNoExists(key, { name: key, comType: 'TiLabel' });
    const props = { className: 'fit-parent', columns: ['op.incoterm', 'op.house_bill', 'op.weight'], data: [{ id: 'f1' }, { id: 'f2' }, { id: 'f3' }] } as unknown as TableProps;
    const map = buildTableColumnsMap(props);
    expect(Array.from(map.values()).map((c) => c.name)).toEqual(['op.incoterm', 'op.house_bill', 'op.weight']);
    expect(map.size).toBe(3);
    expect(() => buildTableColumnsMap({ columns: ['tview-unregistered-col-9f'] } as any)).toThrow(/Fail to found column/);
  });
});

describe('F15 changeMode、linkFields 与序列化', () => {
  const cols = () => [{ name: 'id' }, { name: 'name' }, { name: 'age', type: 'Integer' }, { name: 'city' }];
  it('默认 diff：changed 只含改动与联动键，loader 收改动前原行，非列目标丢弃，cell-change 先发', async () => {
    const order: string[] = [], rows: any[] = [], cells: any[] = [];
    const t = mountTable({
      data: [{ id: 'r1', name: '张三', age: 30, city: '北京' }], columns: cols(),
      linkFields: { age: async (v: any, data: any, field: any) => {
        expect(data.age).toBe(30); expect(field.name).toBe('age');
        return [{ name: 'city', value: `L-${v}` }, { name: 'ghostField', value: 1 }];
      } },
    }, { onCellChange: (p: any) => { order.push('cell'); cells.push(p); }, 'onRow-change': (p: any) => { order.push('row'); rows.push(p); } });
    await flush(40);
    emitFirstCell(t.app, { uniqKey: 'age', name: 'age', value: 41, oldVal: 30, colIndex: 2 }); await flush(30);
    expect(cells).toHaveLength(1);
    expect(cells[0]).toMatchObject({ name: 'age', value: 41, oldVal: 30, colIndex: 2, rowIndex: 0 });
    expect(order).toEqual(['cell', 'row']);
    expect(rows[0].changed).toEqual({ age: 41, city: 'L-41' });
    expect(rows[0]).toMatchObject({ rowIndex: 0, rowId: 'r1', uniqKey: 'age', name: 'age' });
    expect(rows[0].oldRowData).toEqual({ id: 'r1', name: '张三', age: 30, city: '北京' });
  });

  it('changeMode=all 返回整行普通对象；setup 后替换 changeMode 引用不改模式；String 列数字转字符串', async () => {
    const allRows: any[] = [];
    const t1 = mountTable({
      data: [{ id: 'r1', name: 'A', age: 30, city: 'BJ' }], columns: cols(), changeMode: 'all',
      linkFields: { age: async (v: any) => [{ name: 'city', value: `LC${v}` }] },
    }, { 'onRow-change': (p: any) => allRows.push(p.changed) });
    await flush(40);
    emitFirstCell(t1.app, { uniqKey: 'age', name: 'age', value: 44, oldVal: 30, colIndex: 2 }); await flush(30);
    expect(allRows).toEqual([{ id: 'r1', name: 'A', age: 44, city: 'LC44' }]);
    expect(Array.isArray(allRows[0])).toBe(false);

    const rows2: any[] = [];
    const t2 = mountTable({ data: [{ id: 'r1', name: 'A', age: 30 }], columns: [{ name: 'id' }, { name: 'name' }, { name: 'age', type: 'Integer' }] },
      { 'onRow-change': (p: any) => rows2.push(p.changed) });
    await flush(40);
    t2.state.changeMode = 'all'; await nextTick();
    emitFirstCell(t2.app, { uniqKey: 'age', name: 'age', value: 41, oldVal: 30, colIndex: 2 }); await flush(30);
    expect(rows2).toEqual([{ age: 41 }]);

    const rows3: any[] = [];
    const t3 = mountTable({ data: [{ id: 'r1', age: 30 }], columns: [{ name: 'id' }, { name: 'age' }] },
      { 'onRow-change': (p: any) => rows3.push(p.changed) });
    await flush(40);
    emitFirstCell(t3.app, { uniqKey: 'age', name: 'age', value: 41, oldVal: 30, colIndex: 1 }); await flush(30);
    expect(rows3).toEqual([{ age: '41' }]);
  });

  it('getRowType 生效产生 is-danger 类', async () => {
    const t = mountTable({ data: [{ id: 'r1', name: '老周', age: 65 }], columns: [{ name: 'id' }, { name: 'name' }, { name: 'age' }], getRowType: [{ test: { age: '(60,)' }, type: 'danger' }] });
    await flush(40);
    expect(t.el.querySelectorAll('.is-danger').length).toBeGreaterThan(0);
  });
});

describe('F16 虚拟滚动 marker 累计与窗口边界快照', () => {
  const stateOf = (over: Partial<LargeScrollingState> = {}): LargeScrollingState => ({
    viewport: { width: 800, height: 320 }, lineHeights: [], defaultLineHeight: 32, lineCount: 100,
    scrollTop: 0, cacheZoneHeight: 100, lineMarkers: [], ...over,
  });
  it('累计底边闭区间写标，0 行高不回退，右边界含等号', () => {
    const st = stateOf(); const pred = useLargeScrolling(st);
    expect(pred(0)).toBe(true);
    expect(st.lineMarkers[0]).toBe(1); expect(st.lineMarkers[12]).toBe(1); expect(st.lineMarkers[13]).toBe(0);
    const st2 = stateOf({ scrollTop: 1024 }); useLargeScrolling(st2);
    expect(st2.lineMarkers[27]).toBe(0); expect(st2.lineMarkers[28]).toBe(1);
    const st3 = stateOf({ lineHeights: [0, 0, 64] }); useLargeScrolling(st3);
    expect(st3.lineHeights[2]).toBe(64); expect(st3.lineMarkers[0]).toBe(1);
    const st4 = stateOf({ lineHeights: Array(100).fill(30) }); useLargeScrolling(st4);
    expect(st4.lineMarkers[13]).toBe(1); expect(st4.lineMarkers[14]).toBe(0);
  });

  it('marker 标 1 后滚动不清零、重置数组才回收；viewport.height=0 恒 false 且不写标', () => {
    const st = stateOf(); useLargeScrolling(st);
    const topOnes = st.lineMarkers.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
    expect(topOnes.length).toBeGreaterThan(0);
    st.scrollTop = 1600; useLargeScrolling(st);
    for (const i of topOnes) expect(st.lineMarkers[i]).toBe(1);
    expect(st.lineMarkers.some((v, i) => v === 1 && i > topOnes.at(-1)!)).toBe(true);
    st.lineMarkers = [];
    expect(useLargeScrolling(st)(0)).toBe(false);
    const markers: number[] = [];
    const pred = useLargeScrolling(stateOf({ viewport: { width: 800, height: 0 }, lineMarkers: markers }));
    expect(pred(0)).toBe(false); expect(pred(50)).toBe(false); expect(markers).toEqual([]);
  });
});
