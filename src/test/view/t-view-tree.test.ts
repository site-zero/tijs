// @vitest-environment happy-dom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, reactive } from 'vue';
import { installTiComponents, TiTree, TiTreeTable, TiTreeInfo, TiTreeTableInfo } from '@site0/tijs';

class RO {
  constructor(_cb: any) {}
  observe() {}
  unobserve() {}
  disconnect() {}
}
beforeAll(() => {
  (globalThis as any).ResizeObserver = RO; (window as any).ResizeObserver = RO;
  if (!(HTMLElement.prototype as any).scrollIntoView) (HTMLElement.prototype as any).scrollIntoView = () => {};
  HTMLElement.prototype.getBoundingClientRect = function () {
    const width = (this.getAttribute('class') || '').includes('table-cell') ? 200 : 800;
    const height = this.tagName === 'MAIN' ? 320 : 32;
    return { width, height, top: 0, left: 0, right: width, bottom: height, x: 0, y: 0, toJSON() { return {}; } } as DOMRect;
  };
});

const cleanups: Array<() => void> = [];
afterEach(() => {
  while (cleanups.length) cleanups.pop()!();
  document.body.innerHTML = ''; vi.restoreAllMocks();
});
function mountComp(Comp: any, props: Record<string, any>, listeners: Record<string, any> = {}) {
  const state = reactive({ ...props });
  const el = document.createElement('div'); document.body.appendChild(el);
  const app = createApp({ render: () => h(Comp, { ...state, ...listeners }) });
  installTiComponents(app); app.config.warnHandler = () => {}; app.mount(el);
  cleanups.push(() => { app.unmount(); el.remove(); });
  return { el, app, state };
}
async function flush(ms = 20) {
  await nextTick(); await new Promise((r) => setTimeout(r, ms)); await nextTick();
}
function tableRows(app: any, expectN?: number) {
  const out: any[] = [];
  const walk = (v: any) => {
    if (!v) return;
    if (v.type?.name === 'TableRow') out.push(v);
    if (Array.isArray(v.children)) v.children.forEach(walk);
    if (v.component) walk(v.component.subTree);
  };
  walk(app._instance.subTree);
  if (expectN !== undefined) expect(out).toHaveLength(expectN);
  else expect(out.length).toBeGreaterThan(0);
  return out;
}

describe('F17 / 嵌套根契约：id??value、parentId??pid 回退', () => {
  it('TiTree 混合 value/parentId/pid 建树并按 isNodeOpen 过滤；支持单嵌套根对象', async () => {
    const data = [
      { value: 'root', text: 'Root' }, { value: 'a', parentId: 'root', text: 'ChildA' },
      { value: 'b', pid: 'root', text: 'ChildB' }, { value: 'a1', pid: 'a', text: 'GrandA1' },
    ];
    const open5 = mountComp(TiTree as any, { data, isNodeOpen: 5 });
    await flush(10);
    expect(open5.el.querySelectorAll('.list-item')).toHaveLength(4);
    expect(open5.el.textContent).toContain('GrandA1');
    cleanups.pop()!();

    // isNodeOpen 规则为 depth < N：N=0 仅根可见（1 行），N=1 根展开显示 2 个子行但孙层不可见（3 行）
    const closed0 = mountComp(TiTree as any, { data, isNodeOpen: 0 });
    await flush(10);
    expect(closed0.el.querySelectorAll('.list-item')).toHaveLength(1);
    expect(closed0.el.textContent).toContain('Root');
    expect(closed0.el.textContent).not.toContain('ChildA');

    const open1 = mountComp(TiTree as any, { data, isNodeOpen: 1 });
    await flush(10);
    expect(open1.el.querySelectorAll('.list-item')).toHaveLength(3);
    expect(open1.el.textContent).not.toContain('GrandA1');

    const rootObj = { id: 'R', text: 'RootObj', children: [
      { id: 'C1', text: 'NestedChild1', children: [{ id: 'G1', text: 'NestedGrand1' }] }, { id: 'C2', text: 'NestedChild2' },
    ] };
    const t = mountComp(TiTree as any, { data: rootObj as any, isNodeOpen: 5 });
    await flush(10);
    expect(t.el.textContent).toContain('NestedGrand1');
    expect(t.el.querySelectorAll('.list-item')).toHaveLength(4);

    const tt = mountComp(TiTreeTable as any, {
      data: [{ value: 'k1', text: 'K1' }, { value: 'k2', text: 'K2', parentId: 'k1' }],
      columns: [{ name: 'text' }], getId: 'value', isNodeOpen: 5,
    });
    await flush(30);
    expect(tt.el.textContent).toContain('K1'); expect(tt.el.textContent).toContain('K2');
  });
});

describe('T09-Q01 fallthrough、包装载荷、.keys() 现状与 F19 示例', () => {
  it('TiTree @toggle:status（onToggle:status）fallthrough 一次收切换前状态，内部同时切换；onToggleStatus 不触发', async () => {
    const toggles: any[] = [], camel: any[] = [];
    const t = mountComp(TiTree as any, { data: [{ id: 1, text: 'Root' }, { id: 2, text: 'Child', pid: 1 }], isNodeOpen: 1 },
      { 'onToggle:status': (p: any) => toggles.push(p), onToggleStatus: (p: any) => camel.push(p) });
    await flush(10);
    expect(t.el.querySelectorAll('.list-item')).toHaveLength(2);
    const indicator = t.el.querySelector('.list-part.as-indicator.for-node') as HTMLElement;
    expect(indicator).toBeTruthy();
    const target = (indicator.querySelector('i') as HTMLElement) || indicator;
    target.click(); await flush(10);
    expect(toggles).toEqual([{ id: 1, currentStatus: 'open' }]);
    expect(camel).toHaveLength(0);
    expect(t.el.querySelectorAll('.list-item')).toHaveLength(1);
    const ind2 = t.el.querySelector('.list-part.as-indicator.for-node') as HTMLElement;
    const target2 = (ind2.querySelector('i') as HTMLElement) || ind2;
    target2.click(); await flush(10);
    expect(toggles).toHaveLength(2);
    expect(toggles[1].currentStatus).toBe('closed');
    expect(t.el.querySelectorAll('.list-item')).toHaveLength(2);
  });

  it('TiTree select：path 含自身、字段在 data，checkedIds=[11] 而 checkedNodes 误取 .keys() 下标查 id=0', async () => {
    const sels: any[] = [];
    const t = mountComp(TiTree as any, {
      data: [{ id: 0, text: 'ZeroNode' }, { id: 10, text: 'ParentA' }, { id: 11, text: 'ChildA', pid: 10 }],
      isNodeOpen: 5, multi: true, checkedIds: { 11: true }, currentId: 10,
    }, { onSelect: (p: any) => sels.push(p) });
    await flush(10);
    const items = t.el.querySelectorAll('.list-item');
    expect(items.length).toBeGreaterThanOrEqual(3);
    ((items[2].querySelector('.as-text') as HTMLElement) || items[2]).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flush(10);
    expect(sels.length).toBeGreaterThan(0);
    const s = sels.at(-1);
    expect(s.currentId).toBe(11);
    expect(s.checkedIds).toEqual([11]);
    expect(s.checked.map((r: any) => r.id)).toEqual([11]);
    expect(s.path.map((n: any) => n.id)).toEqual([10, 11]);
    expect(s.currentNode.id).toBe(11);
    expect(s.currentNode.data).toMatchObject({ id: 11, text: 'ChildA' });
    expect(s.checkedNodes.map((n: any) => n.id)).toEqual([0]);
  });

  it('emits 仅 select/open；TiTree 双击发 TreeNode（id=0 根因 getAxis 真值判断 path 另测，.data 含原行）', async () => {
    const emitted = (TiTree as any).emits as string[];
    expect(emitted).toContain('select'); expect(emitted).toContain('open');
    expect(emitted).not.toContain('toggle:status');
    expect((TiTreeTable as any).emits).toEqual(emitted);
    const opens: any[] = [];
    const t = mountComp(TiTree as any, { data: [{ id: 0, text: 'Zero' }], isNodeOpen: 5 }, { onOpen: (p: any) => opens.push(p) });
    await flush(10);
    (t.el.querySelector('.list-item .as-text') as HTMLElement).dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await flush(10);
    expect(opens).toHaveLength(1);
    expect(opens[0].id).toBe(0);
    expect(opens[0].data.id).toBe(0);
  });

  it('TiTreeTable @cell-open/@row-change/@cell-change fallthrough 收 TiTable 原始载荷，不发公开 open', async () => {
    const ev: Record<string, any[]> = { cellOpen: [], rowChange: [], cellChange: [], open: [] };
    const t = mountComp(TiTreeTable as any, {
      data: [{ id: 1, text: 'Root', age: 30 }, { id: 2, text: 'Child', age: 10, pid: 1 }],
      columns: [{ name: 'text' }, { name: 'age', type: 'Integer' }], isNodeOpen: 5, changeMode: 'diff',
    }, {
      'onCell-open': (p: any) => ev.cellOpen.push(p), 'onRow-change': (p: any) => ev.rowChange.push(p),
      'onCell-change': (p: any) => ev.cellChange.push(p), onOpen: (p: any) => ev.open.push(p),
    });
    await flush(40);
    const cells = t.el.querySelectorAll('.table-cell.as-body');
    expect(cells.length).toBeGreaterThanOrEqual(2);
    (cells[0] as HTMLElement).dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); await flush(10);
    expect(ev.cellOpen).toHaveLength(1);
    expect(ev.cellOpen[0].row.id).toBe(1);
    expect(ev.cellOpen[0].row.rawData.text).toBe('Root');
    expect(ev.open).toHaveLength(0);
    tableRows(t.app)[0].props.onCellChange({ uniqKey: 'age', name: 'age', value: 42, oldVal: 30, colIndex: 1, rowIndex: 0 });
    await flush(30);
    expect(ev.cellChange).toHaveLength(1);
    expect(ev.cellChange[0]).toMatchObject({ name: 'age', value: 42 });
    expect(ev.rowChange).toHaveLength(1);
    expect(ev.rowChange[0].changed).toEqual({ age: 42 });
  });

  it('TiTreeTable 根有 row-indents/row-stauts 属性但 0 个缩进 DOM、toggle:status 不发；包装 open 与 checkedNodes 现状', async () => {
    const toggles: any[] = [], opens: any[] = [];
    const t = mountComp(TiTreeTable as any, {
      data: [{ id: 0, text: 'Zero' }, { id: 11, text: 'C', pid: 0 }], columns: [{ name: 'text' }], isNodeOpen: 5,
    }, { 'onToggle:status': (p: any) => toggles.push(p), onOpen: (p: any) => opens.push(p) });
    await flush(40);
    const rootTable = t.el.querySelector('.ti-table') as HTMLElement;
    expect(rootTable).toBeTruthy();
    expect(rootTable.getAttribute('row-indents')).toBe('[object Map]');
    expect(rootTable.getAttribute('row-stauts')).toBe('[object Map]');
    expect(t.el.querySelectorAll('.row-indent')).toHaveLength(0);
    expect(toggles).toEqual([]);
    const rv = tableRows(t.app, 2);
    expect(typeof rv[0].props.onRowOpen).toBe('function');
    rv[0].props.onRowOpen({ rowIndex: 0, colUniqKey: null, event: new MouseEvent('dblclick'), row: { id: 11, index: 1, rawData: {}, indent: 0 } });
    await flush(10);
    expect(opens).toHaveLength(1);
    expect(opens[0].id).toBe(11); expect(opens[0].data.id).toBe(11);

    const sels: any[] = [];
    const t2 = mountComp(TiTreeTable as any, {
      data: [{ id: 0, text: 'Zero' }, { id: 11, text: 'C' }], columns: [{ name: 'text' }], isNodeOpen: 5,
    }, { onSelect: (p: any) => sels.push(p) });
    await flush(40);
    // 直接调用 TiTreeTable 传给内部 TiTable 的 @select 处理器，喂真实形态 ListSelectEmitInfo（checkedIds 为数组）
    const tableVnodes: any[] = [];
    const walk = (v: any) => {
      if (!v) return;
      if (v.props && typeof v.props.onSelect === 'function' && typeof v.props.onOpen === 'function') tableVnodes.push(v);
      if (Array.isArray(v.children)) v.children.forEach(walk);
      if (v.component) walk(v.component.subTree);
    };
    walk((t2.app as any)._instance.subTree);
    const ttTable = tableVnodes.find((v) => v.props && Array.isArray(v.props.data) && v.props.data.length === 2) || tableVnodes[0];
    ttTable.props.onSelect({ currentId: 11, checkedIds: [11], checked: [{ id: 11, text: 'C' }], index: 1 });
    await flush(10);
    expect(sels.length).toBe(1);
    expect(sels[0].currentId).toBe(11);
    expect(sels[0].checkedIds).toEqual([11]);
    expect(sels[0].checked.map((r: any) => r.id)).toEqual([11]);
    // .keys() 对数组返回下标 0，getNodes(0) 命中 id=0 节点
    expect(sels[0].checkedNodes.map((n: any) => n?.id)).toEqual([0]);
  });

  it('getRowType 经 TiTable 生效产生 is-primary；修正后 TreeTable 5 个注册示例元数据满足树形契约', async () => {
    const t = mountComp(TiTreeTable as any, {
      data: [{ id: 1, text: 'A', score: 90 }, { id: 2, text: 'B', score: 20 }], columns: [{ name: 'text' }, { name: 'score' }],
      isNodeOpen: 5, getRowType: [{ test: { score: '(80,)' }, type: 'primary' }],
    });
    await flush(40);
    expect(t.el.querySelectorAll('.is-primary').length).toBeGreaterThan(0);
    expect((TiTreeInfo.exampleProps || []).map((e: any) => e.name)).toEqual(['simple', 'with_icon', 'with_tip', 'multi_with_icon', 'multi_with_tip']);
    const ttExamples: any[] = TiTreeTableInfo.exampleProps || [];
    expect(ttExamples.map((e) => e.name)).toEqual(['simple', 'with_icon', 'with_tip', 'multi_with_icon', 'multi_with_tip']);
    for (const e of ttExamples) {
      const conf = e.comConf;
      expect(conf.columns.map((c: any) => c.name)).toEqual(['id', 'pid', 'text']);
      expect(conf.isNodeOpen).toBe(5);
      expect(conf.data).toHaveLength(6);
      expect(conf.data[0].id).toBe(1);
      expect(conf.data.some((d: any) => d.pid === 1)).toBe(true);
    }
    expect(ttExamples[0].comConf.currentId).toBe(3);
    expect(ttExamples[0].comConf.data.some((d: any) => d.id === 3)).toBe(true);
  });
});
