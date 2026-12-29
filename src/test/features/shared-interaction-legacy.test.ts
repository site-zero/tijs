// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { computed, reactive, ref } from 'vue';
import {
  AppEvents,
  Dragging,
  I18n,
  Rects,
  createAppBus,
  getAppTipsApi,
  getEnv,
  makeAppModelDataProps,
  makeAppModelEventListeners,
  getAppModelListenEvents,
  makeKeepProps,
  useClassStyle,
  useDeferList,
  useDocking,
  getDockingStyle,
  useDragging,
  useDropping,
  useEmitAdaptor,
  useGridLayout,
  useGridLayoutStyle,
  useGridLayoutTrack,
  useIconText,
  useKeep,
  useLargeScrolling,
  usePlaceholder,
  usePrefixSuffix,
  useReadonly,
  useRowIndent,
  useSelectable,
  useStdListItem,
  useTipable,
  useViewport,
  useVisibility,
  watchAppResize,
  type AppModelApi,
  type GridLayoutHint,
  type KeyboardStatus,
  type SelectableItem,
  type SelectableState,
} from '@site0/tijs';

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  document.body.innerHTML = '';
});

function makeSelState(): SelectableState<string> {
  return {
    currentId: null,
    checkedIds: new Map<string, boolean>(),
    ids: [],
    lastSelectId: undefined,
    lastSelectIndex: -1,
  };
}

describe('useSelectable legacy 契约', () => {
  it('getItem 返回真实非负下标时 select/toggle/checkAll 可执行；index:-1 一律拒绝', () => {
    const rows = [
      { id: 'a', ok: true },
      { id: 'b', ok: false },
      { id: 'c', ok: true },
    ];
    const withIndex = useSelectable<string>(
      { multi: true, canSelect: true, canCheckItem: { ok: true } },
      {
        getItem: (id): SelectableItem<string> | undefined => {
          const i = rows.findIndex((r) => r.id === id);
          return i < 0 ? undefined : { id, rawData: rows[i], index: i };
        },
      },
    );
    const st = makeSelState();
    withIndex.updateSelection(st, rows);
    withIndex.select(st, 'a', { ctrlKey: false });
    expect(st.checkedIds.get('a')).toBe(true);
    withIndex.toggleId(st, 'b'); // rawData.ok=false 被 Match 规则拦截
    expect(st.checkedIds.get('b')).toBeUndefined();
    withIndex.checkAll(st); // 只勾选放行项（c 被勾上，b 跳过）
    expect(st.checkedIds.get('c')).toBe(true);
    expect(st.checkedIds.get('b')).toBeUndefined();
    expect(withIndex.canSelectItem({ id: 'a', rawData: rows[0], index: -1 })).toBe(false);
    expect(withIndex.canCheckItem({ id: 'a', rawData: rows[0], index: -1 })).toBe(false);
    expect(withIndex.canSelectItem({ rawData: rows[0], index: 0 })).toBe(false); // 缺 id

    const negIndex = useSelectable<string>(
      { multi: true, canSelect: true },
      {
        getItem: (id) => {
          const i = rows.findIndex((r) => r.id === id);
          return i < 0 ? undefined : { id, rawData: rows[i], index: -1 }; // 模拟旧错误示例
        },
      },
    );
    const st2 = makeSelState();
    negIndex.updateSelection(st2, rows);
    negIndex.select(st2, 'a', {});
    negIndex.toggleId(st2, 'a');
    negIndex.checkAll(st2);
    expect(st2.checkedIds.size).toBe(0); // index:-1 使选择/勾选/全选全部失效
    expect(st2.currentId).toBeUndefined(); // updateSelection 把未传的第 3 参 undefined 写入 currentId
  });

  it('canSelectItem 默认看 props.canSelect，canCheckItem 默认看 props.multi，toggleId 要求两者同时通过', () => {
    const rows = [{ id: 'a' }];
    const getItem = (id: string) => ({ id, rawData: rows[0], index: 0 });
    const checkOnly = useSelectable<string>({ multi: true, canSelect: false }, { getItem });
    const st = makeSelState();
    checkOnly.updateSelection(st, rows);
    checkOnly.toggleId(st, 'a'); // canSelectItem false 直接 return
    expect(st.checkedIds.size).toBe(0);
    checkOnly.checkAll(st); // checkAll 只查 canCheckItem(multi=true)
    expect(st.checkedIds.get('a')).toBe(true);

    const selOnly = useSelectable<string>({ multi: false, canSelect: true }, { getItem });
    expect(selOnly.canSelectItem({ id: 'a', rawData: rows[0], index: 0 })).toBe(true);
    expect(selOnly.canCheckItem({ id: 'a', rawData: rows[0], index: 0 })).toBe(false);
  });

  it('getCurrentData 与 SelectEmitInfo.current 取首个勾选项而非 currentId 对应项', () => {
    const list = [
      { id: 'a', name: '甲' },
      { id: 'b', name: '乙' },
      { id: 'c', name: '丙' },
    ];
    const sel = useSelectable<string>({ multi: true, canSelect: true }, { getItem: () => undefined });
    const st = makeSelState();
    st.ids = ['a', 'b', 'c'];
    st.currentId = 'c'; // currentId 指向 c，但首个勾选项是 a（按 list 顺序）
    st.checkedIds = new Map([
      ['b', true],
      ['c', true],
      ['a', true], // Map 迭代顺序 b 在前，但 getCurrentData 按 list 下标 0..n 遍历，命中 a
    ]);
    expect(sel.getCurrentData(list, st)?.id).toBe('a');
    st.lastSelectIndex = 7;
    const info = sel.getSelectionEmitInfo(st, list, new Map(), 'old');
    expect(info.currentId).toBe('c');
    expect(info.current).toEqual({ id: 'a', name: '甲' }); // 与 currentId 'c' 不一致
    expect(info.checkedIds).toEqual(expect.arrayContaining(['a', 'b', 'c']));
    expect(Array.isArray(info.checkedIds)).toBe(true);
    expect(info.index).toBe(7); // index 是 lastSelectIndex
    expect(info.oldCurrentId).toBe('old');

    st.checkedIds = new Map([['c', true]]); // 只有 c 被勾选
    expect(sel.getCurrentData(list, st)?.id).toBe('c');
    st.currentId = null;
    expect(sel.getSelectionEmitInfo(st, list).current).toBeUndefined();
  });

  it('clampSelect 不在返回 API 上，且 updateSelection/resetSelection/selectRange 不自动执行它', () => {
    const list = ['a', 'b', 'c'].map((id) => ({ id }));
    const sel = useSelectable<string>(
      { multi: true, canSelect: true, maxChecked: 1, minChecked: 1 },
      { getItem: (id) => ({ id, rawData: list.find((x) => x.id === id), index: list.findIndex((x) => x.id === id) }) },
    );
    expect('clampSelect' in sel).toBe(false); // 未导出为 API

    const st = makeSelState();
    sel.updateSelection(st, list, 'a', ['a', 'b', 'c']); // maxChecked=1 但写入 3 个未裁剪
    expect(UtilKeys(st.checkedIds)).toEqual(expect.arrayContaining(['a', 'b', 'c']));
    expect(UtilKeys(st.checkedIds).length).toBe(3);

    sel.resetSelection(st, list); // reset 清空后不执行 minChecked=1 回补
    expect(st.checkedIds.size).toBe(0);
    expect(st.lastSelectId).toBeUndefined();

    st.checkedIds = new Map([['a', true], ['b', true], ['c', true]]);
    st.lastSelectId = 'c';
    sel.selectRange(st, st.ids, ['a', 'c']); // multi 直接调 selectRange 不调 clampSelect
    expect(st.checkedIds.size).toBe(3); // maxChecked=1 未裁剪

    // selectNone 清 checkedIds/currentId 但保留 lastSelectId：clampSelect 以 lastSelectId='c' 按 minChecked=1 回补 c
    sel.selectNone(st);
    expect(st.lastSelectId).toBe('c');
    expect(st.checkedIds.size).toBe(1);
    expect(st.checkedIds.get('c')).toBe(true);
    expect(st.currentId).toBeUndefined(); // multi 分支 min 回补不改 currentId

    // resetSelection 会把 lastSelectId 清成 undefined，此后 selectNone 触发的 clampSelect 首行因 nil lastId 直接 return
    sel.resetSelection(st, list);
    sel.selectNone(st);
    expect(st.checkedIds.size).toBe(0);

    // selectId 内部调 clampSelect：先写 lastSelectId 再执行，所以 min/max 生效
    st.checkedIds = new Map([['a', true], ['b', true], ['c', true]]);
    sel.selectId(st, 'b'); // 清空后勾 b，只有 1 个满足 min/max
    expect(st.checkedIds.get('b')).toBe(true);
    expect(st.checkedIds.size).toBe(1);
  });

  it('getDataId 兜底前缀与 isIDChecked 字符串键兼容、doAndEmit 顺序与深拷贝旧快照', () => {
    const sel = useSelectable<number>(
      { multi: true, canSelect: true, dftIdPrefix: 'item' },
      { getItem: () => undefined },
    );
    expect(sel.getDataId({}, 3)).toBe('item-3');
    expect(sel.getDataId({ value: 'v' }, 3)).toBe('v');
    expect(sel.getDataId({ id: 0 }, 1)).toBe(0); // id ?? value 对 0 保留 0

    const st = makeSelState() as unknown as SelectableState<number>;
    st.ids = [1, 2];
    st.checkedIds = new Map<number, boolean>([['1' as unknown as number, true]]); // 键为字符串 '1'
    expect(sel.isIDChecked(st, 1)).toBe(true); // 数字 1 查不到后查 '1'
    expect(sel.isIDChecked(st, undefined)).toBe(false);

    const calls: string[] = [];
    const oldChecked = st.checkedIds;
    void oldChecked;
    st.currentId = 1;
    st.lastSelectIndex = 0;
    sel.doAndEmit(
      st,
      [{ id: 1 }, { id: 2 }],
      () => {
        calls.push('mutate');
        st.currentId = 2;
        st.lastSelectIndex = 1;
      },
      (event, info) => {
        calls.push(`emit:${event}:${info.oldCurrentId}:${info.currentId}`);
      },
    );
    expect(calls).toEqual(['mutate', 'emit:select:1:2']);
  });

  it('updateSelection multi 会把非 nil currentId 一并放进 checkedIds；select 分流 shift/ctrl/canSelect', () => {
    const list = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    const sel = useSelectable<string>({ multi: true, canSelect: true }, { getItem: (id) => ({ id, rawData: list.find((r) => r.id === id), index: list.findIndex((r) => r.id === id) }) });
    const st = makeSelState();
    sel.updateSelection(st, list, 'c', ['a']); // currentId 'c' 不在受控 checkedIds 里也被 set
    expect(st.checkedIds.get('c')).toBe(true);
    expect(st.checkedIds.get('a')).toBe(true);

    const ks: KeyboardStatus = { shiftKey: true };
    sel.select(st, 'b', ks); // shift 区间选 [from, to]
    expect(st.lastSelectId).toBe('b');
    expect(st.checkedIds.get('b')).toBe(true);
    expect(st.checkedIds.get('c')).toBe(true);

    const single = useSelectable<string>({ multi: false, canSelect: false }, { getItem: (id) => ({ id, rawData: { id }, index: 0 }) });
    const st2 = makeSelState();
    single.select(st2, 'a', {}); // !multi && !canSelect 直接 return
    expect(st2.checkedIds.size).toBe(0);
  });
});

function UtilKeys(m: Map<unknown, boolean>): unknown[] {
  return [...m.keys()].filter((k) => m.get(k));
}

describe('useDragging / Dragging 位移、watchMode 与监听生命周期', () => {
  it('Dragging.update：offset 为相对起点累计位移，move 为相对上一次位置的单步位移，start 为视口坐标', () => {
    const viewport = Rects.createBy({ top: 100, left: 200, width: 800, height: 600 });
    const ing = new Dragging(viewport, { x: 250, y: 140 }); // 起点 clientX=250, clientY=140
    expect(ing.start).toEqual({ x: 50, y: 40 }); // start 为视口内坐标 (client - viewport.left/top)
    expect(ing.activeDistance).toBe(5);
    expect(ing.watchMode).toBe('pause');

    const r1 = ing.update({ x: 255, y: 140 }); // 距起点恰好 5px，严格 > 阈值才激活
    expect(r1).toBe(false);
    expect(ing.activated).toBe(false);
    expect(ing.offset).toEqual({ x: 5, y: 0 });
    expect(ing.move).toEqual({ x: 5, y: 0 });

    ing.update({ x: 266, y: 140 }); // 累计 x+16，单步 x+11
    expect(ing.offset).toEqual({ x: 16, y: 0 });
    expect(ing.move).toEqual({ x: 11, y: 0 });
    expect(ing.inview).toEqual({ x: 66, y: 40 });
    expect(ing.activated).toBe(true); // 16 > 5 已激活
  });

  it('Dragging.update 在越区 watchMode=pause/stop/play 下的返回值与死亡标记', () => {
    const viewport = Rects.createBy({ top: 0, left: 0, width: 500, height: 500 });
    // pause：越区直接返回 false 不激活
    const p = new Dragging(viewport, { x: 10, y: 10 });
    p.watchZone = Rects.createBy({ top: 0, left: 0, width: 100, height: 100 });
    expect(p.update({ x: 200, y: 10 })).toBe(false);
    expect(p.outOfWatch).toBe(true);
    expect(p.activated).toBe(false);
    expect(p.isDead()).toBe(false);

    // stop：越区标记死亡并返回 true
    const s = new Dragging(viewport, { x: 10, y: 10 });
    s.watchZone = Rects.createBy({ top: 0, left: 0, width: 100, height: 100 });
    s.watchMode = 'stop';
    expect(s.update({ x: 200, y: 10 })).toBe(true);
    expect(s.isDead()).toBe(true);
    expect(s.update({ x: 210, y: 10 })).toBe(false); // _dead 后不再响应 update

    // play：越区仍正常走激活流程
    const pl = new Dragging(viewport, { x: 10, y: 10 });
    pl.watchZone = Rects.createBy({ top: 0, left: 0, width: 100, height: 100 });
    pl.watchMode = 'play';
    expect(pl.update({ x: 150, y: 10 })).toBe(true);
    expect(pl.outOfWatch).toBe(true);
    expect(pl.activated).toBe(true);
  });

  it('useDragging：body 监听安装/回调顺序、未越过阈值不 onMoving、不注册 click 拦截、release 只摘 pointerdown', async () => {
    const watchEl = document.createElement('div');
    document.body.appendChild(watchEl);
    vi.spyOn(watchEl, 'getBoundingClientRect').mockReturnValue({
      top: 0, left: 0, width: 400, height: 300, right: 400, bottom: 300, x: 0, y: 0, toJSON() { return {}; },
    } as DOMRect);

    const events: string[] = [];
    const onClickDoc = vi.fn();
    document.addEventListener('click', onClickDoc);
    let capturedDestroy: (() => void) | undefined;

    const release = useDragging({
      getWatchTarget: () => watchEl,
      onReady: () => { events.push('ready'); },
      onStart: () => { events.push('start'); },
      onMoving: (ing) => { events.push(`moving:${ing.offset.x}:${ing.move.x}`); },
      onEnd: () => { events.push('end'); },
      onDestroy: (cb) => { capturedDestroy = cb; },
    });
    expect(typeof release).toBe('function');
    expect(capturedDestroy).toBe(release); // onDestroy 收到的就是 release

    // _.delay(..., 0) 异步挂载 pointerdown：同步立即派发 pointerdown 不会触发
    watchEl.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 10, clientY: 10 }));
    expect(events).toEqual([]);
    await new Promise((r) => setTimeout(r, 20));

    watchEl.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 10, clientY: 10 }));
    expect(events).toEqual(['ready']);

    // 移动 2px 未过阈值：update 返回 false，onMoving 不调
    document.body.dispatchEvent(new MouseEvent('pointermove', { clientX: 12, clientY: 10 }));
    expect(events).toEqual(['ready']);

    // 移动至 x=30（offset.x=20, move.x=18）：先 onStart 后 onMoving
    document.body.dispatchEvent(new MouseEvent('pointermove', { clientX: 30, clientY: 10 }));
    expect(events).toEqual(['ready', 'start', 'moving:20:18']);

    // 激活后点击 click 不会被 useDragging 拦截（click 正常冒泡到 document）
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 30, clientY: 10 }));
    expect(onClickDoc).toHaveBeenCalledTimes(1);

    // 活动拖拽中调用 release() 只摘 watchTarget 的 pointerdown，body pointermove 仍挂到 pointerup
    release();
    document.body.dispatchEvent(new MouseEvent('pointermove', { clientX: 40, clientY: 10 }));
    expect(events).toContain('moving:30:10');

    // pointerup 触发 onEnd（activated 被置 false 后回调，顺序在回调前改 false）并清理 body 监听
    document.body.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, clientX: 40, clientY: 10 }));
    expect(events[events.length - 1]).toBe('end');
    const beforeLen = events.length;
    document.body.dispatchEvent(new MouseEvent('pointermove', { clientX: 50, clientY: 10 }));
    expect(events.length).toBe(beforeLen);

    // release 后再次 pointerdown 不再触发 ready（0ms 延迟挂载早已完成）
    watchEl.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 10, clientY: 10 }));
    expect(events.length).toBe(beforeLen);
    document.removeEventListener('click', onClickDoc);
  });

  it('useDragging 在 watchMode=stop 越区时先调 onMoving(isDead=true) 再触发 onEnd；onReady 中 stopDragging 则不启动 body 监听', async () => {
    const watchEl = document.createElement('div');
    document.body.appendChild(watchEl);
    vi.spyOn(watchEl, 'getBoundingClientRect').mockReturnValue({
      top: 0, left: 0, width: 200, height: 200, right: 200, bottom: 200, x: 0, y: 0, toJSON() { return {}; },
    } as DOMRect);

    const seq: string[] = [];
    const rel1 = useDragging({
      getWatchTarget: () => watchEl,
      getWatchZone: () => Rects.createBy({ top: 0, left: 0, width: 40, height: 40 }),
      onReady: (ing) => { ing.watchMode = 'stop'; },
      onStart: () => { seq.push('start'); },
      onMoving: (ing) => { seq.push(`moving:dead=${ing.isDead()}`); },
      onEnd: () => { seq.push('end'); },
    });
    await new Promise((r) => setTimeout(r, 20));
    watchEl.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 10, clientY: 10 }));
    document.body.dispatchEvent(new MouseEvent('pointermove', { clientX: 25, clientY: 10 })); // 15px > 5 激活
    document.body.dispatchEvent(new MouseEvent('pointermove', { clientX: 80, clientY: 10 })); // 越出 40x40 watchZone
    expect(seq).toEqual(['start', 'moving:dead=false', 'moving:dead=true', 'end']);
    rel1();

    // onReady stopDragging：不挂 body move/up 监听
    const seq2: string[] = [];
    const rel2 = useDragging({
      getWatchTarget: () => watchEl,
      onReady: (ing) => { ing.stopDragging(); },
      onStart: () => { seq2.push('start'); },
      onMoving: () => { seq2.push('moving'); },
    });
    await new Promise((r) => setTimeout(r, 20));
    watchEl.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 10, clientY: 10 }));
    document.body.dispatchEvent(new MouseEvent('pointermove', { clientX: 40, clientY: 10 }));
    expect(seq2).toEqual([]);
    rel2();
  });
});

describe('useDropping 安装前提与回调顺序', () => {
  function makeDragEvent(type: string): DragEvent {
    const ev = new Event(type, { bubbles: true, cancelable: true }) as DragEvent;
    Object.defineProperty(ev, 'dataTransfer', {
      value: { files: [] },
    });
    return ev;
  }

  it('提供 enter 时 dragenter 安装 body/document 监听；drop 顺序为内部清理→drop→leave，drop 后 body 清理', () => {
    const target = document.createElement('div');
    const child = document.createElement('span');
    target.appendChild(child);
    document.body.appendChild(target);

    const calls: string[] = [];
    const register = useDropping({
      target: () => target,
      enter: (el, src) => { calls.push(`enter:${src.tagName}`); expect(el).toBe(target); },
      over: (_el, src) => { calls.push(`over:${src.tagName}`); },
      leave: (_el, src) => { calls.push(`leave:${src.tagName}`); },
      drop: (files) => { calls.push(`drop:${files ? files.length : 'none'}`); },
    });
    register();
    expect(target).toBeInstanceOf(HTMLElement);

    target.dispatchEvent(makeDragEvent('dragenter'));
    expect(calls).toEqual(['enter:DIV']); // 参数 src 为 e.target（当前派发元素）

    // body 上在目标外触发 dragover -> leave
    document.body.dispatchEvent(makeDragEvent('dragover'));
    expect(calls).toEqual(['enter:DIV', 'leave:BODY']);

    calls.length = 0;
    target.dispatchEvent(makeDragEvent('drop'));
    expect(calls).toEqual(['drop:0', 'leave:DIV']); // drop 在前，随后 leave（内部 depose 已先跑）

    // drop 后 body 监听已摘除：再在 body 派发 dragover/pointerup 不再触发 over/leave
    calls.length = 0;
    document.body.dispatchEvent(makeDragEvent('dragover'));
    document.body.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
    expect(calls).toEqual([]);
  });

  it('未提供 enter 时 dragenter 不安装 body 监听，body pointerup 不会调 leave；register 重新读取 target()', () => {
    const t1 = document.createElement('div');
    const t2 = document.createElement('div');
    document.body.append(t1, t2);
    const cur = ref<HTMLElement | null>(t1);
    const calls: string[] = [];
    const register = useDropping({
      target: () => cur.value,
      leave: () => { calls.push('leave'); },
      drop: () => { calls.push('drop'); },
    });
    register();
    t1.dispatchEvent(makeDragEvent('dragenter'));
    document.body.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
    expect(calls).toEqual([]); // 没传 enter，body 上没挂 pointerup

    cur.value = t2;
    register(); // 重取 target() 绑定新元素 t2
    t2.dispatchEvent(makeDragEvent('drop'));
    expect(calls).toEqual(['drop', 'leave']); // 目标 drop 路径内部不依赖 enter 也会调 leave

    // 缺 $el 时 register 安全跳过：target 返回 null 不抛错
    cur.value = null;
    expect(() => register()).not.toThrow();
  });
});

describe('useDeferList 异步、非原生 async 函数与异常保留队列', () => {
  it('原生 async defer 被 await 顺序执行，成功后清空队列 resolve undefined', async () => {
    const defer = useDeferList();
    const order: string[] = [];
    defer.addDefer(async () => {
      order.push('a-start');
      await new Promise((r) => setTimeout(r, 20));
      order.push('a-end');
    });
    defer.addDefer(() => { order.push('b'); });
    const p = defer.tryDeferList();
    expect(p).toBeInstanceOf(Promise);
    const ret = await p;
    expect(ret).toBeUndefined();
    expect(order).toEqual(['a-start', 'a-end', 'b']);

    await defer.tryDeferList(); // 队列已清空，不重复执行
    expect(order).toEqual(['a-start', 'a-end', 'b']);
  });

  it('返回 Promise 的普通函数不被 isAsyncFunc 识别为异步而不被 await', async () => {
    const defer = useDeferList();
    const order: string[] = [];
    defer.addDefer(() => {
      return new Promise<void>((r) => setTimeout(() => { order.push('slow'); r(); }, 30));
    });
    defer.addDefer(() => { order.push('next'); });
    await defer.tryDeferList();
    expect(order).toEqual(['next']); // next 先执行且队列已清，slow 在 30ms 后才异步落
    await new Promise((r) => setTimeout(r, 50));
    expect(order).toEqual(['next', 'slow']);
  });

  it('中途抛错 reject 且不执行清空语句：再次 tryDeferList 会重跑先前已执行项，clearDefer 可终止重跑', async () => {
    const defer = useDeferList();
    const ran: string[] = [];
    let shouldFail = true;
    defer.addDefer(() => { ran.push('first'); });
    defer.addDefer(() => {
      ran.push('second');
      if (shouldFail) throw new Error('defer boom');
    });

    await expect(defer.tryDeferList()).rejects.toThrow('defer boom');
    expect(ran).toEqual(['first', 'second']);

    shouldFail = false;
    await defer.tryDeferList(); // 队列未清，first 被重复执行
    expect(ran).toEqual(['first', 'second', 'first', 'second']);

    await defer.tryDeferList(); // 成功后清空
    expect(ran).toEqual(['first', 'second', 'first', 'second']);

    // 另一个实例演示失败后 clearDefer 阻止重跑
    const d2 = useDeferList();
    let n = 0;
    d2.addDefer(() => { n++; });
    d2.addDefer(() => { throw new Error('x'); });
    try {
      await d2.tryDeferList();
    } catch {
      d2.clearDefer();
    }
    await d2.tryDeferList();
    expect(n).toBe(1);
  });
});

describe('useAppBus 多实例共享 BUS 与 resize/depose 边界', () => {
  it('createAppBus 覆盖全局 env BUS，卸载回调清空 env 并 depose，但 bus 实例方法与 resize 监听仍活', () => {
    const allBus = getEnv<Map<string, unknown>>('ALL_BUS');
    const size0 = allBus.size;

    let depose1!: () => void;
    let depose2!: () => void;
    const bus1 = createAppBus((h) => { depose1 = h; });
    expect(getEnv('BUS')).toBe(bus1);
    const bus2 = createAppBus((h) => { depose2 = h; });
    expect(getEnv('BUS')).toBe(bus2); // 多实例覆盖同一 env 'BUS'
    expect(allBus.size).toBe(size0 + 2);

    const onResize1 = vi.fn();
    bus1.on(AppEvents.APP_RESIZE, onResize1);
    watchAppResize(bus1, window); // 注册匿名 resize 监听

    onResize1.mockClear();
    window.dispatchEvent(new Event('resize'));
    expect(onResize1).toHaveBeenCalledTimes(1);
    expect(onResize1.mock.calls[0][0]).toMatchObject({ name: AppEvents.APP_RESIZE, data: undefined }); // 回调收 BusMsg

    depose1(); // 即使 env 已属于 bus2，卸载 bus1 也无条件 setEnv('BUS', null)
    expect(getEnv('BUS', 'EMPTY')).toBe('EMPTY'); // null 经 getEnv ?? dft 回退为 'EMPTY'
    expect(allBus.size).toBe(size0 + 1); // depose 只把自身从 ALL_BUS 删除

    // bus1.depose 未清空监听器：dispatch resize 后匿名 resize 回调仍调 bus1.emit
    onResize1.mockClear();
    window.dispatchEvent(new Event('resize'));
    expect(onResize1).toHaveBeenCalledTimes(1);

    depose2();
    expect(allBus.size).toBe(size0);
    expect(getEnv('BUS', 'EMPTY')).toBe('EMPTY');
  });
});

describe('AppModelBinding 纯函数与 api/payload 双参约定', () => {
  it('makeAppModelDataProps 任意字符串作为 prop 名、数组/映射浅取路径、null/空串返回 {}', () => {
    const result = { value: { a: 1 }, a: { b: 2 }, name: 'n' };
    expect(makeAppModelDataProps(null, () => result)).toEqual({});
    expect(makeAppModelDataProps('', () => result)).toEqual({}); // 空串 falsy 也返回 {}
    const p1 = makeAppModelDataProps('value', () => result);
    expect(Object.keys(p1)).toEqual(['value']);
    expect(p1.value).toEqual(result); // 字符串分支赋的是整个 result 的深拷贝，不是 result.value
    expect(p1.value).not.toBe(result);
    const p2 = makeAppModelDataProps('name', () => result); // 非 "value" 的字符串也作为 prop 名，仍绑整个 result
    expect(p2).toEqual({ name: result });
    expect(p2.name).not.toBe(result);
    const p3 = makeAppModelDataProps(['a'], () => result);
    expect(p3).toEqual({ a: { b: 2 } });
    expect(p3.a).toBe(result.a); // 数组分支不 clone
    expect(makeAppModelDataProps({ 'a.b': 'x.y' }, () => ({ a: { b: 7 } }))).toEqual({ 'x.y': 7 }); // 源键按 _.get 路径读，目标键 props[toKey] 平铺写 // dataProps 映射用 props[toKey] 平铺键不 _.set
  });

  it('Listeners 须以 (api, payload) 双参调用；直接 v-on 单参传入会把载荷塞进 api 并把 payload=undefined 写回', async () => {
    const setResult = vi.fn(async (_v: unknown) => {});
    const assignResult = vi.fn(async (_m: unknown) => {});
    const convertResult = vi.fn(async (v: unknown) => v);
    const customFn = vi.fn(async (_api: AppModelApi, _payload?: unknown) => {});

    const ls = makeAppModelEventListeners({
      COM_TYPE: 'TiAppModal',
      bindingEvent: {
        save: { 'a.b': 'x.y' },
        pick: ['n'],
        custom: customFn,
      },
      convertResult,
      setResult,
      assignResult,
    });
    const apiMock = { result: ref(1) } as unknown as AppModelApi;

    await ls.save!(apiMock, { a: { b: 9 } });
    expect(assignResult).toHaveBeenLastCalledWith({ x: { y: 9 } }); // 映射分支用 _.set 生成嵌套 meta

    await ls.pick!(apiMock, { n: 3, m: 4 });
    expect(assignResult).toHaveBeenLastCalledWith({ n: 3 });

    customFn.mockClear();
    setResult.mockClear();
    convertResult.mockClear();
    await ls.custom!(apiMock, { z: 1 });
    expect(customFn).toHaveBeenCalledTimes(1);
    expect(customFn.mock.calls[0]).toEqual([apiMock, { z: 1 }]);
    expect(convertResult).not.toHaveBeenCalled(); // 自定义 handler 原样作为监听器，不经 convertResult/setResult
    expect(setResult).not.toHaveBeenCalled();

    const lsStr = makeAppModelEventListeners({
      COM_TYPE: 'T',
      bindingEvent: 'select.checkedIds',
      convertResult,
      setResult,
      assignResult,
    });
    setResult.mockClear();
    await lsStr.select!(apiMock, { checkedIds: ['id1'] });
    expect(setResult).toHaveBeenCalledTimes(1);
    expect(setResult).toHaveBeenCalledWith(['id1']); // 取的是 _.get(re, 'checkedIds') 传给 setResult，而非 assignResult

    // 错误直接 v-on 模拟：组件 emit 只给 1 个实参 -> payload 形参为 undefined
    setResult.mockClear();
    await lsStr.select!({ checkedIds: ['real'] } as unknown as AppModelApi);
    expect(setResult).toHaveBeenCalledWith(undefined);

    // 对象分支里的键名是字面事件名（'a.b' 作为对象键不会按点号拆事件名）
    const lsObjKey = makeAppModelEventListeners({
      COM_TYPE: 'T',
      bindingEvent: { 'a.b': ['v'] },
      setResult,
      assignResult,
    });
    expect(Object.keys(lsObjKey)).toEqual(['a.b']);

    expect(getAppModelListenEvents('select.checkedIds')).toEqual(['select']);
    expect(getAppModelListenEvents('.leading')).toEqual(['.leading']); // pos===0 不按点号拆分
    expect(getAppModelListenEvents({ a: ['x'], b: { x: 'y' } })).toEqual(['a', 'b']);
    expect(getAppModelListenEvents('')).toEqual([]); // 空串 falsy 返回 []
    expect(getAppModelListenEvents(null)).toEqual([]);
  });
});

describe('useViewport 尺寸读取、emit 条件与 startWatch', () => {
  it('宽高分别独立判断 >0 更新，emit 每次读取都触发（含 0 尺寸），updateViewPortSize 为立即函数，startWatch 不先 disconnect', () => {
    const observed: Element[] = [];
    const disconnectSpy = vi.fn();
    const OriginalRO = globalThis.ResizeObserver;
    class FakeRO {
      cb: ResizeObserverCallback;
      constructor(cb: ResizeObserverCallback) { this.cb = cb; }
      observe(el: Element) { observed.push(el); }
      disconnect() { disconnectSpy(); }
      unobserve() {}
    }
    globalThis.ResizeObserver = FakeRO as unknown as typeof ResizeObserver;

    try {
      const el1 = document.createElement('div');
      const el2 = document.createElement('div');
      let w = 100, h = 0;
      vi.spyOn(el1, 'getBoundingClientRect').mockImplementation(() => ({ top: 0, left: 0, width: w, height: h, right: w, bottom: h, x: 0, y: 0, toJSON() { return {}; } }) as DOMRect);
      vi.spyOn(el2, 'getBoundingClientRect').mockReturnValue({ top: 0, left: 0, width: 300, height: 200, right: 300, bottom: 200, x: 0, y: 0, toJSON() { return {}; } } as DOMRect);

      let el = el1;
      const emit = vi.fn();
      let mountedCb!: () => void;
      let unmountedCb!: () => void;
      const vp = useViewport({
        getElement: () => el,
        emit,
        onMounted: (cb) => { mountedCb = cb; },
        onUnmounted: (cb) => { unmountedCb = cb; },
      });
      expect(vp.size).toEqual({ width: 0, height: 0 });
      expect(vp.getViewElement()).toBe(el1);

      mountedCb(); // onMounted 注册的正是 startWatch
      expect(observed).toEqual([el1]);
      expect(disconnectSpy).not.toHaveBeenCalled(); // startWatch 不先 disconnect

      vp.updateViewPortSize(); // 立即执行不防抖：width 100>0 更新，height 0 跳过，但 emit 照发
      expect(vp.size).toEqual({ width: 100, height: 0 });
      expect(emit).toHaveBeenCalledTimes(1);
      expect(emit.mock.calls[0][0]).toBe('resize');
      expect((emit.mock.calls[0][1] as { height: number }).height).toBe(0);

      emit.mockClear();
      vp.updateViewPortSize(); // 宽高读数未变也重复 emit
      expect(emit).toHaveBeenCalledTimes(1);

      h = 50;
      el = el2; // startWatch 换目标只 observe 新元素，不摘除旧目标
      vp.startWatch();
      expect(observed).toEqual([el1, el2]);
      expect(disconnectSpy).not.toHaveBeenCalled();

      unmountedCb(); // onUnmounted 注册的 stopWatch 执行 disconnect
      expect(disconnectSpy).toHaveBeenCalledTimes(1);
    } finally {
      globalThis.ResizeObserver = OriginalRO;
    }
  });
});

describe('useLargeScrolling 行高回退与 marker 黏性', () => {
  it('lineHeights 只有 null/undefined 回退默认行高（0 保留零高），lineMarkers 只有 falsy 重算、旧 1 不撤销', () => {
    const lineMarkers: number[] = [1, 0]; // 第 0 行预置旧 1，第 1 行为 0
    const state = {
      viewport: { width: 200, height: 100 },
      lineHeights: [0, 50, undefined as unknown as number, 40],
      defaultLineHeight: 20,
      lineCount: 4,
      scrollTop: 0,
      cacheZoneHeight: 0,
      lineMarkers,
    };
    // 行 0：h=0 -> sumHeight=0，marker 预置 1（truthy）跳过重算保留 1
    // 行 1：h=50 -> sumHeight=50，marker 0（falsy）重算，50 在 [0,100] 内 -> 写 1
    // 行 2：h=20（undefined 回退）-> sumHeight=70，写 1
    // 行 3：h=40 -> sumHeight=110 > lrzEnd(100)，写 0
    const shouldRender = useLargeScrolling(state);
    expect(lineMarkers).toEqual([1, 1, 1, 0]);
    expect(shouldRender(0)).toBe(true);
    expect(shouldRender(3)).toBe(false);

    // 旧 1 在滚动后不自动撤销：新调用仍保留预置 1
    state.scrollTop = 10000;
    useLargeScrolling(state);
    expect(lineMarkers[0]).toBe(1);
    expect(lineMarkers[3]).toBe(0); // 原本就是 0 的会被重算，仍为 0

    // viewport.height 为 0 返回恒 false 且不触碰 lineMarkers
    const markers2: number[] = [];
    const s2 = useLargeScrolling({ ...state, viewport: { width: 200, height: 0 }, lineMarkers: markers2 });
    expect(s2(0)).toBe(false);
    expect(markers2).toEqual([]);
  });
});

describe('useGridLayout 家族与手写模板边界', () => {
  it('手写 layout.gridTemplateColumns 只跳过自动列宽生成，trackCount 仍计算，customizedGridTracks 不调用，mergetStyle 为浅合并', () => {
    const customized = vi.fn((_i: number, _n: number, dft: (_i: number, _n: number) => string) => dft(_i, _n));
    const props = {
      layout: { gridTemplateColumns: '100px 200px' },
      layoutHint: [[5, 1500], [4, 1200], 1] as GridLayoutHint,
      layoutGridTracks: '20%,1fr',
      customizedGridTracks: customized,
    };
    const l = useGridLayout(props, 1300);
    expect(l.trackCount).toBe(4); // trackCount 仍计算
    expect(l.layoutCss.gridTemplateColumns).toBe('100px 200px'); // 手写不被覆盖
    customized.mockClear();
    expect(() => l.mergetStyle({ gap: '4px' })).not.toThrow();
    expect(customized).not.toHaveBeenCalled();

    const auto = useGridLayoutTrack(props).getLayoutCss(4);
    expect(auto.gridTemplateColumns).toBe('100px 200px'); // getLayoutCss 同样跳过

    const autoTracks = useGridLayoutTrack({ layoutGridTracks: '20%,1fr' }).getLayoutCss(3);
    expect(autoTracks.gridTemplateColumns).toBe('20% 1fr 1fr'); // 越界 clamp 重复最后一档

    const numbered = useGridLayoutTrack({ layoutGridTracks: ['#3:100px,200px', '#2:1fr,30px'] }).getLayoutCss(3);
    expect(numbered.gridTemplateColumns).toBe('100px 200px 200px'); // 多条 #N 规则需用 string[] 分开；#3 命中后越界重复最后一档
    expect(useGridLayoutTrack({ layoutGridTracks: ['#3:100px,200px', '#2:1fr,30px'] }).getLayoutCss(2).gridTemplateColumns).toBe('1fr 30px');

    const merged = useGridLayout({ layoutGridTracks: '10px,20px' }, 500).mergetStyle({ gap: '8px' });
    expect(merged).toMatchObject({ gridTemplateColumns: '10px 20px', gap: '8px' });

    const st = useGridLayoutStyle(useGridLayoutTrack({ layoutHint: '<500>' }), 1200);
    expect(st.trackCount).toBe(2);
    expect(st.layoutCss.gridTemplateColumns).toBe('1fr 1fr');
  });

  it('layoutHint 各形态：默认分档、字符串 JSON、非法 JSON 抛字符串', () => {
    const track = useGridLayoutTrack({});
    expect([track.getTrackCount(1500), track.getTrackCount(499)]).toEqual([5, 1]);
    expect(useGridLayoutTrack({ layoutHint: 7 }).getTrackCount(10)).toBe(7);
    expect(useGridLayoutTrack({ layoutHint: '[[3,800],[2,400],1]' }).getTrackCount(900)).toBe(3);

    let caught: unknown;
    try {
      useGridLayoutTrack({ layoutHint: '{"bad":1}' });
    } catch (e) {
      caught = e;
    }
    expect(typeof caught).toBe('string');
    expect(caught).toBe(`Invalid layout: '${JSON.stringify('{"bad":1}')}'`);
  });
});

describe('useRowIndent 分支优先级与 rowStauts 门槛', () => {
  it('未声明 rowStauts 时返回 indent:0 与原样透传的第 3 参 rowIcon，忽略 rowIndents/getRowIcon/indicator', () => {
    const ri = useRowIndent({
      rowIndents: new Map([['r1', 5]]),
      rowIndicators: { open: '<o>', closed: '<c>' },
      getRowIcon: 'fas-fixed',
    });
    const re = ri.getRowIndentation('r1', { rowIcon: 'raw' }, 'arg-icon');
    expect(re).toEqual({ id: 'r1', indent: 0, rowIcon: 'arg-icon' });
    expect('indicator' in re).toBe(false);
  });

  it('声明 rowStauts 时：常量分支第 3 参优先于常量、arms 分支元组为 [icon, match]、函数分支无回退', () => {
    const st = new Map([['r1', 'open' as const]]);
    const base = { rowStauts: st, rowIndicators: { open: '<o>', closed: '<c>' } };

    const constBranch = useRowIndent({ ...base, getRowIcon: 'fas-default' });
    expect(constBranch.getRowIndentation('r1', {}, 'arg-icon').rowIcon).toBe('arg-icon'); // 行 icon 参数优先
    expect(constBranch.getRowIndentation('r1', {}).rowIcon).toBe('fas-default'); // 无第 3 参回退常量
    const ind = constBranch.getRowIndentation('r1', {}).indicator;
    expect(ind).toBe('<o>'); // rowIndicators 按状态查表

    const armsBranch = useRowIndent({
      ...base,
      getRowIcon: [['fas-open', { rowStatus: 'open' }], 'fas-bare'],
    });
    expect(armsBranch.getRowIndentation('r1', {}).rowIcon).toBe('fas-open'); // [value, match] 首元是图标值

    // isIconInput 对普通函数（_.isObject 为 true 且 _.keys 为空）返回 true，故普通函数进入常量分支而不被调用
    // （注：vi.fn() 因自带可枚举 mock 键不会走这里，故本测试用普通函数模拟真实用户 getter）
    let fnCalls = 0;
    const plainGetter = (_payload: { rowStatus?: string }) => {
      fnCalls++;
      return 'fn-open';
    };
    expect(Object.keys(plainGetter)).toEqual([]);
    const fnBranch = useRowIndent({ ...base, getRowIcon: plainGetter });
    expect(fnBranch.getRowIndentation('r1', {}, 'arg-icon').rowIcon).toBe('arg-icon');
    expect(fnBranch.getRowIndentation('r1', {}).rowIcon).toBe(plainGetter); // 未传第 3 参时把函数对象本身当 IconInput 返回
    expect(fnCalls).toBe(0); // 函数从未被调用

    // 仅当函数带非白名单自有可枚举属性时才绕过 isIconInput 进入 _.isFunction 分支，此时函数原样返回且无兜底
    const taggedFn = Object.assign(
      (payload: { rowStatus?: string }) => (payload.rowStatus === 'open' ? undefined : 'fallback'),
      { nonIconKey: true },
    );
    const fnBranchReal = useRowIndent({ ...base, getRowIcon: taggedFn });
    expect(fnBranchReal.getRowIndentation('r1', {}, 'arg-icon').rowIcon).toBeUndefined();

    // 空数组 [] 同样因 isIconInput([]) === true 落入常量分支：第 3 参优先，否则返回 []
    const emptyArms = useRowIndent({ ...base, getRowIcon: [] });
    expect(emptyArms.getRowIndentation('r1', {}, 'arg-icon').rowIcon).toBe('arg-icon');
    expect(emptyArms.getRowIndentation('r1', {}).rowIcon).toEqual([]);

    // rowStauts Map 中未命中该行 id 时 indicator 为 undefined、rowStatus 为 undefined、indent 取 rowIndents
    const st2 = new Map<string, 'open' | 'closed'>();
    const miss = useRowIndent({ rowStauts: st2, rowIndents: new Map([['r2', 3]]), rowIndicators: { open: '<o>', closed: '<c>' } });
    const r = miss.getRowIndentation('r2', {});
    expect(r).toMatchObject({ id: 'r2', indent: 3 });
    expect(r.rowStatus).toBeUndefined();
    expect(r.indicator).toBeUndefined();
  });
});

describe('useStdListItem 标准化判定与回退', () => {
  it('isStdOptionItem 严格白名单（键超 6 个即非标准项）；getValue 自定义函数返回空回退 index', () => {
    const std = useStdListItem({ getValue: () => undefined as unknown as string });
    const alreadyStd = { icon: 'a', text: 't', tip: 'p', value: 'v', style: { color: 'red' } };
    expect(std.toStdItem(alreadyStd, 0)).toBe(alreadyStd); // 原对象引用返回

    const extra = { text: '标题', value: 'v1', id: 'row-1' }; // 多了 id 键 -> 非标准项
    expect(std.toStdItem(extra, 4)).toEqual({
      icon: undefined,
      text: '标题',
      tip: undefined,
      value: 4, // getValue 函数返回 undefined 也回退 index
    });

    const dft = useStdListItem({ getText: 'name', getValue: 'code' });
    expect(dft.toStdItem({ name: '甲', code: 'C1', style: { margin: '1px' } }, 0)).toEqual({
      icon: undefined,
      text: '甲',
      tip: undefined,
      value: 'C1',
      style: { margin: '1px' },
    });
    expect(dft.toStdItem({}, 6)).toMatchObject({ value: 6 }); // getValue 路径缺失回退下标

    const defText = useStdListItem({});
    expect(defText.toStdItem({ title: 't1' }, 1).text).toBe('t1');
    expect(defText.toStdItem({ nickname: 'n1' }, 1).text).toBe('n1');
  });
});

describe('useTipable 注册/替换/注销与 TipDataConfig', () => {
  it('注册生成 ::id 标识、替换保持 id、空内容注销并清理全局注册表', () => {
    const tip = useTipable();
    const api = getAppTipsApi();
    expect(tip.TipDataConfig.value).toBeUndefined();

    tip.registerTip('第一段提示', { dockMode: 'V-bottom' });
    const cfg = tip.TipDataConfig.value as { 'data-tip': string };
    expect(cfg['data-tip']).toMatch(/^::\d+$/);
    const id = Number(cfg['data-tip'].slice(2));
    expect(api.getTip(id)?.content).toBe('第一段提示');
    expect(api.getTip(id)?.dockMode).toBe('V-bottom');

    tip.registerTip('替换后的提示', { delay: 120 });
    expect(tip.TipDataConfig.value).toEqual(cfg); // id 不变
    expect(api.getTip(id)?.content).toBe('替换后的提示');
    expect(api.getTip(id)?.delay).toBe(120); // 注册表内确实保留配置值

    tip.registerTip('');
    expect(tip.TipDataConfig.value).toBeUndefined();
    expect(api.getTip(id)).toBeUndefined();

    tip.registerTip('再注册一次');
    const id2 = Number((tip.TipDataConfig.value as { 'data-tip': string })['data-tip'].slice(2));
    expect(id2).not.toBe(id);
    tip.deposeTip();
    tip.deposeTip(); // 未注册重复调用安全
    expect(api.getTip(id2)).toBeUndefined();
  });
});

describe('useEmitAdaptor ignoreNativeEvents 与规则分支', () => {
  it('ignoreNativeEvents=true（默认）：原生 Event 被 stopPropagation 且不转发；false 时 boolean 规则完全不做事而 string 仍转发', () => {
    const events = {
      yesBool: true,
      noBool: false, // falsy 直接不生成监听
      renamed: 'happen',
      custom: (payload: { eventName: string; orginName: string; data: unknown }) => {
        receivedCustom.push(payload);
      },
    };
    const receivedCustom: { eventName: string; orginName: string; data: unknown }[] = [];
    const handler = vi.fn();
    const listens = useEmitAdaptor('Test', { events }, { handler });

    expect(Object.keys(listens).sort()).toEqual(['custom', 'renamed', 'yesBool']);

    const nativeEv = new Event('click');
    const stopSpy = vi.spyOn(nativeEv, 'stopPropagation');
    handler.mockClear();
    listens['yesBool']!(nativeEv);
    expect(stopSpy).toHaveBeenCalledTimes(1);
    expect(handler).not.toHaveBeenCalled();

    handler.mockClear();
    listens['yesBool']!({ k: 1 });
    expect(handler).toHaveBeenCalledWith({ eventName: 'yesBool', orginName: 'yesBool', data: { k: 1 } });

    handler.mockClear();
    listens['renamed']!('payload');
    expect(handler).toHaveBeenLastCalledWith({ eventName: 'happen', orginName: 'renamed', data: 'payload' });

    listens['custom']!('p2');
    expect(receivedCustom).toEqual([{ eventName: 'custom', orginName: 'custom', data: 'p2' }]);
    expect(handler).toHaveBeenCalledTimes(1); // 自定义函数不经过 options.handler

    // ignoreNativeEvents: false
    const handler2 = vi.fn();
    const listens2 = useEmitAdaptor('Test', { events: { b: true, s: 'newName' } }, { ignoreNativeEvents: false, handler: handler2 });
    handler2.mockClear();
    const nativeEv2 = new Event('mousedown');
    const stopSpy2 = vi.spyOn(nativeEv2, 'stopPropagation');
    listens2['b']!(nativeEv2);
    listens2['b']!('non-native');
    expect(stopSpy2).not.toHaveBeenCalled();
    expect(handler2).not.toHaveBeenCalled(); // boolean 分支整段包在 if(ignoreNativeEvents) 里

    listens2['s']!('x');
    expect(handler2).toHaveBeenCalledWith({ eventName: 'newName', orginName: 's', data: 'x' });

    // options 第三参可省略（默认 {}）：不抛错且 string 规则无 handler 时静默返回
    const listens3 = useEmitAdaptor('T', { events: { s: 'renamed' } });
    expect(() => listens3['s']!('abc')).not.toThrow();
  });
});

describe('useKeep 与 makeKeepProps 持久化契约', () => {
  it('正则简写解析、缺省模式差异、enabled 判定与 save/load 各形态', () => {
    const prefix = `tf_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    try {
      expect(makeKeepProps('plain')).toEqual({ keepAt: 'plain', keepMode: 'local' });
      expect(makeKeepProps('session:s1', 'local')).toEqual({ keepAt: 's1', keepMode: 'session' });
      expect(makeKeepProps(null)).toEqual({ keepMode: 'local' });

      const kLocal = useKeep(`local:${prefix}_l`);
      expect(kLocal.mode).toBe('local');
      expect(kLocal.storeKey).toBe(`${prefix}_l`);
      expect(kLocal.enabled).toBe(true);

      const kObj = useKeep({ keepAt: `${prefix}_obj` });
      expect(kObj.mode).toBe('session'); // useKeep 默认 session，makeKeepProps 默认 local
      kObj.save({ a: 1, b: [2, 3] });
      expect(kObj.loadObj()).toEqual({ a: 1, b: [2, 3] });

      kLocal.save(12.5);
      expect(kLocal.load()).toBe('12.5');
      expect(kLocal.loadNumber()).toBe(12.5);
      kLocal.remove();
      expect(kLocal.load('fallback')).toBe('fallback');
      expect(kLocal.loadNumber(9)).toBe(9);

      const empty = useKeep('');
      expect(empty.enabled).toBe(false);
      expect(empty.storeKey).toBeUndefined();
      empty.save('x'); // 空转不抛
      expect(empty.load('D')).toBe('D');
      expect(empty.loadObj({ d: 1 })).toEqual({ d: 1 });
      expect(empty.loadNumber()).toBe(0);
      empty.remove();
    } finally {
      sessionStorage.clear();
      localStorage.clear();
    }
  });
});

describe('useDocking / getDockingStyle 纯函数与象限', () => {
  it('必须同时提供 $el 与 box 否则返回 {}；space 参数不影响计算（硬编码 4px 边框）', () => {
    const box = Rects.createBy({ top: 50, left: 50, width: 100, height: 30 }); // win 1000x800 内左上象限
    const win = Rects.createBy({ top: 0, left: 0, width: 1000, height: 800 });
    const el = document.createElement('div');

    expect(getDockingStyle({}, undefined, box, win)).toEqual({}); // 缺 $el
    expect(getDockingStyle({}, el, undefined, win)).toEqual({}); // 缺 box

    const optA = { width: '320px', space: 1 };
    const optB = { width: '320px', space: 99 };
    const s1 = getDockingStyle(optA, el, box, win);
    const s2 = getDockingStyle(optB, el, box, win);
    expect(s1).toEqual(s2); // space 未被使用
    expect(s1.top).toBe('80px'); // top-left：box.bottom = 50+30
    expect(s1.left).toBe('50px');
    expect(s1.maxWidth).toBe('950px'); // win.width - box.left
    expect(s1.maxHeight).toBe('716px'); // 800 - 80 - 4

    const noElDock = useDocking({ getElement: () => null });
    expect(noElDock.genDockingStyle()).toEqual({});
  });
});

describe('usePrefixSuffix / useIconText / useClassStyle 快照与响应性', () => {
  it('getClass() 直接返回对象非嵌套函数；一次性对象不随 hover 变，computed 包裹后随 state 切换 hoverIcon', () => {
    const state = reactive({
      prefixIconHovered: false,
      prefixTextHovered: false,
      suffixIconHovered: false,
      suffixTextHovered: false,
    });
    const emit = vi.fn();
    const props = {
      prefixIcon: 'fas-a',
      prefixHoverIcon: 'fas-b',
      prefixIconClickable: true,
    };

    const direct = usePrefixSuffix(state, props, emit);
    expect(typeof direct.getClass).toBe('function');
    const cls = direct.getClass();
    expect(typeof cls).toBe('object'); // getClass() 返回对象，不是 () => Vars
    expect(cls['has-prefix']).toBe(true);
    expect(cls['has-prefix-icon']).toBe(true);

    direct.setPrefixIconHover(true); // 直接改外部 state，不改已生成的 Prefix 快照
    expect(state.prefixIconHovered).toBe(true);
    expect(direct.Prefix.icon).toBe('fas-a'); // 一次性快照不更新

    const reactiveBox = computed(() => usePrefixSuffix(state, props, emit));
    expect(reactiveBox.value.Prefix.icon).toBe('fas-b'); // computed 重新执行拿到 hoverIcon

    direct.Prefix.OnClickIcon(); // iconClickable=true 且 showIcon=true -> emit
    expect(emit).toHaveBeenCalledWith('click-prefix-icon');
  });

  it('useIconText 的 setIconHover 仅 canHoverIcon 时写 state（含 console.log 残留），useClassStyle 同步合并一次', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const state = { iconHovered: false };
    const unit = useIconText(state, { icon: 'fas-a', iconClickable: true, hoverIcon: 'fas-b' }, { emitIcon: 'click-icon' });
    logSpy.mockClear();
    unit.setIconHover(true);
    expect(state.iconHovered).toBe(true);
    expect(logSpy).toHaveBeenCalledTimes(1); // use-icon-text.ts:167 的 console.log 残留

    const emitFn = vi.fn();
    const noClick = useIconText({ iconHovered: false }, { icon: 'fas-a' }, { emit: emitFn, emitIcon: 'click-icon' });
    noClick.OnClickIcon(); // iconClickable 缺省 false -> 不 emit
    expect(emitFn).not.toHaveBeenCalled();

    const evalSpy = vi.fn(() => ({ 'has-focus': true }));
    const propsObj = { className: 'base' };
    const cs = useClassStyle(propsObj, evalSpy, 'payload');
    expect(evalSpy).toHaveBeenCalledTimes(1);
    expect(evalSpy).toHaveBeenCalledWith('payload');
    expect(cs.className).toEqual({ base: true, 'has-focus': true });
    propsObj.className = 'changed';
    expect(cs.className).toEqual({ base: true, 'has-focus': true }); // 一次性结果不自动更新
  });
});

describe('useVisibility / useReadonly / usePlaceholder 基础快照', () => {
  it('useVisibility 是/否配对与缺省 false；useReadonly Match 编译；usePlaceholder autoI18n 开关', () => {
    const vis = useVisibility({ visible: { show: true }, hidden: { hide: true } }, 't');
    expect(vis.isHidden({ hide: true })).toBe(true); // 「是」(hidden) 命中 -> true
    expect(vis.isHidden({ show: true })).toBe(false); // 「否」(visible) 命中 -> false
    expect(vis.isHidden({})).toBe(false); // 都不命中 -> dft false

    const vis2 = useVisibility({ enabled: { can: true } }, 't');
    expect(vis2.isDisabled({ can: true })).toBe(false); // only no(enabled): 命中返回 false
    expect(vis2.isDisabled({})).toBe(true); // 未命中返回 true

    expect(useReadonly({}).isReadonly({})).toBe(false);
    expect(useReadonly({ readonly: true }).isReadonly({})).toBe(true);
    expect(useReadonly({ readonly: { role: 'admin' } }).isReadonly({ role: 'admin' })).toBe(true);
    expect(useReadonly({ readonly: (ctx: { ro?: boolean }) => !!ctx.ro }).isReadonly({ ro: true })).toBe(true);

    expect(usePlaceholder({ placeholder: 'i18n:ok' })).toBe(I18n.text('i18n:ok'));
    expect(I18n.text('i18n:ok')).toBe('Ok'); // setup.ts 已 installTiCoreI18n('en-us')
    expect(usePlaceholder({ placeholder: 'i18n:ok', autoI18n: false })).toBe('i18n:ok'); // 关闭 autoI18n 原样返回
    expect(usePlaceholder({})).toBe('');
  });
});

describe('外部消费用法兼容 smoke（ti-walnut 真实调用形态）', () => {
  it('ti-walnut use-wn-slider-editor-api.ts:33-62 的 useSelectable<string> 与 useKeep 组合调用保持可用', () => {
    type Row = { oid: string; name: string };
    const mediaRows = ref<Row[]>([
      { oid: 'o1', name: '一' },
      { oid: 'o2', name: '二' },
    ]);
    const MediaListData = computed(() => mediaRows.value);
    const selection = reactive<SelectableState<string>>({
      currentId: null,
      checkedIds: new Map<string, boolean>(),
      ids: [],
      lastSelectId: undefined,
      lastSelectIndex: -1,
    });
    const _selectable = computed(() =>
      useSelectable<string>(
        { multi: true, getId: (item) => item.oid as string, canSelect: true, showChecker: true },
        {
          getItem: (id: string) => {
            for (let i = 0; i < MediaListData.value.length; i++) {
              let it = MediaListData.value[i];
              if (it.oid == id) return { rawData: it, id: it.oid, index: i };
            }
            return undefined;
          },
        },
      ),
    );
    _selectable.value.updateSelection(selection, MediaListData.value);
    _selectable.value.select(selection, 'o1', {});
    _selectable.value.toggleId(selection, 'o2');
    expect(utilCheckedKeys(selection.checkedIds)).toEqual(expect.arrayContaining(['o1', 'o2']));

    const keep = useKeep({ keepMode: 'local', keepAt: 'WnSliderEditor-test-Selection' });
    keep.save({ currentId: selection.currentId, checkedIds: ['o1', 'o2'] });
    expect(keep.loadObj()).toEqual({ currentId: selection.currentId, checkedIds: ['o1', 'o2'] });
    keep.remove();
  });

  it('ti-walnut use-obj-drop-to-upload.ts:165-209 的 useDropping 返回 register 作为 reset 再绑定可用', () => {
    const targetEl = document.createElement('div');
    document.body.appendChild(targetEl);
    const target = () => targetEl;
    const _drag_enter = ref(false);
    const uploaded: File[] = [];
    const dropping = useDropping({
      target,
      enter: () => { _drag_enter.value = true; },
      over: () => { _drag_enter.value = true; },
      leave: () => { _drag_enter.value = false; },
      drop: (files) => {
        if (!files) return;
        uploaded.push(...Array.from(files));
      },
    });
    const api = { reset: dropping };
    api.reset(); // 外部作为 reset() 调用

    targetEl.dispatchEvent(new Event('dragenter', { bubbles: true, cancelable: true }));
    expect(_drag_enter.value).toBe(true);

    const f = new File(['abc'], 'a.txt');
    const dropEv = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(dropEv, 'dataTransfer', { value: { files: [f] } });
    targetEl.dispatchEvent(dropEv);
    expect(uploaded).toEqual([f]);
    expect(_drag_enter.value).toBe(false);
  });
});

function utilCheckedKeys(m: Map<string, boolean>): string[] {
  return [...m.keys()].filter((k) => m.get(k));
}
