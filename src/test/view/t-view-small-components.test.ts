// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, reactive } from 'vue';
import {
  installTiComponents, TiFalls, TiFallsInfo, TiHtmlPage, TiHtmlPageInfo,
  TiLoading, TiLoadingInfo, TiProcess, TiProcessInfo,
} from '@site0/tijs';

const cleanups: Array<() => void> = [];
afterEach(() => { while (cleanups.length) cleanups.pop()!(); document.body.innerHTML = ''; });

function mountComp(Comp: any, props: Record<string, any> = {}, listeners: Record<string, any> = {}, slots?: Record<string, any>) {
  const state = reactive({ ...props });
  const el = document.createElement('div'); document.body.appendChild(el);
  const app = createApp({ render: () => h(Comp, { ...state, ...listeners }, slots) });
  installTiComponents(app); app.config.warnHandler = () => {}; app.mount(el);
  cleanups.push(() => { app.unmount(); el.remove(); });
  return { el, app, state };
}
async function flush(ms = 20) {
  await nextTick(); await new Promise((r) => setTimeout(r, ms)); await nextTick();
}

describe('TiFalls（最短列瀑布流视图）', () => {
  it('渲染瀑布卡片而非占位文案，className 与 title/style 透传到根，注册信息去掉 scaffold 且示例有效', async () => {
    const t = mountComp(TiFalls as any, {
      className: 'fc',
      title: 'custom-title',
      style: { width: '120px' },
      data: [{ id: 'a', name: 'Alpha' }],
      comType: 'TiTextSnippet',
      comConf: { text: '=item.name' },
    });
    await flush();
    expect(t.el.textContent).not.toContain('TiFall Components');
    expect(t.el.querySelector('.slot-child')).toBeNull();
    const root = t.el.querySelector('.ti-falls') as HTMLElement;
    expect(root.tagName).toBe('DIV');
    expect(root.classList.contains('fc')).toBe(true);
    expect(root.getAttribute('title')).toBe('custom-title');
    expect(root.style.width).toBe('120px');
    expect(t.el.querySelectorAll('.part-falls-body > .part-item')).toHaveLength(1);
    expect(t.el.querySelector('.part-item')?.textContent).toContain('Alpha');
    expect((TiFallsInfo as any).tags ?? []).not.toContain('scaffold');
    expect(TiFallsInfo.group).toBe('html-content');
    expect(TiFallsInfo.defaultProps).toBe('simple');
    expect((TiFallsInfo.exampleProps as any).map((e: any) => e.name)).toEqual([
      'simple', 'wall-item', 'fixed-columns', 'empty',
    ]);
  });
});

describe('TiHtmlPage（修前修后一致）', () => {
  it('HtmlPage：undefined 渲染 No Conetnt，空串只渲染注释节点；插值与全局组件每次重编译', async () => {
    const t = mountComp(TiHtmlPage as any, { className: 'hp-cls', style: { marginTop: 6 } });
    const root = t.el.querySelector('.ti-html-page') as HTMLElement;
    expect(root.querySelector('article')?.textContent).toBe('No Conetnt');
    expect(root.classList.contains('hp-cls')).toBe(true);
    expect(root.style.marginTop).toBe('6px');
    t.state.content = ''; await flush();
    expect(root.querySelector('article')).toBeNull();
    expect(root.innerHTML).toContain('<!--');
    const t2 = mountComp(TiHtmlPage as any, { content: '<article class="doc-page"><p class="sum">sum={{ 1 + 2 }}</p><ti-loading /></article>' });
    await flush(20);
    expect(t2.el.querySelector('.sum')?.textContent).toBe('sum=3');
    expect(t2.el.querySelector('.ti-html-page .roadblock')).not.toBeNull();
    expect(typeof (TiHtmlPageInfo as any).com).toBe('object');
  });
});

describe('TiLoading（修前修后一致）', () => {
  it('默认 spinner、mode-fit/layout-A、autoI18n 开关文字与注册示例数量', () => {
    const t = mountComp(TiLoading as any, {});
    const main = t.el.querySelector('main.roadblock') as HTMLElement;
    for (const cls of ['ti-loading', 'mode-fit', 'layout-A']) expect(main.className).toContain(cls);
    const iconCls = main.querySelector('.part-icon i')?.className || '';
    expect(iconCls).toContain('fa-spinner'); expect(iconCls).toContain('fa-spin');
    expect(main.querySelector('.part-text span')?.textContent).not.toBe('');
    const literal = mountComp(TiLoading as any, { autoI18n: false });
    expect(literal.el.querySelector('.part-text span')?.textContent).toBe('i18n:loading');
    expect(TiLoadingInfo.exampleProps).toHaveLength(1);
  });

  it('click-icon/click-text 经 fallthrough 到达内部图标与文字，受 iconClickable/textClickable 开关控制', async () => {
    const onClickIcon: any[] = [], onClickText: any[] = [];
    const t = mountComp(TiLoading as any, { iconClickable: true, textClickable: true },
      { onClickIcon: (...a: any[]) => onClickIcon.push(a), onClickText: (...a: any[]) => onClickText.push(a) });
    (t.el.querySelector('.part-icon .ti-icon') as HTMLElement).click();
    (t.el.querySelector('.part-text span') as HTMLElement).click();
    await flush(5);
    expect(onClickIcon).toHaveLength(1); expect(onClickText).toHaveLength(1);
    const off = mountComp(TiLoading as any, { iconClickable: false, textClickable: false },
      { onClickIcon: () => onClickIcon.push('off'), onClickText: () => onClickText.push('off') });
    (off.el.querySelector('.part-icon .ti-icon') as HTMLElement).click();
    (off.el.querySelector('.part-text span') as HTMLElement).click();
    await flush(5);
    expect(onClickIcon).toHaveLength(1); expect(onClickText).toHaveLength(1);
  });
});

describe('TiProcess（F22 后补 logs 不挂 observer）', () => {
  it('初始传 logs 挂 MutationObserver 追加后滚到底；value 达 range 上限隐藏处理中动画', async () => {
    const logs = reactive(['a']);
    const t = mountComp(TiProcess as any, {
      title: 'Task', fillMode: 'fit', progress: { value: 0.2, range: [0, 100] }, logs, logPartStyle: { marginTop: 4 },
    });
    await flush(10);
    expect((t.el.querySelector('.ti-process') as HTMLElement).className).toContain('fit-parent');
    const box = t.el.querySelector('.part-logs') as HTMLElement;
    expect(box.style.marginTop).toBe('4px');
    expect(box.querySelectorAll('.log-line')).toHaveLength(2);
    Object.defineProperty(box, 'scrollHeight', { value: 1234, configurable: true });
    box.scrollTop = 0; logs.push('b'); await flush(30);
    expect(box.scrollTop).toBe(1234);
    t.state.progress = { value: 100, range: [0, 100] }; await flush(10);
    expect(t.el.querySelector('.part-logs .as-process')).toBeNull();
  });

  it('挂载时 logs=undefined 后补数组：容器出现但 push 不自动滚底；logs=[] 渲染框与 spinner', async () => {
    const t = mountComp(TiProcess as any, { progress: { value: 0.3 } });
    expect(t.el.querySelector('.part-logs')).toBeNull();
    const lateLogs = reactive<string[]>([]);
    t.state.logs = lateLogs; await flush(10);
    const box = t.el.querySelector('.part-logs') as HTMLElement;
    expect(box).not.toBeNull();
    Object.defineProperty(box, 'scrollHeight', { value: 888, configurable: true });
    box.scrollTop = 0; lateLogs.push('first', 'second'); await flush(30);
    expect(box.scrollTop).toBe(0);
    expect(box.querySelectorAll('.log-line')).toHaveLength(3);
  });

  it('abort 字符串配置与无参 emit；listPartStyle/listConf 落到内部 TiList 且用户键覆盖默认', async () => {
    const abortArgs: any[][] = [];
    const t = mountComp(TiProcess as any, {
      abort: 'CancelNow', logs: [], listData: [{ id: 1, text: 'row1' }], listPartStyle: { marginTop: 7 },
      listConf: { canSelect: true, className: 'user-list-cls' }, listCurrentRowIndex: 0,
    }, { onAbort: (...args: any[]) => abortArgs.push(args) });
    await flush(30);
    expect(t.el.querySelector('.part-abort')?.textContent).toContain('CancelNow');
    const partList = t.el.querySelector('.part-list') as HTMLElement;
    const innerList = partList.querySelector('.ti-list') as HTMLElement;
    expect(partList.getAttribute('style') || '').toBe('');
    expect(innerList.style.marginTop).toBe('7px');
    for (const cls of ['user-list-cls', 'border-dashed', 'is-selectable']) expect(innerList.className).toContain(cls);
    (t.el.querySelector('.part-abort > *') as HTMLElement).click(); await flush(5);
    expect(abortArgs).toHaveLength(1);
    expect(abortArgs[0]).toHaveLength(0);
    expect(innerList.textContent).toContain('row1');
    expect((TiProcessInfo.exampleProps || []).map((e: any) => e.name)).toEqual(['simple', 'abortable', 'list']);
  });
});
