// @vitest-environment happy-dom
// 与 22 篇目标文档中的 23 个 ts 示例块（B01-B23）一一对应的运行时 smoke
import { afterEach, describe, expect, it, vi } from 'vitest';
import { computed, reactive, ref } from 'vue';
import {
  AppEvents,
  Rects,
  createAppBus,
  getAppTipsApi,
  getDockingStyle,
  getEnv,
  makeAppModelDataProps,
  makeAppModelEventListeners,
  getAppModelListenEvents,
  useClassStyle,
  useDeferList,
  useDocking,
  useDragging,
  useDropping,
  useEmitAdaptor,
  useGridLayout,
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
  useTreeData,
  useViewport,
  useVisibility,
  watchAppResize,
  type EmitAdaptorEvent,
  type PrefixSuffixEvents,
  type RowIndentProps,
  type AppModelApi,
} from '@site0/tijs';

afterEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
  document.body.innerHTML = '';
});

describe('T-FEATURE 文档示例逐块运行 smoke（对应 B01-B23）', () => {
  it('B01 demoClassStyle', () => {
    const props = { className: 'panel', style: { width: '120px' } };
    const feature = useClassStyle(props, (focused?: boolean) => ({ 'is-focus': !!focused }), true);
    expect(feature).toEqual({ className: { panel: true, 'is-focus': true }, style: { width: '120px' } });
  });

  it('B02 demoDocking', () => {
    const el = document.createElement('div');
    const box = Rects.createBy({ top: 50, left: 50, width: 100, height: 30 });
    const win = Rects.createBy({ top: 0, left: 0, width: 1000, height: 800 });
    const missingEl = getDockingStyle({ width: '320px' }, undefined, box, win);
    const style = getDockingStyle({ width: '320px' }, el, box, win);
    const emptyViaHook = useDocking({ getElement: () => null }).genDockingStyle();
    expect(missingEl).toEqual({});
    expect(emptyViaHook).toEqual({});
    expect([style.top, style.left, style.maxWidth, style.maxHeight, box.bottom]).toEqual([
      '80px', '50px', '950px', '716px', 80,
    ]);
  });

  it('B03 demoEmitAdaptor', () => {
    const forwarded: EmitAdaptorEvent[] = [];
    const listens = useEmitAdaptor(
      'DemoContainer',
      { events: { change: 'saved', click: true, disabledEvt: false } },
      { ignoreNativeEvents: true, handler: (ev) => forwarded.push(ev) },
    );
    listens['change']?.({ id: 7 });
    listens['click']?.(new Event('click'));
    expect({ keys: Object.keys(listens).sort(), forwarded }).toEqual({
      keys: ['change', 'click'],
      forwarded: [{ eventName: 'saved', orginName: 'change', data: { id: 7 } }],
    });
  });

  it('B04 demoIconText', () => {
    const state = reactive({ iconHovered: false, textHovered: false });
    const sent: string[] = [];
    const unit = computed(() =>
      useIconText<'click-icon', 'click-text'>(
        state,
        { icon: 'fas-search', text: '查找', iconClickable: true, hoverIcon: 'fas-times' },
        { emit: (e) => sent.push(e), emitIcon: 'click-icon', emitText: 'click-text' },
      ),
    );
    unit.value.OnClickIcon();
    state.iconHovered = true;
    expect({ clicked: sent, hoverIconAfter: unit.value.icon, canHoverIcon: unit.value.canHoverIcon }).toEqual({
      clicked: ['click-icon'], hoverIconAfter: 'fas-times', canHoverIcon: true,
    });
  });

  it('B05 demoKeep', () => {
    const keep = useKeep('session:demo-keep-tab');
    try {
      keep.save({ active: 'detail' });
      const obj = keep.loadObj();
      keep.save(3.5);
      const num = keep.loadNumber();
      keep.remove();
      const afterRemove = keep.load('none');
      expect({ mode: keep.mode, storeKey: keep.storeKey, enabled: keep.enabled, obj, num, afterRemove }).toEqual({
        mode: 'session', storeKey: 'demo-keep-tab', enabled: true, obj: { active: 'detail' }, num: 3.5, afterRemove: 'none',
      });
    } finally {
      keep.remove();
    }
  });

  it('B06 demoPlaceholder', () => {
    expect({
      plain: usePlaceholder({ placeholder: '请输入名称', autoI18n: false }),
      defaultAuto: usePlaceholder({ placeholder: 'i18n:ok' }),
      empty: usePlaceholder({}),
    }).toEqual({ plain: '请输入名称', defaultAuto: 'Ok', empty: '' });
  });

  it('B07 demoPrefixSuffix', () => {
    const state = reactive({
      prefixIconHovered: false, prefixTextHovered: false, suffixIconHovered: false, suffixTextHovered: false,
    });
    const clicked: PrefixSuffixEvents[] = [];
    const emit = (e: PrefixSuffixEvents) => clicked.push(e);
    const props = { prefixIcon: 'fas-search', prefixHoverIcon: 'fas-times', prefixIconClickable: true };
    const box = computed(() => usePrefixSuffix(state, props, emit));
    box.value.setPrefixIconHover(true);
    box.value.Prefix.OnClickIcon();
    expect({ prefixIconNow: box.value.Prefix.icon, hasPrefixClass: box.value.getClass()['has-prefix'], clicked }).toEqual({
      prefixIconNow: 'fas-times', hasPrefixClass: true, clicked: ['click-prefix-icon'],
    });
  });

  it('B08 demoReadonly', () => {
    const byMatch = useReadonly({ readonly: { locked: true } });
    const byFunc = useReadonly({ readonly: (ctx: { count?: number }) => (ctx.count ?? 0) > 5 });
    const dft = useReadonly({});
    expect({
      matchLocked: byMatch.isReadonly({ locked: true }),
      matchUnlocked: byMatch.isReadonly({ locked: false }),
      funcCount10: byFunc.isReadonly({ count: 10 }),
      defaultEditable: dft.isReadonly({ locked: true }) === false,
    }).toEqual({ matchLocked: true, matchUnlocked: false, funcCount10: true, defaultEditable: true });
  });

  it('B09 demoTipable', () => {
    const tip = useTipable();
    tip.registerTip('保存按钮说明', { dockMode: 'V-bottom' });
    const cfg = tip.TipDataConfig.value as { 'data-tip': string } | undefined;
    tip.registerTip('更新后的说明');
    const cfg2 = tip.TipDataConfig.value as { 'data-tip': string } | undefined;
    const api = getAppTipsApi();
    const id = Number(cfg!['data-tip'].slice(2));
    const contentBeforeDepose = api.getTip(id)?.content;
    tip.deposeTip();
    expect({
      contentBeforeDepose,
      dataTipFormatOk: !!cfg?.['data-tip'].startsWith('::'),
      sameIdAfterReplace: cfg?.['data-tip'] === cfg2?.['data-tip'],
      afterDepose: tip.TipDataConfig.value ?? null,
    }).toEqual({ contentBeforeDepose: '更新后的说明', dataTipFormatOk: true, sameIdAfterReplace: true, afterDepose: null });
  });

  it('B10 demoVisibility', () => {
    const vis = useVisibility({ hidden: { collapsed: true }, visible: { pinned: true } }, 'panel-1');
    const guestDisabled = useVisibility({ disabled: { role: 'guest' } }, 'btn-1');
    expect({
      hiddenWhenCollapsed: vis.isHidden({ collapsed: true }),
      hiddenWhenPinned: vis.isHidden({ pinned: true }),
      hiddenDefault: vis.isHidden({}),
      guestIsDisabled: guestDisabled.isDisabled({ role: 'guest' }),
    }).toEqual({ hiddenWhenCollapsed: true, hiddenWhenPinned: false, hiddenDefault: false, guestIsDisabled: true });
  });

  it('B11 demoAppBus', () => {
    const events: string[] = [];
    let disposeBus!: () => void;
    const bus = createAppBus((hook) => { disposeBus = hook; });
    watchAppResize(bus, window);
    bus.on(AppEvents.APP_RESIZE, (msg) => { events.push(msg.name); });
    const busInEnvBeforeDispose = getEnv('BUS') === bus;
    window.dispatchEvent(new Event('resize'));
    const snapshot = [...events];
    disposeBus();
    expect({
      busInEnvBeforeDispose, eventsBeforeDispose: snapshot, busInEnvAfterDispose: getEnv('BUS', 'cleared'),
    }).toEqual({ busInEnvBeforeDispose: true, eventsBeforeDispose: ['app-resize'], busInEnvAfterDispose: 'cleared' });
  });

  it('B12 demoAppModelBinding', async () => {
    const api = { result: ref(null) } as unknown as AppModelApi;
    const state = ref<{ checkedIds: string[]; label: string }>({ checkedIds: [], label: '初始' });
    const dataProps = makeAppModelDataProps(['label'], () => state.value);
    const listeners = makeAppModelEventListeners({
      COM_TYPE: 'DemoModal',
      bindingEvent: 'select.checkedIds',
      setResult: async (v) => { state.value.checkedIds = v as string[]; },
      assignResult: async (meta) => { Object.assign(state.value, meta); },
    });
    await listeners['select']?.(api, { checkedIds: ['x', 'y'] });
    expect({
      labelProp: dataProps['label'],
      checkedAfter: state.value.checkedIds,
      eventNames: getAppModelListenEvents('select.checkedIds'),
    }).toEqual({ labelProp: '初始', checkedAfter: ['x', 'y'], eventNames: ['select'] });
  });

  it('B13 demoDeferList', async () => {
    const defer = useDeferList();
    const log: string[] = [];
    const onBlur = () => {
      defer.addDefer(() => { log.push('closeOptions'); });
      defer.addDefer(async () => { log.push('syncValue'); });
    };
    const onPickOption = (id: string) => { defer.clearDefer(); log.push(`pick:${id}`); };
    const onEnter = async () => { await defer.tryDeferList(); };

    onBlur();
    onPickOption('opt-1');
    await onEnter();
    onBlur();
    await onEnter();
    expect(log).toEqual(['pick:opt-1', 'closeOptions', 'syncValue']);
  });

  it('B14 demoDragging 累计位移公式', async () => {
    const dragBar = document.createElement('div');
    document.body.appendChild(dragBar);
    vi.spyOn(dragBar, 'getBoundingClientRect').mockReturnValue({
      top: 0, left: 0, width: 200, height: 40, right: 200, bottom: 40, x: 0, y: 0, toJSON() { return {}; },
    } as DOMRect);

    const colWidth = ref(120);
    let startWidth = 120;
    const release = useDragging({
      getWatchTarget: () => dragBar,
      onStart: () => { startWidth = colWidth.value; },
      onMoving: (ing) => {
        colWidth.value = Math.max(40, startWidth + ing.offset.x);
      },
    });
    await new Promise((r) => setTimeout(r, 20));
    dragBar.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 10, clientY: 10 }));
    document.body.dispatchEvent(new MouseEvent('pointermove', { clientX: 35, clientY: 10 }));
    const w1 = colWidth.value;
    document.body.dispatchEvent(new MouseEvent('pointermove', { clientX: 50, clientY: 10 }));
    const w2 = colWidth.value;
    document.body.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, clientX: 50, clientY: 10 }));
    release();
    expect([w1, w2]).toEqual([145, 160]);
  });

  it('B15 demoDropping', () => {
    const dropZone = document.createElement('div');
    document.body.appendChild(dropZone);
    const seen: (number | string)[] = [];
    const dragOver = ref(false);
    const registerDrop = useDropping({
      target: () => dropZone,
      enter: () => { dragOver.value = true; },
      over: () => { dragOver.value = true; },
      leave: () => { dragOver.value = false; },
      drop: (files) => { seen.push(files ? files.length : 'none'); },
    });
    registerDrop();
    dropZone.dispatchEvent(new Event('dragenter', { bubbles: true, cancelable: true }));
    const overDuringEnter = dragOver.value;
    const dropEv = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(dropEv, 'dataTransfer', { value: { files: [{ name: 'a.txt' }] } });
    dropZone.dispatchEvent(dropEv);
    expect({ seen, overDuringEnter, dragOverAfterDrop: dragOver.value }).toEqual({
      seen: [1], overDuringEnter: true, dragOverAfterDrop: false,
    });
  });

  it('B16 demoGridLayout', () => {
    const viewportWidth = ref(1000);
    const layout = computed(() =>
      useGridLayout({ layoutHint: [[3, 900], [2, 600], 1], layoutGridTracks: '20%,1fr' }, viewportWidth.value),
    );
    const first = [layout.value.trackCount, layout.value.layoutCss.gridTemplateColumns];
    viewportWidth.value = 650;
    const second = [layout.value.trackCount, layout.value.layoutCss.gridTemplateColumns];
    expect([first, second]).toEqual([[3, '20% 1fr 1fr'], [2, '20% 1fr']]);
  });

  it('B17 demoLargeScrolling', () => {
    const lineMarkers: number[] = [];
    const lineHeights = new Array<number>(5);
    lineHeights[1] = 50;
    const shouldRender = useLargeScrolling({
      viewport: { width: 200, height: 100 },
      lineHeights,
      defaultLineHeight: 20,
      lineCount: 5,
      scrollTop: 0,
      cacheZoneHeight: 0,
      lineMarkers,
    });
    expect({ flags: [0, 1, 2, 3, 4].map((i) => shouldRender(i)), markers: [...lineMarkers] }).toEqual({
      flags: [true, true, true, false, false], markers: [1, 1, 1, 0, 0],
    });
  });

  it('B18 demoRowIndent', () => {
    const props: RowIndentProps = {
      rowIndents: new Map([['n1', 2]]),
      rowStauts: new Map([['n1', 'open']]),
      rowIndicators: { open: '▾', closed: '▸' },
      getRowIcon: 'fas-folder',
    };
    const indent = useRowIndent(props);
    const rawRow = { icon: 'fas-star', title: '节点' };
    expect(indent.getRowIndentation('n1', rawRow, rawRow.icon)).toEqual({
      id: 'n1', indent: 2, rowStatus: 'open', indicator: '▾', rowIcon: 'fas-star',
    });
  });

  it('B19 demoSelectable 真实数组下标与 rawData', () => {
    const list = [{ id: 'a', name: '甲' }, { id: 'b', name: '乙' }, { id: 'c', name: '丙' }];
    const selection = reactive({
      currentId: null as string | null,
      checkedIds: new Map<string, boolean>(),
      ids: [] as string[],
      lastSelectId: undefined as string | undefined,
      lastSelectIndex: -1,
    });
    const sel = useSelectable<string>(
      { multi: true, canSelect: true },
      {
        getItem: (id) => {
          const index = list.findIndex((row) => row.id === id);
          if (index < 0) return undefined;
          return { rawData: list[index], id: list[index].id, index };
        },
      },
    );
    const emitted: string[] = [];
    sel.updateSelection(selection, list);
    const clickRow = (rowId: string, se: { shiftKey?: boolean; ctrlKey?: boolean; metaKey?: boolean } = {}) => {
      sel.doAndEmit(
        selection,
        list,
        () => sel.select(selection, rowId, se),
        (event, info) => emitted.push(`${event}:${info.currentId}:${info.checkedIds.join(',')}`),
      );
    };
    clickRow('a');
    clickRow('c', { ctrlKey: true });
    expect({ checkedIds: sel.getCheckedData(list, selection).map((r) => r.id), emitLog: emitted }).toEqual({
      checkedIds: ['a', 'c'], emitLog: ['select:a:a', 'select:a:a,c'],
    });
  });

  it('B20 demoStdListItem', () => {
    const std = useStdListItem({
      getText: 'name',
      getValue: (item, i) => (item.code as string | undefined) ?? i,
    });
    const options = std.toStdItems([
      { code: 'A1', name: '苹果' },
      { name: '香蕉', title: '次标题' },
    ]);
    expect(options.map((o) => [o.text, o.value])).toEqual([['苹果', 'A1'], ['香蕉', 1]]);
  });

  it('B21 demoTreeFromRoot 嵌套根示例（修前红，修后绿）', () => {
    const nodeStatus = reactive(new Map<string | number, 'open' | 'closed'>());
    const tree = useTreeData({ childrenKey: 'children', isNodeOpen: 1 }, nodeStatus);
    tree.buildTree({
      id: 1,
      text: '根',
      children: [
        { id: 2, text: '子A', children: [{ id: 4, text: '孙A1' }] },
        { id: 3, text: '子B' },
      ],
    });
    tree.resetNodeStatus({ force: true });
    const topRows = tree.getFlattenData().map((d) => d.id);
    tree.toggleNodeStatus(2);
    expect({ topRows, allVisibleAfterToggle: tree.getFlattenData().map((d) => d.id) }).toEqual({
      topRows: [1, 2, 3], allVisibleAfterToggle: [1, 2, 4, 3],
    });
  });

  it('B22 demoTreeFromList 扁平列表示例', () => {
    const nodeStatus = reactive(new Map<string | number, 'open' | 'closed'>());
    const tree = useTreeData({ getParntNodeId: 'pid', isNodeOpen: 2 }, nodeStatus);
    tree.buildTree([
      { id: 1, text: '根' },
      { id: 2, text: '子', pid: 1 },
      { id: 3, text: '孙', pid: 2 },
    ]);
    tree.resetNodeStatus({ force: true });
    expect({
      visibleIds: tree.getFlattenData().map((d) => d.id),
      indents: [tree.getTreeIndents().get(1), tree.getTreeIndents().get(2), tree.getTreeIndents().get(3)],
    }).toEqual({ visibleIds: [1, 2, 3], indents: [0, 1, 2] });
  });

  it('B23 demoViewport', () => {
    const OriginalRO = globalThis.ResizeObserver;
    class FakeRO { observe() {} disconnect() {} unobserve() {} }
    globalThis.ResizeObserver = FakeRO as unknown as typeof ResizeObserver;
    try {
      const el = document.createElement('div');
      let h = 0;
      vi.spyOn(el, 'getBoundingClientRect').mockImplementation(() => ({
        top: 0, left: 0, width: 120, height: h, right: 120, bottom: h, x: 0, y: 0, toJSON() { return {}; },
      }) as DOMRect);
      const resizeRectW: number[] = [];
      const vp = useViewport({
        getElement: () => el,
        emit: (_event, rect) => { resizeRectW.push(rect.width); },
      });
      vp.updateViewPortSize();
      const s1 = { ...vp.size };
      vp.updateViewPortSize();
      h = 60;
      vp.updateViewPortSize();
      expect({ s1, afterH: { ...vp.size }, resizeRectW }).toEqual({
        s1: { width: 120, height: 0 }, afterH: { width: 120, height: 60 }, resizeRectW: [120, 120, 120],
      });
      vp.stopWatch();
    } finally {
      globalThis.ResizeObserver = OriginalRO;
    }
  });
});
