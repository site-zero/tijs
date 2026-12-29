// @vitest-environment happy-dom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, ref } from 'vue';
import type { App, Component } from 'vue';
import * as Ti from '@site0/tijs';
import TiDropTagSrc from '../../lib/action/drop-tag/TiDropTag.vue';


function installStubs() {
  class ROStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  (globalThis as any).ResizeObserver = ROStub;
  (window as any).ResizeObserver = ROStub;
}

function mountApp(comp: Component, props: Record<string, any> = {}, opts: { global?: boolean; provide?: Record<any, any> } = {}) {
  const el = document.createElement('div');
  document.body.appendChild(el);
  const errors: unknown[] = [];
  const app: App = createApp({ render: () => h(comp as any, props) });
  app.config.errorHandler = (err) => { errors.push(err); };
  if (opts.provide) for (const k of Reflect.ownKeys(opts.provide)) app.provide(k as any, (opts.provide as any)[k]);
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

function emitChild(app: App, nameOrType: string | any, event: string, ...args: any[]) {
  const found: any[] = [];
  walkVnodes((app as any)._instance?.vnode, (v) => {
    const match = typeof nameOrType === 'string'
      ? (v.type?.__name || v.type?.name) === nameOrType
      : v.type === nameOrType;
    if (match) found.push(v);
  });
  if (!found.length) throw new Error('target child vnode not found for emit ' + String(nameOrType) + '.' + event);
  found[0].component!.emit(event, ...args);
}

const flush = async (ms = 20) => {
  await nextTick();
  await new Promise((r) => setTimeout(r, ms));
  await nextTick();
};

const opts2 = [{ value: 'zh-cn', text: '简体中文' }, { value: 'en', text: 'English' }];
const selectEnPayload = { current: { value: 'en', text: 'English' }, index: 1, checkedIds: [], checked: [] };
async function openDropAndSelect(app: App, el: HTMLElement) {
  const main = el.querySelector('.part-main') as HTMLElement;
  main.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await flush(50);
  expect(el.querySelector('.part-options')).toBeTruthy();
  emitChild(app, (Ti as any).TiList, 'select', selectEnPayload);
  await flush(30);
}

beforeAll(() => {
  installStubs();
  // Cross-realm happy-dom Document compatibility for isDocument(input instanceof Document) inside bundled Rects.createBy
  const OrigDoc: any = (globalThis as any).Document;
  if (OrigDoc && OrigDoc.prototype) {
    Object.defineProperty(OrigDoc, Symbol.hasInstance, {
      configurable: true,
      value: function (this: any, inst: any) {
        if (inst && inst.nodeType === 9) return true;
        return Function.prototype[Symbol.hasInstance].call(this, inst);
      },
    });
  }
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  sessionStorage.clear();
  localStorage.clear();
});

describe('StepA action legacy contracts', () => {
  it('A1 DropTag chip selection updates display, CommonProps/tipList apply, missing dict errors', async () => {
    const m = mountApp(TiDropTagSrc, { value: 'zh-cn', options: opts2, valueType: 'val', className: 'cn-x', style: { padding: '7px' }, tipList: { size: 's' } });
    await flush(30);
    const root = m.el.querySelector('.ti-drop-tag') as HTMLElement;
    expect(root).toBeTruthy();
    expect(root.className).toContain('cn-x');
    expect(root.style.padding).toBe('7px');
    (m.el.querySelector('.part-main') as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flush(50);
    expect(m.el.querySelector('.part-options')).toBeTruthy();
    const listProps = vnodePropsByName(m.app, 'TiList');
    expect(listProps.length).toBeGreaterThan(0);
    expect(listProps.some((lp: any) => lp.size === 's')).toBe(true);
    emitChild(m.app, (Ti as any).TiList, 'select', selectEnPayload);
    await flush(30);
    expect(root.textContent).toContain('English');
    m.done();

    const md = mountApp(TiDropTagSrc, { options: '#NoSuchDictXYZ' });
    await flush(40);
    expect(md.errors.map(String).join(' ')).toMatch(/Dictionay<NoSuchDictXYZ> NOT Exists/);
    md.done();
  });

  it('A2 ActionBar string and non-bus ActionEventInfo fire payloads, default 300ms leading debounce vs debounce:0', async () => {
    const fires: any[] = [];
    const items: any[] = [
      { text: 's1', action: 'save', value: 42, debounce: 0 },
      { text: 's2', action: 'close', debounce: 0 },
      { text: 's4', action: { name: 'doIt', payload: 'P1' }, value: 'X', debounce: 0 },
      { text: 's5', action: { name: 'doNil' }, debounce: 0 },
      { text: 's6', action: 'bus:> plain', debounce: 0 },
    ];
    const m = mountApp((Ti as any).TiActionBar, { items, onFire: (e: any) => fires.push(e) });
    await flush(30);
    const itemProps = vnodePropsByName(m.app, 'ItemAsAction');
    expect(itemProps.length).toBe(5);
    for (const p of itemProps) if (p.action) await p.action(p.value ?? p.uniqKey, {}, undefined);
    expect(fires).toHaveLength(5);
    expect(fires[0]).toEqual({ name: 'save', payload: 42 });
    expect(fires[1]).toEqual({ name: 'close', payload: expect.any(String) });
    expect(fires[2]).toEqual({ name: 'doIt', payload: 'P1' });
    expect(fires[3].name).toBe('doNil');
    expect(fires[3].payload).toBe(itemProps[3].uniqKey);
    expect(fires[4]).toEqual({ name: 'bus:> plain', payload: itemProps[4].uniqKey });
    m.done();

    const debFires: any[] = [];
    const md = mountApp((Ti as any).TiActionBar, { items: [{ text: 'd1', action: 'dflt' }], onFire: (e: any) => debFires.push(e) });
    await flush(30);
    const dp = vnodePropsByName(md.app, 'ItemAsAction')[0];
    await dp.action(dp.value ?? dp.uniqKey, {}, undefined);
    await dp.action(dp.value ?? dp.uniqKey, {}, undefined);
    expect(debFires).toHaveLength(1);
    md.done();
  });

  it('A3 ActionBar bus:true vs missing bus warn vs function callback vs Invoke 2-key/3-key', async () => {
    const busEmits: any[] = [];
    const fakeBus: any = { emit: (...a: any[]) => busEmits.push(a), onName: () => {}, offName: () => {} };
    const warns: string[] = [];
    vi.spyOn(console, 'warn').mockImplementation((...a: any[]) => { warns.push(a.map(String).join(' ')); });
    const busItems: any[] = [
      { text: 'b1', action: { name: 'busAct', payload: 'BP', bus: true }, debounce: 0 },
      { text: 'b2', action: { name: 'busAct2', payload: 'v-bus', bus: true }, debounce: 0 },
    ];
    const fires: any[] = [];
    const m1 = mountApp((Ti as any).TiActionBar, { items: busItems, onFire: (e: any) => fires.push(e) }, { provide: { [(Ti as any).BUS_KEY as any]: fakeBus } });
    await flush(30);
    for (const p of vnodePropsByName(m1.app, 'ItemAsAction')) if (p.action) await p.action(p.value ?? p.uniqKey, {}, fakeBus);
    expect(busEmits).toEqual([['busAct', 'BP'], ['busAct2', 'v-bus']]);
    expect(fires).toEqual([]);
    m1.done();

    const fires2: any[] = [];
    const m2 = mountApp((Ti as any).TiActionBar, { items: busItems, onFire: (e: any) => fires2.push(e) });
    await flush(30);
    for (const p of vnodePropsByName(m2.app, 'ItemAsAction')) if (p.action) await p.action(p.value ?? p.uniqKey, {}, undefined);
    expect(fires2).toEqual([]);
    expect(warns.some((w) => w.includes('need bug to notify'))).toBe(true);
    m2.done();

    const fnCalls: any[] = [];
    const invGlobal = vi.fn((v: any) => v);
    (globalThis as any).__compAInvGlobal = invGlobal;
    const items: any[] = [
      { text: 'f', action: (v: any, _vars: any, b: any) => fnCalls.push(['cb', v, !!b]), value: 'FV', debounce: 0 },
      { text: 'i2', action: { name: '__compAInvA', args: ['ctxA'] }, value: { ctxA: 'C2' }, debounce: 0 },
      { text: 'i3', action: { name: '__compAInvGlobal', args: ['ctxA'], partial: 'left' }, value: { ctxA: 'C1' }, debounce: 0 },
      { text: 'dis', action: 'disAct', disabled: true, debounce: 0 },
    ];
    const fires3: any[] = [];
    const busObj: any = { tag: 'bus', emit: () => {}, onName: () => {}, offName: () => {} };
    const m3 = mountApp((Ti as any).TiActionBar, { items, onFire: (e: any) => fires3.push(e) }, { provide: { [(Ti as any).BUS_KEY as any]: busObj } });
    await flush(30);
    for (const p of vnodePropsByName(m3.app, 'ItemAsAction')) if (p.action && !p.disabled) await p.action(p.value ?? p.uniqKey, {}, busObj);
    await flush(20);
    expect(fires3).toHaveLength(1);
    expect(fires3[0].name).toEqual({ name: '__compAInvA', args: ['ctxA'] });
    expect(fnCalls).toEqual([['cb', 'FV', true]]);
    expect(invGlobal).toHaveBeenCalledTimes(1);
    expect(invGlobal).toHaveBeenCalledWith('C1');
    delete (globalThis as any).__compAInvGlobal;
    m3.done();
  });

  it('A4 Button click vs action and CommonProps', async () => {
    const clicks: any[] = [];
    const acts: any[] = [];
    const m = mountApp((Ti as any).TiButton, { text: 'ok', value: 'V1', className: 'btn-cn', onClick: (v: any) => clicks.push(v) });
    await flush(20);
    (m.el.querySelector('.ti-button') as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true, button: 0 }));
    await nextTick();
    expect(clicks).toEqual(['V1']);
    expect(m.el.querySelector('.ti-button')?.className).toContain('btn-cn');
    m.done();

    const m2 = mountApp((Ti as any).TiButton, { text: 'ok', value: 'V2', action: (v: any) => acts.push(v), onClick: (v: any) => clicks.push(v) });
    await flush(20);
    (m2.el.querySelector('.ti-button') as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true, button: 0 }));
    await nextTick();
    expect(acts).toEqual(['V2']);
    expect(clicks).toEqual(['V1']);
    m2.done();
  });

  it('A5 Pager jumper pages, repeat page click, unavailable state, canAskPageSize false', async () => {
    const m = mountApp((Ti as any).TiPager, { mode: 'jumper', pageNumber: 3, pageCount: 30, totalCount: 2997, pageSize: 100 });
    await flush(20);
    expect(Array.from(m.el.querySelectorAll('.part.pages a')).map((a) => a.textContent?.trim())).toEqual(['3']);
    expect(m.el.querySelector('.part.pages')?.textContent).not.toContain('...');
    m.done();

    const pages: any[] = [];
    const m2 = mountApp((Ti as any).TiPager, { mode: 'button', pageNumber: 3, pageCount: 30, totalCount: 2997, pageSize: 100, onChangePageNumber: (p: any) => pages.push(p) });
    await flush(20);
    const links = Array.from(m2.el.querySelectorAll('.part.pages a'));
    const l5 = links.find((a) => a.textContent?.trim() === '5')!;
    l5.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    l5.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await nextTick();
    expect(pages.filter((p) => p === 5)).toHaveLength(2);
    m2.done();

    const m3 = mountApp((Ti as any).TiPager, { mode: 'jumper', pageNumber: 0, pageCount: 0, totalCount: 0, canAskPageSize: false });
    await flush(20);
    expect(m3.el.querySelectorAll('.part.pages a').length).toBe(0);
    m3.done();
  });

  it('A6 Sidebar disabled fire, click.prevent defaultPrevented, openNewTab top-level only, class vs className, id rule', async () => {
    const fires: any[] = [];
    const items: any[] = [
      { id: 'd1', title: 'Dis', href: 'https://example.com/a', disabled: true },
      { title: 'LinkTop', href: 'https://example.com/b' },
    ];
    const m = mountApp((Ti as any).TiSidebar, { items, openNewTab: true, class: 'native-cls', onFire: (e: any) => fires.push(e) });
    await flush(20);
    const nav = m.el.querySelector('nav') as HTMLElement;
    expect(nav.className).toContain('native-cls');
    expect(nav.className).toContain('ti-sidebar');
    const a = m.el.querySelector('a') as HTMLAnchorElement;
    expect(a.getAttribute('target')).toBe('_blank');
    const ret = a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await nextTick();
    expect(ret).toBe(false);
    expect(fires).toHaveLength(1);
    expect(fires[0].id).toBe('d1');
    expect(fires[0].disabled).toBe(true);
    expect('useCapture' in fires[0]).toBe(true);
    m.done();

    const m2 = mountApp((Ti as any).TiSidebar, { items: [{ title: 'L', href: 'https://x' }], className: 'only-cn' });
    await flush(20);
    expect((m2.el.querySelector('nav') as HTMLElement).className).toBe('only-cn');
    m2.done();

    const m3 = mountApp((Ti as any).TiSidebar, { items: [{ title: 'L', href: 'https://x', openNewTab: true }] });
    await flush(20);
    expect((m3.el.querySelector('a') as HTMLAnchorElement).getAttribute('target')).toBe(null);
    m3.done();

    const fires4: any[] = [];
    const m4 = mountApp((Ti as any).TiSidebar, { items: [{ title: 'NoId', key: 'custom-key' }], onFire: (e: any) => fires4.push(e) });
    await flush(20);
    (m4.el.querySelector('dt') as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await nextTick();
    expect(fires4).toHaveLength(1);
    expect(fires4[0].id).not.toBe('custom-key');
    expect(typeof fires4[0].id).toBe('string');
    m4.done();
  });

  it('A7 TiTabs click current also emits 2-arg change, style not bound on root, defaultTab unwired, keepTab single arg', async () => {
    const chg: any[] = [];
    const m = mountApp((Ti as any).TiTabs, { value: 'a', options: [{ value: 'a', text: 'A' }, { value: 'b', text: 'B' }], defaultTab: 'b', className: 'tc', style: { color: 'red' }, onChange: (...a: any[]) => chg.push(a) });
    await flush(30);
    const tabs = m.el.querySelectorAll('.tab-item');
    expect(tabs.length).toBe(2);
    (tabs[0] as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await nextTick();
    expect(chg).toHaveLength(1);
    expect(chg[0]).toHaveLength(2);
    const root = m.el.querySelector('.ti-tabs') as HTMLElement;
    expect(root.className).toContain('tc');
    expect(root.style.color).toBe('');
    m.done();

    const mK1 = mountApp((Ti as any).TiTabs, { options: [{ value: 'a', text: 'A' }, { value: 'b', text: 'B' }], keepTab: { keepAt: 'comp-a-tab-keep', keepMode: 'session' } });
    await flush(30);
    (mK1.el.querySelectorAll('.tab-item')[1] as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flush(30);
    mK1.done();
    const chg2: any[] = [];
    const m2 = mountApp((Ti as any).TiTabs, { value: 'a', options: [{ value: 'a', text: 'A' }, { value: 'b', text: 'B' }], keepTab: { keepAt: 'comp-a-tab-keep', keepMode: 'session' }, onChange: (...a: any[]) => chg2.push(a) });
    await flush(50);
    expect(chg2.length).toBe(1);
    expect(chg2[0]).toHaveLength(1);
    expect(chg2[0][0].value).toBe('b');
    m2.done();
  });
});

describe('StepB DropTag fixed selection notification', () => {
  it('B1 DropTag selection emits change + onValueChange in order, valueType shape, controlled dedup vs unwritten repeat', async () => {
    const order: string[] = [];
    const chg: any[] = [];
    const cb: any[] = [];
    const m = mountApp(TiDropTagSrc, {
      value: 'zh-cn',
      options: opts2,
      valueType: 'val',
      onValueChange: (v: any) => { cb.push(v); order.push('cb'); },
      onChange: (v: any) => { chg.push(v); order.push('emit'); },
    });
    await flush(30);
    await openDropAndSelect(m.app, m.el);
    expect(chg).toEqual(['en']);
    expect(cb).toEqual(['en']);
    expect(order).toEqual(['cb', 'emit']);
    expect((m.el.querySelector('.ti-drop-tag') as HTMLElement).textContent).toContain('English');
    m.done();

    // Unwritten parent: two independent instances each select 'en' once against value='zh-cn' -> 2 notifications total
    const chgRep: any[] = [];
    for (let i = 0; i < 2; i++) {
      const mr = mountApp(TiDropTagSrc, { value: 'zh-cn', options: opts2, valueType: 'val', onChange: (v: any) => chgRep.push(v) });
      await flush(30);
      await openDropAndSelect(mr.app, mr.el);
      mr.done();
    }
    expect(chgRep).toEqual(['en', 'en']);

    // Controlled parent updates shared ref -> second instance receives updated props.value and dedups via _.isEqual
    const model = ref('zh-cn');
    const chgCtrl: any[] = [];
    const el1 = document.createElement('div');
    const el2 = document.createElement('div');
    document.body.appendChild(el1);
    document.body.appendChild(el2);
    const mkControlled = (mountEl: HTMLElement) => {
      const a = createApp({
        render: () => h(TiDropTagSrc as any, {
          value: model.value,
          options: opts2,
          valueType: 'val',
          onChange: (v: any) => { chgCtrl.push(v); model.value = v; },
        }),
      });
      a.mount(mountEl);
      return a;
    };
    const appA = mkControlled(el1);
    const appB = mkControlled(el2);
    await flush(30);
    for (const pair of [[appA, el1], [appB, el2]] as any[]) {
      (pair[1].querySelector('.part-main') as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await flush(50);
      emitChild(pair[0], (Ti as any).TiList, 'select', selectEnPayload);
      await flush(30);
    }
    expect(chgCtrl).toEqual(['en']);
    appA.unmount();
    appB.unmount();
    el1.remove();
    el2.remove();

    const chgStd: any[] = [];
    const m2 = mountApp(TiDropTagSrc, { value: 'zh-cn', options: opts2, valueType: 'std-item', onChange: (v: any) => chgStd.push(v) });
    await flush(30);
    await openDropAndSelect(m2.app, m2.el);
    expect(chgStd).toHaveLength(1);
    expect(chgStd[0]).toMatchObject({ value: 'en', text: 'English' });
    m2.done();
  });
});
