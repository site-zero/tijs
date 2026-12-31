// @vitest-environment happy-dom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import type { App, Component } from 'vue';
import * as Ti from '@site0/tijs';
import TiCalendarSrc from '../../lib/shelf/calendar/TiCalendar.vue';
import { autoSetLayoutItemType } from '../../lib/shelf/layout/layout-support';

function installStubs() {
  class ROStub {
    static instances: ROStub[] = [];
    cb: any;
    constructor(cb?: any) { this.cb = cb; ROStub.instances.push(this); }
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  (globalThis as any).ResizeObserver = ROStub;
  (window as any).ResizeObserver = ROStub;
}

function mountApp(comp: Component, props: Record<string, any> = {}, opts: { global?: boolean; slots?: any } = {}) {
  const el = document.createElement('div');
  document.body.appendChild(el);
  const errors: unknown[] = [];
  const app: App = createApp({ render: () => h(comp as any, props, opts.slots) });
  app.config.errorHandler = (err) => { errors.push(err); };
  if (opts.global) (Ti as any).installTiComponents(app);
  app.mount(el);
  return { app, el, errors, done() { app.unmount(); el.remove(); } };
}

function walkVnodes(vnode: any, cb: (v: any) => void, seen = new Set()) {
  if (!vnode || typeof vnode !== 'object' || seen.has(vnode)) return;
  seen.add(vnode);
  cb(vnode);
  if (vnode.component?.subTree) walkVnodes(vnode.component.subTree, cb, seen);
  if (vnode.suspense?.activeBranch) walkVnodes(vnode.suspense.activeBranch, cb, seen);
  if (Array.isArray(vnode.children)) vnode.children.forEach((c: any) => walkVnodes(c, cb, seen));
}

function vnodePropsByName(app: App, name: string) {
  const found: any[] = [];
  walkVnodes((app as any)._instance?.vnode, (v) => {
    const n = v.type?.__name || v.type?.name;
    if (n === name || v.type === (Ti as any)[name]) found.push(v.props || {});
  });
  return found;
}

function emitChild(app: App, name: string, event: string, ...args: any[]) {
  const found: any[] = [];
  walkVnodes((app as any)._instance?.vnode, (v) => {
    if ((v.type?.__name || v.type?.name) === name) found.push(v);
  });
  if (!found.length) throw new Error('target child vnode not found: ' + name);
  found[0].component!.emit(event, ...args);
}

const flush = async (ms = 20) => {
  await nextTick();
  await new Promise((r) => setTimeout(r, ms));
  await nextTick();
};

function clickCalDate(el: HTMLElement, title: string) {
  const cell = el.querySelector(`section.cale-cell.as-date[title="${title}"] .cell-con`) as HTMLElement;
  expect(cell, 'calendar cell ' + title).toBeTruthy();
  cell.dispatchEvent(new MouseEvent('click', { bubbles: true, button: 0 }));
}

beforeAll(() => installStubs());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  sessionStorage.clear();
  localStorage.clear();
});

describe('StepA shelf legacy contracts', () => {
  it('A1 Calendar legacy default short-circuit, non-default format types, loose !=, timezone boundary, weekCount, head/footer/comType', async () => {
    for (const vt of ['str', 'date', 'ms', 'auto']) {
      const out: any[] = [];
      const m = mountApp(TiCalendarSrc, { value: '2025-03-05', valueType: vt, timezone: 'Z', onChange: (v: any) => out.push(v) });
      await flush(30);
      expect(m.el.querySelectorAll('section.cale-cell.as-date')).toHaveLength(42);
      clickCalDate(m.el, '2025-3-8');
      await flush(10);
      expect(out).toEqual(['2025-3-8']);
      expect(m.el.querySelector('footer')).toBeTruthy();
      m.done();
    }

    const outMs: any[] = [];
    const mMs = mountApp(TiCalendarSrc, { value: '2025-03-05', valueType: 'ms', valueFormat: 'yyyy/MM/dd', timezone: 'Z', onChange: (v: any) => outMs.push(v) });
    await flush(30);
    clickCalDate(mMs.el, '2025-3-8');
    await flush(10);
    expect(outMs).toEqual([1741392000000]);
    mMs.done();

    const outDate: any[] = [];
    const mD = mountApp(TiCalendarSrc, { value: '2025-03-05', valueType: 'date', valueFormat: 'yyyy/MM/dd', timezone: 'Z', onChange: (v: any) => outDate.push(v) });
    await flush(30);
    clickCalDate(mD.el, '2025-3-8');
    await flush(10);
    expect((outDate[0] as Date).toISOString()).toBe('2025-03-08T00:00:00.000Z');
    mD.done();

    const outStr: any[] = [];
    const mS = mountApp(TiCalendarSrc, { value: '2025-03-05', valueType: 'str', valueFormat: 'yyyy/MM/dd', timezone: 'Z', onChange: (v: any) => outStr.push(v) });
    await flush(30);
    clickCalDate(mS.el, '2025-3-8');
    await flush(10);
    expect(outStr).toEqual(['2025/03/08']);
    mS.done();

    const outSame: any[] = [];
    const mSame = mountApp(TiCalendarSrc, { value: new Date('2025-03-05T00:00:00.000Z'), timezone: 'Z', onChange: (v: any) => outSame.push(v) });
    await flush(30);
    clickCalDate(mSame.el, '2025-3-5');
    await flush(10);
    expect(outSame).toEqual(['2025-3-5']);
    mSame.done();

    // timezone does not alter CurrentDate UTC parse
    const mTz = mountApp(TiCalendarSrc, { value: '2025-06-01', today: '2025-06-07', timezone: -10 });
    await flush(30);
    expect(mTz.el.querySelector('section.cale-cell.as-date.is-today')?.getAttribute('title')).toBe('2025-6-7');
    mTz.done();
    const mTzCur = mountApp(TiCalendarSrc, { value: '2025-01-01', today: '2025-06-07', timezone: -10 });
    await flush(30);
    expect(mTzCur.el.querySelector('section.cale-cell.as-date.is-current')?.getAttribute('title')).toBe('2025-1-1');
    mTzCur.done();

    const mW0 = mountApp(TiCalendarSrc, { value: '2021-02-15', weekCount: 0 });
    await flush(30);
    expect(mW0.el.querySelectorAll('section.cale-cell.as-date').length).toBe(35);
    mW0.done();
    const mW6 = mountApp(TiCalendarSrc, { value: '2021-02-15', weekCount: 6 });
    await flush(30);
    expect(mW6.el.querySelectorAll('section.cale-cell.as-date').length).toBe(42);
    mW6.done();

    const mHead = mountApp(TiCalendarSrc, { value: '2025-03-05', head: { text: 'CustomHead' }, comType: 'TiLabel', className: 'cal-cn', style: { marginTop: '3px' } });
    await flush(30);
    expect(mHead.el.querySelector('.switcher')).toBeNull();
    expect(mHead.el.querySelectorAll('.cell-con')).toHaveLength(0);
    const root = mHead.el.querySelector('.ti-calendar') as HTMLElement;
    expect(root.className).toContain('cal-cn');
    mHead.done();
  });

  it('A2 Block style not merged, className ok, blockFit not wired, headClass triggers header, overflow class', async () => {
    const m = mountApp((Ti as any).TiBlock, { title: 'T', className: 'bc', style: { backgroundColor: 'rgb(255, 0, 0)' }, blockFit: 'cover', headClass: 'hc' });
    await flush(20);
    const root = m.el.querySelector('.ti-block') as HTMLElement || (m.el.firstElementChild as HTMLElement);
    expect(root.className).toContain('bc');
    expect(root.className).toContain('overflow-auto');
    expect(root.style.backgroundColor).toBe('');
    expect(m.el.querySelector('header')).toBeTruthy();
    m.done();

    const m2 = mountApp((Ti as any).TiBlock, { blockFit: 'cover' });
    await flush(20);
    expect(m2.el.querySelector('header')).toBeNull();
    expect(m2.el.innerHTML).not.toContain('cover');
    m2.done();
  });

  it('A3 GridFields undefined field early-return ignores allowUndefinedFields/makeVirtualField, emptyRoadblock explicit, TiForm 5 events', async () => {
    for (const allow of [true, false]) {
      const cv: any[] = [];
      const ch = vi.fn();
      const cf = vi.fn();
      const m = mountApp((Ti as any).TiGridFields, {
        data: { name: 'a' },
        fields: [{ name: 'name', title: 'Name', comType: 'TiInput' }],
        allowUndefinedFields: allow,
        makeVirtualField: allow,
        onChangeValidate: (v: any) => cv.push(v),
        onChange: ch,
        onChangeFields: cf,
      });
      await flush(40);
      emitChild(m.app, 'GFItField', 'value-change', { uniqKey: 'ghost', name: 'ghost', value: 'x', oldVal: undefined });
      await flush(60);
      expect(ch).toHaveBeenCalledTimes(0);
      expect(cf).toHaveBeenCalledTimes(0);
      expect(cv).toHaveLength(1);
      expect(cv[0].type).toBe('error');
      expect(cv[0].uniqKey).toBe('ghost');
      m.done();
    }

    const mEmpty = mountApp((Ti as any).TiGridFields, { data: {}, fields: [{ name: 'name', comType: 'TiInput' }] });
    await flush(30);
    expect(mEmpty.el.querySelector('.part-empty-tip')).toBeNull();
    mEmpty.done();
    const mEmpty2 = mountApp((Ti as any).TiGridFields, { data: {}, fields: [{ name: 'name', comType: 'TiInput' }], emptyRoadblock: { text: 'none' } });
    await flush(30);
    expect(mEmpty2.el.querySelector('.part-empty-tip')).toBeTruthy();
    mEmpty2.done();

    const domReady = vi.fn();
    const mF = mountApp((Ti as any).TiForm, { title: 'My Form Title', data: { name: 'a' }, fields: [{ name: 'name', title: 'Name', comType: 'TiInput' }], onDomReady: domReady });
    await flush(50);
    expect(mF.el.querySelector('.part-title')?.textContent).toContain('My Form Title');
    expect(domReady.mock.calls.length).toBe(1);
    expect(Object.keys(domReady.mock.calls[0][0]).sort()).toEqual(['el', 'main']);
    mF.done();
  });

  it('A4 LayoutGrid auto type order, gridStyle vs style, blockFit item class, resize wired via useViewport', async () => {
    const gIt: any = { name: 'a', comType: 'TiLabel', layout: { gridTemplateColumns: '1fr' } };
    autoSetLayoutItemType(gIt);
    expect(gIt.type).toBe('grid');
    const tIt: any = { name: 'b', comType: 'TiLabel', blocks: [{ name: 'c' }] };
    autoSetLayoutItemType(tIt);
    expect(tIt.type).toBe('tabs');
    const bIt: any = { name: 'c', body: { comType: 'TiLabel' }, comType: 'TiLabel' };
    autoSetLayoutItemType(bIt);
    expect(bIt.type).toBe('block');

    const m = mountApp((Ti as any).TiLayoutGrid, {
      className: 'lg-cn',
      gridStyle: { padding: '11px' },
      style: { margin: '9px' },
      layout: { gridTemplateColumns: '1fr' },
      blocks: [{ name: 'b1', blockFit: 'cover' }],
      schema: { b1: { comType: 'TiRoadblock', comConf: { text: 'B1' } } },
    }, { global: true });
    await flush(50);
    const root = m.el.querySelector('.ti-layout-grid') as HTMLElement || (m.el.firstElementChild as HTMLElement);
    expect(root.className).toContain('lg-cn');
    expect(root.style.padding).toBe('11px');
    expect(root.style.margin).toBe('');
    expect(m.el.querySelector('.grid-item-con')?.className).toContain('cover-parent');
    m.done();

    vi.useFakeTimers();
    (window as any).ResizeObserver = (globalThis as any).ResizeObserver;
    // Fresh stub instances list from global stub class is not exported on window after reassign; mount and call viewport callback via instances
    const resizeCalls: any[] = [];
    // Re-install fresh ROStub tracking instances into a local array
    const ros: any[] = [];
    class ROLocal {
      cb: any;
      constructor(cb: any) { this.cb = cb; ros.push(this); }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    (globalThis as any).ResizeObserver = ROLocal;
    (window as any).ResizeObserver = ROLocal;
    const mr = mountApp((Ti as any).TiLayoutGrid, {
      layout: { gridTemplateColumns: '1fr' },
      blocks: [{ name: 'b1' }],
      schema: { b1: { comType: 'TiRoadblock', comConf: { text: 'R' } } },
      onResize: (r: any) => resizeCalls.push(r),
    }, { global: true });
    await nextTick();
    expect(ros.length).toBeGreaterThan(0);
    for (const r of ros) r.cb([]);
    vi.advanceTimersByTime(150);
    expect(resizeCalls.length).toBeGreaterThanOrEqual(1);
    expect('width' in resizeCalls[0]).toBe(true);
    mr.done();
    vi.useRealTimers();
    installStubs();
  });

  it('A5 LayoutTabs first mount 1 tab-change, first switch from undefined, guard isAsyncFunc rules, changeTab bypass', async () => {
    const blocks = [{ name: 'info', title: 'Info' }, { name: 'detail', title: 'Detail' }];
    const tc: any[] = [];
    const m = mountApp((Ti as any).TiLayoutTabs, { blocks, onTabChange: (e: any) => tc.push(e) }, { global: true });
    await flush(40);
    expect(tc).toHaveLength(1);
    expect(tc[0].from).toBeUndefined();
    const tabEls = m.el.querySelectorAll('header .tab-item');
    expect(tabEls).toHaveLength(2);
    (tabEls[1] as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flush(30);
    expect(tc).toHaveLength(2);
    expect(tc[1].from).toBeUndefined();
    (tabEls[0] as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flush(30);
    expect(tc).toHaveLength(3);
    expect(tc[2].from).toBeTruthy();
    m.done();

    // Clicking current active tab invokes beforeTabChange once but does not emit tab-change
    const guardSpy = vi.fn(() => true);
    const tcCur: any[] = [];
    const mCur = mountApp((Ti as any).TiLayoutTabs, { blocks, beforeTabChange: guardSpy, onTabChange: (e: any) => tcCur.push(e) }, { global: true });
    await flush(40);
    (mCur.el.querySelectorAll('header .tab-item')[0] as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flush(30);
    expect(guardSpy).toHaveBeenCalledTimes(1);
    expect(tcCur).toHaveLength(1);
    mCur.done();

    const tc2: any[] = [];
    const m2 = mountApp((Ti as any).TiLayoutTabs, { blocks, beforeTabChange: () => Promise.resolve(false), onTabChange: (e: any) => tc2.push(e) }, { global: true });
    await flush(40);
    (m2.el.querySelectorAll('header .tab-item')[1] as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flush(30);
    expect(tc2).toHaveLength(2);
    m2.done();

    const tcSync: any[] = [];
    const mSync = mountApp((Ti as any).TiLayoutTabs, { blocks, beforeTabChange: () => false, onTabChange: (e: any) => tcSync.push(e) }, { global: true });
    await flush(40);
    (mSync.el.querySelectorAll('header .tab-item')[1] as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flush(30);
    expect(tcSync).toHaveLength(1);
    mSync.done();

    const tcAsyncFalse: any[] = [];
    const mAF = mountApp((Ti as any).TiLayoutTabs, { blocks, beforeTabChange: async () => false, onTabChange: (e: any) => tcAsyncFalse.push(e) }, { global: true });
    await flush(40);
    (mAF.el.querySelectorAll('header .tab-item')[1] as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flush(40);
    expect(tcAsyncFalse).toHaveLength(1);
    mAF.done();

    const tcRej: any[] = [];
    const mRej = mountApp((Ti as any).TiLayoutTabs, { blocks, beforeTabChange: async () => { throw new Error('guard-boom'); }, onTabChange: (e: any) => tcRej.push(e) }, { global: true });
    await flush(40);
    (mRej.el.querySelectorAll('header .tab-item')[1] as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flush(60);
    expect(tcRej).toHaveLength(1);
    expect(mRej.errors.some((e) => String(e).includes('guard-boom'))).toBe(true);
    mRej.done();

    const tc4: any[] = [];
    const m4 = mountApp((Ti as any).TiLayoutTabs, { blocks, beforeTabChange: () => false, onTabChange: (e: any) => tc4.push(e) }, { global: true });
    await flush(40);
    const instComp = (m4.app as any)._instance.subTree.component;
    const exposed = instComp?.exposeProxy || instComp?.exposed;
    const base4 = tc4.length;
    exposed.changeTab('detail');
    await flush(30);
    expect(tc4.length).toBe(base4 + 1);
    expect(tc4[tc4.length - 1].to.value).toBe('detail');
    m4.done();
  });

  it('A6 TabsForm defaultTab/tabMaxWidth unwired, dom-ready not re-emitted, pure tab click no change, keepTab works', async () => {
    const domReady = vi.fn();
    const chg = vi.fn();
    const fields: any[] = [
      { title: 'Tab1', uniqKey: 'tab-one', fields: [{ name: 'name', comType: 'TiInput', title: 'Name' }] },
      { title: 'Tab2', uniqKey: 'tab-two', fields: [{ name: 'age', comType: 'TiInputNum', title: 'Age' }] },
    ];
    const m = mountApp((Ti as any).TiTabsForm, { data: { name: 'init' }, fields, defaultTab: 'tab-two', tabMaxWidth: '55px', onDomReady: domReady, onChange: chg });
    await flush(50);
    expect((m.el.querySelector('[defaulttab]') as HTMLElement)?.getAttribute('defaulttab')).toBe('tab-two');
    expect(m.el.textContent).toContain('Name');
    expect(domReady.mock.calls.length).toBe(0);
    const innerTabsProps = vnodePropsByName(m.app, 'TiTabs');
    expect(innerTabsProps.length).toBeGreaterThan(0);
    expect(innerTabsProps[0].tabMaxWidth).toBeUndefined();
    expect(innerTabsProps[0].value).toBe('tab-one');
    const tabs = m.el.querySelectorAll('.part-tabs .tab-item, .ti-tabs .tab-item');
    expect(tabs.length).toBeGreaterThanOrEqual(2);
    (tabs[1] as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flush(30);
    (tabs[0] as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flush(30);
    expect(chg).toHaveBeenCalledTimes(0);
    m.done();

    const mK1 = mountApp((Ti as any).TiTabsForm, { data: { name: 'init' }, fields, keepTab: { keepAt: 'comp-a-tf-keep', keepMode: 'session' } });
    await flush(50);
    const kt = mK1.el.querySelectorAll('.part-tabs .tab-item, .ti-tabs .tab-item');
    (kt[1] as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flush(30);
    mK1.done();
    const mKeep = mountApp((Ti as any).TiTabsForm, { data: { name: 'init' }, fields, keepTab: { keepAt: 'comp-a-tf-keep', keepMode: 'session' } });
    await flush(50);
    expect(mKeep.el.textContent).toContain('Age');
    expect(mKeep.el.textContent).not.toContain('Name');
    mKeep.done();
  });

  it('A7 TabsForm controlled data write-back determines whether uncommitted input survives tab switch', async () => {
    // Uncommitted local input not emitted + parent not writing back data -> restored from data on return
    const mkFields: any[] = [
      { title: 'P1', uniqKey: 'p1', fields: [{ name: 'name', title: 'Name', comType: 'TiInput' }] },
      { title: 'P2', uniqKey: 'p2', fields: [{ name: 'age', title: 'Age', comType: 'TiInputNum' }] },
    ];
    const m = mountApp((Ti as any).TiTabsForm, { data: { name: 'init' }, fields: mkFields, changeMode: 'diff' }, { global: true });
    await flush(50);
    const input = m.el.querySelector('input') as HTMLInputElement;
    expect(input).toBeTruthy();
    input.value = 'local-typed-not-emitted';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await flush(20);
    const tabItems = m.el.querySelectorAll('.part-tabs .tab-item, .ti-tabs .tab-item');
    (tabItems[1] as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flush(40);
    (tabItems[0] as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flush(40);
    const backInput = m.el.querySelector('input') as HTMLInputElement;
    expect(backInput.value).toBe('init');
    m.done();
  });

  it('A8a TimeSlots renders default track, consumes className/style and merges native class', async () => {
    const chg = vi.fn();
    const m1 = mountApp((Ti as any).TiTimeSlots, {
      className: 'has-cn',
      style: { color: 'red' },
      class: 'native-x',
      value: [{ start: '09:00', end: '10:00' }, { start: '10:00', end: '11:00' }],
      onChange: chg,
    });
    await flush(20);
    expect(m1.el.textContent).not.toContain('This is TiTimeSlots');
    const r1 = m1.el.firstElementChild as HTMLElement;
    expect(r1.classList.contains('ti-time-slots')).toBe(true);
    expect(r1.className).toContain('has-cn');
    expect(r1.className).toContain('native-x');
    expect(r1.getAttribute('style')).toContain('color: red');
    expect(r1.querySelectorAll('.part-block').length).toBe(2);
    expect(chg).not.toHaveBeenCalled();
    m1.done();
  });

  it('A8b Weeks renders 7 equal columns, consumes className/style and emits change on day head click', async () => {
    const chg = vi.fn();
    const m2 = mountApp((Ti as any).TiWeeks, {
      className: 'has-weeks-cn',
      style: { color: 'red' },
      class: 'native-weeks-x',
      value: '2027-01-06',
      onChange: chg,
    });
    await flush(20);
    expect(m2.el.textContent).not.toContain('This is TiWeeks');
    const root = m2.el.firstElementChild as HTMLElement;
    expect(root.classList.contains('ti-weeks')).toBe(true);
    expect(root.className).toContain('has-weeks-cn');
    expect(root.className).toContain('native-weeks-x');
    expect(root.getAttribute('style')).toContain('color: red');
    expect(m2.el.querySelectorAll('.part-body > .part-day').length).toBe(7);
    expect(m2.el.querySelectorAll('.ti-time-slots').length).toBe(7);
    expect(chg).not.toHaveBeenCalled();
    (m2.el.querySelectorAll('.part-day-head')[1] as HTMLElement).click();
    await flush(20);
    expect(chg).toHaveBeenCalledTimes(1);
    m2.done();

    const m3 = mountApp((Ti as any).TiWeeks, { value: '2027-01-06', showTimeSlots: false });
    await flush(20);
    expect(m3.el.querySelectorAll('.ti-time-slots').length).toBe(0);
    expect(m3.el.querySelectorAll('.part-all-day').length).toBe(7);
    m3.done();
  });
});

describe('StepB Calendar valueTypeStrict opt-in', () => {
  it('B3 Calendar strict str/date/ms and timezone, legacy when valueTypeStrict is false or omitted', async () => {
    const mk = (extra: Record<string, any>) => {
      const out: any[] = [];
      const m = mountApp(TiCalendarSrc, { value: '2025-03-05', timezone: 'Z', valueType: 'str', ...extra, onChange: (v: any) => out.push(v) });
      return { m, out };
    };
    let { m, out } = mk({ valueTypeStrict: true, valueType: 'str' });
    await flush(30);
    clickCalDate(m.el, '2025-3-8');
    await flush(10);
    expect(out).toEqual(['2025-03-08']);
    m.done();

    ({ m, out } = mk({ valueTypeStrict: true, valueType: 'date' }));
    await flush(30);
    clickCalDate(m.el, '2025-3-8');
    await flush(10);
    expect((out[0] as Date).toISOString()).toBe('2025-03-08T00:00:00.000Z');
    m.done();

    ({ m, out } = mk({ valueTypeStrict: true, valueType: 'ms' }));
    await flush(30);
    clickCalDate(m.el, '2025-3-8');
    await flush(10);
    expect(out).toEqual([1741392000000]);
    m.done();

    ({ m, out } = mk({ valueTypeStrict: true, valueType: 'str', valueFormat: 'yyyy/MM/dd' }));
    await flush(30);
    clickCalDate(m.el, '2025-3-8');
    await flush(10);
    expect(out).toEqual(['2025/03/08']);
    m.done();

    ({ m, out } = mk({ valueTypeStrict: true, valueType: 'ms', timezone: 8 }));
    await flush(30);
    clickCalDate(m.el, '2025-3-8');
    await flush(10);
    expect((new Date(out[0] as number)).toISOString()).toBe('2025-03-07T16:00:00.000Z');
    m.done();

    ({ m, out } = mk({ valueTypeStrict: false, valueType: 'date' }));
    await flush(30);
    clickCalDate(m.el, '2025-3-8');
    await flush(10);
    expect(out).toEqual(['2025-3-8']);
    m.done();

    // Omitted valueTypeStrict stays legacy
    ({ m, out } = mk({ valueType: 'ms' }));
    await flush(30);
    clickCalDate(m.el, '2025-3-8');
    await flush(10);
    expect(out).toEqual(['2025-3-8']);
    m.done();
  });
});
