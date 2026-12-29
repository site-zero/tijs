// @vitest-environment happy-dom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import * as VueNs from 'vue';
import { compile } from '@vue/compiler-dom';
import fs from 'node:fs';
import path from 'node:path';
import * as Ti from '@site0/tijs';
import layoutGridSimpleExample from '../../lib/shelf/layout/grid/example/ex-simple';

const DOC_DIR = path.resolve(process.cwd(), 'doc/reference/30.components');
const PAGES = [
  'action/ti-action-bar.md',
  'action/ti-button.md',
  'action/ti-drop-tag.md',
  'action/ti-pager.md',
  'action/ti-sidebar.md',
  'action/ti-tabs.md',
  'edit/ti-batch-form.md',
  'edit/ti-code-editor.md',
  'edit/ti-edit-pairs.md',
  'edit/ti-edit-records.md',
  'edit/ti-edit-rich.md',
  'edit/ti-sorter.md',
  'shelf/ti-block.md',
  'shelf/ti-calendar.md',
  'shelf/ti-form.md',
  'shelf/ti-grid-fields.md',
  'shelf/ti-layout-grid.md',
  'shelf/ti-layout-tabs.md',
  'shelf/ti-tabs-form.md',
  'shelf/ti-time-slots.md',
  'shelf/ti-weeks.md',
];

beforeAll(() => {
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
      setMode: vi.fn(),
      setValue: (v: string) => { state.val = v; },
      getValue: () => state.val,
    };
    return {
      getValue: () => state.val,
      setValue: (v: string) => { state.val = v; },
      session,
      setTheme: vi.fn(),
      setOptions: vi.fn(),
      setReadOnly: vi.fn(),
      on: vi.fn(),
      getCursorPosition: () => ({ row: 0, column: 0 }),
      moveCursorToPosition: vi.fn(),
    };
  };
  (globalThis as any).ace = { version: '1.0.0-stub', edit: vi.fn(() => makeEditor()) };
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  sessionStorage.clear();
  localStorage.clear();
});

function camelize(s: string) {
  return s.replace(/-(\w)/g, (_, c) => c.toUpperCase());
}

function normProps(p: Record<string, any> | null | undefined) {
  const out: Record<string, any> = {};
  if (!p) return out;
  for (const k of Object.keys(p)) {
    if (/^on[A-Z]/.test(k) || k === 'key' || k === 'ref') continue;
    out[camelize(k)] = p[k];
  }
  return out;
}

describe('StepA doc install and global tag contract (T-INSTALL baseline)', () => {
  it('T-INSTALL installers register real SFCs, 76 keys, TiEditRichProse global tag, TiCalendar global tag', async () => {
    expect((Ti as any).tiAllComponents().size).toBe(76);
    const el = document.createElement('div');
    document.body.appendChild(el);
    const app = createApp({ render: () => h(app.component('TiCalendar') as any, { value: '2025-08-16' }) });
    (Ti as any).installTiComponents(app);
    expect(app.component('TiCalendar')).toBeTruthy();
    expect(app.component('TiEditPairs')).toBeTruthy();
    expect(app.component('TiBatchForm')).toBeTruthy();
    expect(app.component('TiEditRecords')).toBeTruthy();
    expect(app.component('TiTimeSlots')).toBeTruthy();
    expect(app.component('TiWeeks')).toBeTruthy();
    expect(app.component('TiEditRichProse')).toBe((Ti as any).TiEditRichProseInfo.com);
    expect(app.component('TiEditRich')).toBeUndefined();
    expect((Ti as any).tiGetComponent('TiEditRich', '')).toBeTruthy();
    expect((Ti as any).tiGetComponent('TiEditRichProse', '')).toBeUndefined();
    app.mount(el);
    await nextTick();
    expect(el.querySelector('.ti-calendar')).toBeTruthy();
    app.unmount();
    el.remove();
  });
});

describe('StepB doc minimal examples JSON/Vue Props equivalence and mount smoke', () => {
  for (const rel of PAGES) {
    it('minimal JSON/Vue equal + mount smoke: ' + rel, async () => {
      const txt = fs.readFileSync(path.join(DOC_DIR, rel), 'utf8').replace(/\r\n/g, '\n');
      expect(txt.startsWith('---\n')).toBe(true);
      expect(txt.split('---')[1]).toContain('status: done');
      const minSec = txt.slice(txt.indexOf('## 例子'), txt.indexOf('## 控件参数'));
      const jm = /```json\n([\s\S]*?)\n```/.exec(minSec)!;
      const xm = /```xml\n([\s\S]*?)\n```/.exec(minSec)!;
      const jobj = JSON.parse(jm[1]);
      const xml = xm[1];

      let { code } = compile(xml, { mode: 'module' });
      code = code
        .replace(/import\s*\{([\s\S]*?)\}\s*from\s*["']vue["'];?/g, (_m, inner) => {
          const mapped = inner.replace(/(\w+)\s+as\s+(\w+)/g, '$1: $2');
          return 'const {' + mapped + '} = Vue;';
        })
        .replace('export function render', 'function render') + '\nreturn render;';
      const render = new Function('Vue', code)(VueNs);
      const handler = vi.fn();
      const ctx = { onChange: handler, onFire: handler, onClick: handler, onTabChange: handler, onPageNumber: handler, onPageSize: handler } as any;

      const errors: unknown[] = [];
      const warns: string[] = [];
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation((...a: any[]) => {
        warns.push(a.map(String).join(' '));
      });
      const el = document.createElement('div');
      document.body.appendChild(el);
      let captured: any = null;
      const app = createApp({
        render: () => {
          captured = render(ctx, []);
          return captured;
        },
      });
      app.config.errorHandler = (err) => { errors.push(err); };
      (Ti as any).installTiComponents(app);
      app.mount(el);

      const vnodeProps = normProps(captured.props);
      expect(vnodeProps, rel + ' JSON vs Vue props').toEqual(jobj);

      if (rel.includes('ti-edit-rich.md')) {
        await vi.waitFor(() => expect(el.querySelector('.ti-edit-rich-prose')).toBeTruthy(), { timeout: 8000, interval: 50 });
      } else {
        await nextTick();
        await new Promise((r) => setTimeout(r, 150));
        await nextTick();
      }

      expect(errors, rel + ' mount errors').toEqual([]);
      expect(warns.filter((w) => w.includes('Failed to resolve component') || w.includes('Invalid vnode')), rel + ' warnings').toEqual([]);
      expect(el.innerHTML.length, rel + ' nonempty DOM').toBeGreaterThan(10);

      if (rel.endsWith('ti-time-slots.md') || rel.endsWith('ti-weeks.md')) {
        expect(Object.keys(vnodeProps)).toEqual([]);
      }
      warnSpy.mockRestore();
      app.unmount();
      el.remove();
    }, 20000);
  }
});

describe('StepB source example and registry example style fix (T06-F17)', () => {
  it('B4 ex-simple.ts uses gridStyle instead of ineffective style and doc simple JSON matches', () => {
    const conf: Record<string, any> = (layoutGridSimpleExample as any).comConf;
    expect(conf.style).toBeUndefined();
    expect(conf.gridStyle).toEqual({ padding: '10px' });

    const md = fs.readFileSync(path.join(DOC_DIR, 'shelf/ti-layout-grid.md'), 'utf8').replace(/\r\n/g, '\n');
    const moreSec = md.slice(md.indexOf('## 更多例子'), md.indexOf('## 总结'));
    const m = /```json\n([\s\S]*?)\n```/.exec(moreSec)!;
    const jsonConf = JSON.parse(m[1]);
    expect(jsonConf.gridStyle).toEqual({ padding: '10px' });
    expect(jsonConf.style).toBeUndefined();
  });
});
