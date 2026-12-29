// @vitest-environment happy-dom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import type { App, Component } from 'vue';
import * as Ti from '@site0/tijs';
import TiEditPairsSrc from '../../lib/edit/pair/TiEditPairs.vue';
import { build_obj_form_fields } from '../../lib/edit/pair/support';
import { useTiEditPairsApi } from '../../lib/edit/pair/use-edit-pairs-api';
import { useEditPairsForm } from '../../lib/edit/pair/gui-edit-pairs-form';

type AceLog = { modes: string[]; themes: string[]; readOnly: boolean[]; blurFns: any[]; editors: any[] };
let aceLog: AceLog;

function installStubs(log: AceLog) {
  class ROStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  (globalThis as any).ResizeObserver = ROStub;
  (window as any).ResizeObserver = ROStub;
  const makeEditor = () => {
    const state = { val: '' };
    const session = {
      on: vi.fn(),
      setMode: vi.fn((m: string) => { log.modes.push(m); }),
      setValue: (v: string) => { state.val = v; },
      getValue: () => state.val,
    };
    const ed = {
      getValue: () => state.val,
      setValue: (v: string) => { state.val = v; },
      session,
      setTheme: vi.fn((t: string) => { log.themes.push(t); }),
      setOptions: vi.fn(),
      setReadOnly: vi.fn((v: boolean) => { log.readOnly.push(v); }),
      on: vi.fn((ev: string, fn: any) => { if (ev === 'blur') log.blurFns.push(fn); }),
      getCursorPosition: () => ({ row: 0, column: 0 }),
      moveCursorToPosition: vi.fn(),
      __session: session,
    };
    log.editors.push(ed);
    return ed;
  };
  (globalThis as any).ace = { version: 'test', edit: vi.fn(() => makeEditor()) };
  (window as any).ace = (globalThis as any).ace;
}

function mountApp(comp: Component, props: Record<string, any> = {}, opts: { global?: boolean } = {}) {
  const el = document.createElement('div');
  document.body.appendChild(el);
  const errors: unknown[] = [];
  const app: App = createApp({ render: () => h(comp as any, props) });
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

function countByName(app: App, name: string) {
  let c = 0;
  walkVnodes((app as any)._instance?.vnode, (v) => {
    if ((v.type?.__name || v.type?.name) === name || v.type === (Ti as any)[name]) c++;
  });
  return c;
}

function vnodePropsByName(app: App, name: string) {
  const found: any[] = [];
  walkVnodes((app as any)._instance?.vnode, (v) => {
    const n = v.type?.__name || v.type?.name;
    if (n === name || v.type === (Ti as any)[name]) found.push(v.props || {});
  });
  return found;
}

function emitChild(app: App, nameOrType: any, event: string, ...args: any[]) {
  const found: any[] = [];
  walkVnodes((app as any)._instance?.vnode, (v) => {
    const match = typeof nameOrType === 'string' ? (v.type?.__name || v.type?.name) === nameOrType : v.type === nameOrType;
    if (match) found.push(v);
  });
  if (!found.length) throw new Error('target child vnode not found: ' + String(nameOrType));
  found[0].component!.emit(event, ...args);
}

const flush = async (ms = 20) => {
  await nextTick();
  await new Promise((r) => setTimeout(r, ms));
  await nextTick();
};

beforeAll(() => {
  aceLog = { modes: [], themes: [], readOnly: [], blurFns: [], editors: [] };
  installStubs(aceLog);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  sessionStorage.clear();
  localStorage.clear();
  aceLog.modes.length = 0;
  aceLog.themes.length = 0;
  aceLog.readOnly.length = 0;
  aceLog.blurFns.length = 0;
  aceLog.editors.length = 0;
});

describe('StepA edit legacy contracts', () => {
  it('A1 EditPairs form forwards change, fieldDepth/fields exact keys/valueType/FormConfig verified', async () => {
    const chg: any[] = [];
    const m = mountApp(TiEditPairsSrc, { value: { a: 1 }, formMode: 'form', onChange: (d: any) => chg.push(d) }, { global: true });
    await flush(30);
    emitChild(m.app, (Ti as any).TiForm, 'change', { a: 2 });
    expect(chg).toEqual([{ a: 2 }]);
    m.done();

    const mkFields = (p: any) => build_obj_form_fields(p, useTiEditPairsApi(p, (() => {}) as any)).map((f) => f.name);
    const base: any = { value: { general: { name: 'a', phone: { work: '1', mobile: '2' } }, flag: true } };
    const names0 = mkFields({ ...base, fieldDepth: 0 });
    expect(names0).toHaveLength(4);
    expect(names0.sort()).toEqual(['flag', 'general.name', 'general.phone.mobile', 'general.phone.work']);
    expect(mkFields({ ...base, fieldDepth: 2 }).sort()).toEqual(names0.slice().sort());
    expect(mkFields({ ...base, fieldDepth: 1 }).sort()).toEqual(['flag', 'general.name', 'general.phone']);

    const pf: any = { value: { general: { name: 'a' } }, fields: { general: { comType: 'TiLabel' } } };
    const fl = build_obj_form_fields(pf, useTiEditPairsApi(pf, (() => {}) as any));
    expect(fl.find((f) => f.name === 'general.name')?.comType).toBe('TiInput');

    const apiStr = useTiEditPairsApi({ value: '{"a":1}', valueType: 'obj' } as any, (() => {}) as any);
    expect(apiStr.ValueObj.value).toEqual({ a: 1 });
    expect(apiStr.ValueType.value).toBe('obj');

    const fc: any = useEditPairsForm({ value: { a: 1 } } as any, useTiEditPairsApi({ value: { a: 1 } } as any, (() => {}) as any));
    expect(fc.changeMode).toBe('all');
    expect(fc.layoutHint).toBe(1);
    expect(fc.maxFieldNameWidth).toBe(80);
    expect(fc.bodyPartGap).toBe('s');
  });

  it('A2 BatchForm uninit quick-syntax fails while explicit fields pass, simple works after init_ti_std_fields', async () => {
    const errs: unknown[] = [];
    const el = document.createElement('div');
    document.body.appendChild(el);
    const a = createApp({ render: () => h((Ti as any).TiBatchForm, { data: { age: 23 }, fields: ['#INPUT=name/Name'] }) });
    a.config.errorHandler = (e) => errs.push(e);
    a.mount(el);
    await flush(30);
    a.unmount();
    el.remove();
    expect(errs.map(String).join(' ')).toContain('Fail to found field');

    const mExp = mountApp((Ti as any).TiBatchForm, {
      data: { name: 'a' },
      fields: [{ name: 'name', title: 'Name', comType: 'TiInput' }],
    });
    await flush(30);
    expect(mExp.errors).toEqual([]);
    expect(mExp.el.innerHTML.length).toBeGreaterThan(100);
    const innerFormProps = vnodePropsByName(mExp.app, 'TiForm');
    expect(innerFormProps[0]?.changeMode).toBe('diff');
    mExp.done();

    // Run global field init last in this file's StepA sequence so uninit check above stays independent
    (Ti as any).init_ti_std_fields();
    const mSimple = mountApp((Ti as any).TiBatchForm, {
      data: { age: 23, name: 'xiaobai' },
      fields: ['#INPUT=name/Name', '#INPUT-INT=age/Age', '#TOGGLE=is_admin/Is Admin'],
    });
    await flush(40);
    expect(mSimple.errors).toEqual([]);
    expect(mSimple.el.innerHTML.length).toBeGreaterThan(1000);
    mSimple.done();
  });

  it('A3 CodeEditor masks/mode/readonly/debounce+blur and editorTheme default tomorrow/tomorrow_night_bright with chrome fallback', async () => {
    const m1 = mountApp((Ti as any).TiCodeEditor, { value: undefined });
    await flush(30);
    expect(countByName(m1.app, 'TiLoading')).toBe(0);
    expect((m1.el.querySelector('main') as HTMLElement).style.display).not.toBe('none');
    m1.done();

    const mLoad = mountApp((Ti as any).TiCodeEditor, { value: 'abc', editorStatus: 'loading' });
    await flush(30);
    expect(countByName(mLoad.app, 'TiLoading')).toBe(1);
    mLoad.done();

    const mEmpty = mountApp((Ti as any).TiCodeEditor, { value: 'abc', editorStatus: 'empty' });
    await flush(30);
    expect(countByName(mEmpty.app, 'TiRoadblock')).toBeGreaterThan(0);
    expect((mEmpty.el.querySelector('main') as HTMLElement).style.display).toBe('none');
    mEmpty.done();

    const mMode = mountApp((Ti as any).TiCodeEditor, { value: '', type: 'unknown-lang' });
    await flush(30);
    expect(aceLog.modes).toContain('ace/mode/unknown-lang');
    mMode.done();

    aceLog.modes.length = 0;
    const mJs = mountApp((Ti as any).TiCodeEditor, { value: '', type: 'js' });
    await flush(30);
    expect(aceLog.modes).toContain('ace/mode/javascript');
    mJs.done();

    aceLog.modes.length = 0;
    const mMime = mountApp((Ti as any).TiCodeEditor, { value: '', type: 'weird', mime: 'application/json' });
    await flush(30);
    expect(aceLog.modes).toContain('ace/mode/json');
    mMime.done();

    aceLog.modes.length = 0;
    const mText = mountApp((Ti as any).TiCodeEditor, { value: '' });
    await flush(30);
    expect(aceLog.modes).toContain('ace/mode/text');
    mText.done();

    // Default editorTheme is { light: 'tomorrow', dark: 'tomorrow_night_bright' } from TiCodeEditor withDefaults
    aceLog.themes.length = 0;
    const mTheme = mountApp((Ti as any).TiCodeEditor, { value: '' });
    await flush(30);
    expect(aceLog.themes).toContain('ace/theme/tomorrow');
    mTheme.done();

    aceLog.themes.length = 0;
    const mThemeDark = mountApp((Ti as any).TiCodeEditor, { value: '', theme: 'dark' });
    await flush(30);
    expect(aceLog.themes).toContain('ace/theme/tomorrow_night_bright');
    mThemeDark.done();

    aceLog.themes.length = 0;
    const mThemeEmptyObj = mountApp((Ti as any).TiCodeEditor, { value: '', editorTheme: {} });
    await flush(30);
    expect(aceLog.themes).toContain('ace/theme/chrome');
    mThemeEmptyObj.done();

    aceLog.readOnly.length = 0;
    const mRo = mountApp((Ti as any).TiCodeEditor, { value: '', readonly: true });
    await flush(30);
    expect(aceLog.readOnly).toEqual([true]);
    const roEd = aceLog.editors[aceLog.editors.length - 1];
    expect(roEd.__session.on).not.toHaveBeenCalled();
    expect(roEd.on).not.toHaveBeenCalledWith('blur', expect.any(Function));
    mRo.done();

    vi.useFakeTimers();
    const chg: any[] = [];
    const mDb = mountApp((Ti as any).TiCodeEditor, { value: '', debounce: 1000, onChange: (v: any) => chg.push(v) });
    await nextTick();
    const ed = aceLog.editors[aceLog.editors.length - 1];
    const sessionOnChange = ed.__session.on.mock.calls.find((c: any[]) => c[0] === 'change')?.[1];
    expect(sessionOnChange).toBeTruthy();
    ed.setValue('hello world');
    sessionOnChange({});
    vi.advanceTimersByTime(500);
    for (const bf of aceLog.blurFns) bf();
    await nextTick();
    expect(chg).toEqual(['hello world']);
    vi.advanceTimersByTime(1500);
    await nextTick();
    expect(chg).toEqual(['hello world', 'hello world']);
    mDb.done();
    vi.useRealTimers();
  });

  it('A4 EditRich schema vs global tag name, plugin object vs function-object, toolbar defaults, markdown throw, initial change', async () => {
    expect((Ti as any).tiGetComponent('TiEditRich', '')).toBeTruthy();
    expect((Ti as any).tiGetComponent('TiEditRichProse', '')).toBeUndefined();
    expect((Ti as any).tiGetComponent('TiEditRichProse', 'ti-edit-rich')).toBe((Ti as any).tiGetComponent('TiEditRich', ''));

    const chg: any[] = [];
    const m = mountApp((Ti as any).TiEditRichProseInfo.com, {
      value: '<p>hello <b>rich</b></p>',
      contentType: 'html',
      onChange: (s: any) => chg.push(s),
    }, { global: true });
    expect(m.app.component('TiEditRichProse')).toBeTruthy();
    await vi.waitFor(() => expect(m.el.querySelector('.ti-edit-rich-prose')).toBeTruthy(), { timeout: 8000, interval: 50 });
    await flush(250);
    expect(m.errors).toEqual([]);
    expect(chg.length).toBeGreaterThanOrEqual(1);
    expect(typeof chg[0]).toBe('string');
    expect(chg[0]).toContain('<strong>rich</strong>');
    m.done();

    const objSetup = vi.fn();
    const fnPlug: any = vi.fn();
    fnPlug.setup = vi.fn();
    const mPlug = mountApp((Ti as any).TiEditRichProseInfo.com, { plugins: [{ name: 'pObj', setup: objSetup }, fnPlug] }, { global: true });
    await vi.waitFor(() => expect(mPlug.el.querySelector('.ti-edit-rich-prose')).toBeTruthy(), { timeout: 8000, interval: 50 });
    await flush(200);
    expect(objSetup).not.toHaveBeenCalled();
    expect(fnPlug.setup).toHaveBeenCalledTimes(1);
    expect(mPlug.el.querySelector('header')).toBeTruthy();
    expect(mPlug.el.querySelectorAll('.ti-actionbar .bar-item-info')).toHaveLength(5);
    mPlug.done();

    const mEmpty = mountApp((Ti as any).TiEditRichProseInfo.com, { toolbar: [] }, { global: true });
    await vi.waitFor(() => expect(mEmpty.el.querySelector('.ti-edit-rich-prose')).toBeTruthy(), { timeout: 8000, interval: 50 });
    await flush(200);
    expect(mEmpty.el.querySelector('header')).toBeTruthy();
    expect(mEmpty.el.querySelectorAll('.ti-actionbar')).toHaveLength(1);
    expect(mEmpty.el.querySelectorAll('.ti-actionbar .bar-item-info')).toHaveLength(0);
    mEmpty.done();

    const mMd = mountApp((Ti as any).TiEditRichProseInfo.com, { contentType: 'markdown', value: '# x' }, { global: true });
    await flush(800);
    expect(mMd.errors.map(String).join(' ')).toContain('Markdown 格式不支持解析');
    mMd.done();
  }, 40000);

  it('A5 Sorter onChange double-call legacy snapshot, remove, canSetup false, exportApi', async () => {
    const calls: any[] = [];
    const m = mountApp((Ti as any).TiSorter, { value: { ct: 1 }, options: [{ value: 'ct', text: 'Created Time' }], onChange: (v: any) => calls.push(v) });
    await flush(40);
    emitChild(m.app, 'TiTags', 'click-tag', { name: 'ct', text: 'Created Time', icon: '', value: 1 });
    await flush(20);
    expect(calls).toEqual([{ ct: -1 }, { ct: -1 }]);
    expect(m.el.querySelector('.part-setup')).toBeTruthy();
    m.done();

    const callsRm: any[] = [];
    const mRm = mountApp((Ti as any).TiSorter, { value: { ct: 1, name: 1 }, canSetup: false, onChange: (v: any) => callsRm.push(v) });
    await flush(30);
    expect(mRm.el.querySelector('.part-setup')).toBeNull();
    emitChild(mRm.app, 'TiTags', 'remove', { name: 'ct' });
    await flush(20);
    expect(callsRm).toEqual([{ name: 1 }, { name: 1 }]);
    mRm.done();

    let apiGot: any = null;
    const mApi = mountApp((Ti as any).TiSorter, { exportApi: (a: any) => { apiGot = a; } });
    await flush(30);
    expect(apiGot).toBeTruthy();
    expect(typeof apiGot.setupSorterFields).toBe('function');
    mApi.done();
  });

  it('A6 EditRecords table.keepColumns hardcoded and minimal mount smoke', async () => {
    const m = mountApp((Ti as any).TiEditRecords, {
      value: [{ value: 'name', text: '姓名', tip: '用户姓名' }],
      newItem: { value: '->item-${N}', text: '->New Item ${N}' },
      table: { keepColumns: 'custom-cannot-override', className: 'fit-parent' },
    });
    await flush(60);
    expect(m.errors).toEqual([]);
    expect(m.el.innerHTML.length).toBeGreaterThan(1000);
    const tp = vnodePropsByName(m.app, 'TiTable');
    expect(tp.length).toBeGreaterThan(0);
    expect(tp[0].keepColumns).toBe('local: GUI-EditRecords-Table-Columns');
    expect(tp[0].className).toBe('fit-parent');
    m.done();
  });
});

describe('StepB EditPairs tabs change forwarding', () => {
  it('B2 EditPairs tabs mode forwards TiTabsForm change with identical payload', async () => {
    const chg: any[] = [];
    const m = mountApp(TiEditPairsSrc, {
      value: { a: 1 },
      formMode: 'tabs',
      groups: [{ text: 'G1', value: 'g1', fields: ['a'] }],
      onChange: (d: any) => chg.push(d),
    }, { global: true });
    await flush(40);
    const D = { a: 99 };
    emitChild(m.app, (Ti as any).TiTabsForm, 'change', D);
    expect(chg).toHaveLength(1);
    expect(chg[0]).toBe(D);
    m.done();
  });
});
