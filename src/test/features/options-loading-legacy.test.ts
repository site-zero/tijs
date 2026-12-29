import { describe, expect, it, vi } from 'vitest';
import {
  Dicts,
  useBoxOptionsData,
  useDict,
  useLastHint,
  useOptionItem,
  useOptions,
  useOptionsReloading,
  useValuePipe,
} from '@site0/tijs';
import type {
  BoxOptionsDataProps,
  BoxOptionsStatus,
  DictProps,
  OptionsReloadingSetup,
  TiDict,
  Vars,
} from '@site0/tijs';
function deferred<T>() {
  let resolve!: (v: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function baseReloadSetup(
  overrides: Partial<OptionsReloadingSetup> = {},
): OptionsReloadingSetup {
  return {
    _last_hint: useLastHint(),
    _pipe_value: (h: any) => h,
    isReadonly: () => false,
    hasOptionsData: () => true,
    isOptionsDataShow: () => true,
    setOptionsStatus: vi.fn(),
    getOptionsData: () => [],
    setOptionsData: vi.fn(),
    needReloadWhenHintChange: () => true,
    ...overrides,
  };
}

describe('options loading & dict hooks legacy snapshots', () => {
  it('reloadOptionsData: readonly hides and clears; not-readonly with !hasOptionsData or missing load is a no-op', async () => {
    const loadRo = vi.fn(async () => []);
    const ro = useOptionsReloading(
      baseReloadSetup({ isReadonly: () => true, load: loadRo }),
    );
    await ro.reloadOptionsData('x');
    expect(ro).toBeDefined();
    // 只读：hide + 清空数据，不调用 load

    const noDataStatus = vi.fn();
    const noDataSet = vi.fn();
    const loadNd = vi.fn(async () => []);
    const nd = useOptionsReloading(
      baseReloadSetup({
        hasOptionsData: () => false,
        setOptionsStatus: noDataStatus,
        setOptionsData: noDataSet,
        load: loadNd,
      }),
    );
    await nd.reloadOptionsData('x');
    expect(noDataStatus).not.toHaveBeenCalled();
    expect(noDataSet).not.toHaveBeenCalled();
    expect(loadNd).not.toHaveBeenCalled();

    const noLoadStatus = vi.fn();
    const noLoadSet = vi.fn();
    const nl = useOptionsReloading(
      baseReloadSetup({
        setOptionsStatus: noLoadStatus,
        setOptionsData: noLoadSet,
        load: undefined,
      }),
    );
    expect(await nl.reloadOptionsData('x')).toBeUndefined();
    expect(noLoadStatus).not.toHaveBeenCalled();
    expect(noLoadSet).not.toHaveBeenCalled();
    expect(loadRo).not.toHaveBeenCalled();
  });

  it('reloadOptionsData: readonly branch clears and hides, and pipes hint before load', async () => {
    const setStatusRo = vi.fn();
    const setDataRo = vi.fn();
    const loadRo = vi.fn(async () => [{ value: 1 }]);
    const ro = useOptionsReloading(
      baseReloadSetup({
        isReadonly: () => true,
        setOptionsStatus: setStatusRo,
        setOptionsData: setDataRo,
        load: loadRo,
      }),
    );
    await ro.reloadOptionsData('x');
    expect(setStatusRo).toHaveBeenCalledWith('hide');
    expect(setDataRo).toHaveBeenCalledWith([]);
    expect(loadRo).not.toHaveBeenCalled();

    // 管道加工 hint + 状态序 loading -> ready
    const def = deferred<Vars[]>();
    const statuses: BoxOptionsStatus[] = [];
    const loadedArgs: any[] = [];
    const setData = vi.fn();
    const r1 = useOptionsReloading(
      baseReloadSetup({
        _pipe_value: (h) => (typeof h === 'string' ? h.trim() : h),
        setOptionsStatus: (s) => {
          statuses.push(s);
        },
        setOptionsData: setData,
        load: async (h) => {
          loadedArgs.push(h);
          return def.promise;
        },
      }),
    );
    const p1 = r1.reloadOptionsData('  a  ');
    expect(statuses).toEqual(['loading']);
    def.resolve([{ value: 'a', text: 'A' }]);
    await p1;
    expect(loadedArgs).toEqual(['a']);
    expect(statuses).toEqual(['loading', 'ready']);
    expect(setData).toHaveBeenCalledWith([{ value: 'a', text: 'A' }]);

    // 加载期间变只读：仍先写数据再置 hide
    let readonlyNow = false;
    const def2 = deferred<Vars[]>();
    const statuses2: BoxOptionsStatus[] = [];
    const setData2 = vi.fn();
    const r2 = useOptionsReloading(
      baseReloadSetup({
        isReadonly: () => readonlyNow,
        setOptionsStatus: (s) => {
          statuses2.push(s);
        },
        setOptionsData: setData2,
        load: async () => def2.promise,
      }),
    );
    const p2 = r2.reloadOptionsData('b');
    readonlyNow = true;
    def2.resolve([{ value: 'b', text: 'B' }]);
    await p2;
    expect(setData2).toHaveBeenCalledWith([{ value: 'b', text: 'B' }]);
    expect(statuses2).toEqual(['loading', 'hide']);
  });

  it('reloadOptionsData: load rejection rejects caller and bypasses LastHint queue', async () => {
    const err = new Error('boom-load');
    const lastHint = useLastHint();
    lastHint.setLastHint('keep');
    const r = useOptionsReloading(
      baseReloadSetup({
        _last_hint: lastHint,
        load: async () => {
          throw err;
        },
      }),
    );
    await expect(r.reloadOptionsData('x')).rejects.toBe(err);
    expect(lastHint.LastHint.value).toBe('keep');
  });

  it('tryReloadOptionsData: dedupes same raw hint, first caller resolves undefined while waiter gets list', async () => {
    const def = deferred<Vars[]>();
    const list = [{ value: 'a', text: 'A' }];
    let current: Vars[] = [];
    const load = vi.fn(async () => def.promise);
    const lastHint = useLastHint();
    const r = useOptionsReloading(
      baseReloadSetup({
        _last_hint: lastHint,
        getOptionsData: () => current,
        setOptionsData: (d) => {
          current = d;
        },
        load,
      }),
    );
    const p1 = r.tryReloadOptionsData('a');
    const p2 = r.tryReloadOptionsData('a');
    expect(load).toHaveBeenCalledTimes(1);
    def.resolve(list);
    expect(await p1).toBeUndefined();
    expect(await p2).toEqual(list);
  });

  it('tryReloadOptionsData: load error rejects queued waiters but first caller resolves undefined and key is cleared', async () => {
    const err = new Error('load-failed');
    const firstDef = deferred<Vars[]>();
    const okList = [{ value: 'ok' }];
    const load = vi
      .fn<(hint?: string) => Promise<Vars[]>>()
      .mockImplementationOnce(async () => firstDef.promise)
      .mockImplementationOnce(async () => okList);

    let current: Vars[] = [];
    const r = useOptionsReloading(
      baseReloadSetup({
        getOptionsData: () => current,
        setOptionsData: (d) => {
          current = d;
        },
        load,
      }),
    );
    const p1 = r.tryReloadOptionsData('x');
    const p2 = r.tryReloadOptionsData('x');
    const p2Check = expect(p2).rejects.toBe(err);
    firstDef.reject(err);
    await expect(p1).resolves.toBeUndefined();
    await p2Check;

    // pending 键已被 rejectPending 删除：同键第 3 次能重新触发 load
    const p3 = r.tryReloadOptionsData('x');
    await expect(p3).resolves.toBeUndefined();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('tryReloadOptionsData: different hints run concurrently and slower old response overwrites newer list', async () => {
    const slowDef = deferred<Vars[]>();
    const fastDef = deferred<Vars[]>();
    let current: Vars[] = [];
    const r = useOptionsReloading(
      baseReloadSetup({
        getOptionsData: () => current,
        setOptionsData: (d) => {
          current = d;
        },
        load: async (hint) =>
          hint === 'slow' ? slowDef.promise : fastDef.promise,
      }),
    );
    const pSlow = r.tryReloadOptionsData('slow');
    const pFast = r.tryReloadOptionsData('fast');

    fastDef.resolve([{ value: 'FAST' }]);
    await pFast;
    expect(current).toEqual([{ value: 'FAST' }]);

    slowDef.resolve([{ value: 'SLOW' }]);
    await pSlow;
    expect(current).toEqual([{ value: 'SLOW' }]);
  });

  it('tryReloadOptionsData: needReloadWhenHintChange=false and isOptionsDataShow=true skips load; undefined and "" share pending key', async () => {
    const loadSkip = vi.fn(async () => [{ value: 1 }]);
    const rSkip = useOptionsReloading(
      baseReloadSetup({
        needReloadWhenHintChange: () => false,
        isOptionsDataShow: () => true,
        load: loadSkip,
      }),
    );
    await rSkip.tryReloadOptionsData('k');
    await rSkip.tryReloadOptionsData('k'); // 未残留 pending 键
    expect(loadSkip).not.toHaveBeenCalled();

    const def = deferred<Vars[]>();
    const loadU = vi.fn(async () => def.promise);
    const rEmpty = useOptionsReloading(
      baseReloadSetup({
        isOptionsDataShow: () => false,
        load: loadU,
      }),
    );
    const p1 = rEmpty.tryReloadOptionsData(undefined);
    const p2 = rEmpty.tryReloadOptionsData('');
    expect(loadU).toHaveBeenCalledTimes(1); // undefined 与 '' 共用 pending 键
    def.resolve([]);
    await Promise.all([p1, p2]);
  });

  it('useBoxOptionsData: lastAbort stays null so signal passed to dict is always undefined', async () => {
    const d: TiDict = Dicts.createDict(
      Dicts.makeDictOptions({ data: [{ value: 'k1', text: 'K1' }] }),
    );
    const qSpy = vi.spyOn(d, 'queryData');
    const gSpy = vi.spyOn(d, 'getData');

    const props: BoxOptionsDataProps = { tipUseHint: true };
    const b = useBoxOptionsData(props, { dict: d });
    await b.reloadOptioinsData('k1');
    b.abortOptonsLoading();
    await b.reloadOptioinsData('k2');

    props.tipUseHint = false;
    await b.reloadOptioinsData('k3');

    expect(qSpy).toHaveBeenCalledTimes(2);
    // queryData 内部默认 dft_query 也会调用 getData；这里只核对次数 >=1 且所有 signal 参数均为 undefined
    expect(gSpy.mock.calls.length).toBeGreaterThanOrEqual(1);
    for (const c of qSpy.mock.calls) expect(c[1]).toBeUndefined();
    for (const c of gSpy.mock.calls) expect(c[1]).toBeUndefined();
  });

  it('useBoxOptionsData: tipUseHint/forceCookHint/cookHint/optionKeepRaw and self-shaped abort error branch', async () => {
    const raw = { value: 'a', text: 'A', extra: 'KEEP' };
    const d = Dicts.createDict(
      Dicts.makeDictOptions({ data: [raw] }),
    );
    const qSpy = vi.spyOn(d, 'queryData');
    const gSpy = vi.spyOn(d, 'getData');

    // (a) 默认 tipUseHint 缺省：传 hint 仍走全量 getData
    const b1 = useBoxOptionsData({}, { dict: d });
    const r1 = await b1.reloadOptioinsData('a');
    expect(gSpy).toHaveBeenCalledTimes(1);
    expect(qSpy).not.toHaveBeenCalled();
    expect(r1[0]).toEqual({ value: 'a', text: 'A', icon: undefined, tip: undefined });
    expect('extra' in r1[0]).toBe(false); // 默认转 toOptionItem 丢自定义字段

    // (b) tipUseHint: true + cookHint：走 queryData 且参数为 cooked_hint
    const b2 = useBoxOptionsData(
      { tipUseHint: true },
      { dict: d, cookHint: (h) => 'C:' + h },
    );
    await b2.reloadOptioinsData('k');
    expect(qSpy.mock.calls.at(-1)?.[0]).toBe('C:k');

    // (c) forceCookHint: true 且 hint 为空串：仍走 queryData
    qSpy.mockClear();
    const b3 = useBoxOptionsData(
      { tipUseHint: true, forceCookHint: true },
      { dict: d, cookHint: (h) => 'C:' + h },
    );
    await b3.reloadOptioinsData('');
    expect(qSpy).toHaveBeenCalledTimes(1);
    expect(qSpy.mock.calls[0][0]).toBe('C:');

    // (d) optionKeepRaw: true 保留原始行字段
    const b4 = useBoxOptionsData(
      { optionKeepRaw: true },
      { dict: d },
    );
    const r4 = await b4.reloadOptioinsData();
    expect(r4[0].extra).toBe('KEEP');

    // (e) 底层自行抛出同构 abort 错误对象时：调 whenAbort 并返回 []
    const whenAbort = vi.fn();
    gSpy.mockRejectedValueOnce({ abort: true, reason: 'abort-value-options-reload' });
    const r5 = await b1.reloadOptioinsData('x', whenAbort);
    expect(r5).toEqual([]);
    expect(whenAbort).toHaveBeenCalledTimes(1);
  });

  it('useOptions / useDict: getOption* (or getIcon*) apply only to array branch, ignored on DictSetup branch', async () => {
    const { dict: dArr } = useOptions({
      options: [{ id: 'x', label: 'X' }],
      getOptionValue: 'id',
      getOptionText: 'label',
    });
    const std1 = (await dArr!.getStdItem('x'))!;
    expect(std1.value).toBe('x');
    expect(std1.text).toBe('X');

    const { dict: dSetup } = useOptions({
      options: { data: [{ id: 'row-id', label: 'RowLabel' }], value: 'label', text: 'id' },
      getOptionValue: 'id',
      getOptionText: 'label',
    });
    const std2 = (await dSetup!.getStdItem('RowLabel'))!;
    expect(std2.value).toBe('RowLabel'); // DictSetup 的 value='label' 生效（取 label 列值）
    expect(std2.text).toBe('row-id'); // DictSetup 的 text='id' 生效（取 id 列值），getOption* 被忽略

    const dU1 = useDict({
      options: [{ id: 'x', label: 'X' }],
      getValue: 'id',
      getText: 'label',
    });
    expect(await dU1!.getText('x')).toBe('X');

    const dU2 = useDict({
      options: {
        data: [{ id: 'row-id', label: 'RowLabel' }],
        value: 'label',
        text: 'id',
      } as unknown as DictProps['options'],
      getValue: 'id',
      getText: 'label',
    });
    expect(await dU2!.getText('RowLabel')).toBe('row-id');
  });

  it('useOptions / useDict: static array returns unregistered fresh dict; dynamic missing key returns undefined; args/vkey not consumed', async () => {
    const a = useOptions({ options: [{ value: 1, text: 'A' }] }).dict!;
    const b = useOptions({ options: [{ value: 1, text: 'A' }] }).dict!;
    expect(a).not.toBe(b);
    expect((a as any).__create_name).toBeUndefined();

    Dicts.createDynamicDict(
      (_vars) =>
        Dicts.createDict(
          Dicts.makeDictOptions({ data: [{ value: 'c', text: 'Cat' }] }),
        ),
      't-dict-pet',
    );

    expect(
      useOptions({ options: 't-dict-pet(=kind)', dictVars: { kind: '' } }).dict,
    ).toBeUndefined();
    expect(
      useOptions({ options: 't-dict-pet(=kind)', dictVars: { kind: 0 } }).dict,
    ).toBeUndefined();
    const dyn = useOptions({
      options: 't-dict-pet(=kind)',
      dictVars: { kind: 'cat' },
    }).dict;
    expect(dyn).toBeDefined();

    const st = Dicts.createDict(
      Dicts.makeDictOptions({ data: [{ value: 'dog', text: 'Dog', icon: 'ic-dog' }] }),
      't-dict-pet-static',
    );
    const viaOpt = useOptions({ options: 't-dict-pet-static(dog):.icon' }).dict;
    expect(viaOpt).toBe(st);
    expect(await viaOpt!.getText('dog')).toBe('Dog'); // vkey 不改展示字段，args 不过滤
    const viaDict = useDict({ options: 't-dict-pet-static(dog)' });
    expect(viaDict).toBe(st);
  });

  it('useOptionItem: getRawItemAt wrap-around formula and basic lookup smoke', () => {
    const item = useOptionItem<any>({});
    const list = [{ value: 'a', text: 'A' }, { value: 'b', text: 'B' }, { value: 'c', text: 'C' }];
    expect(item.getRawItemAt(list, -1, -1)?.value).toBe('c'); // 越界且 offset<0 用 Num.scrollIndex(offset, N)
    expect(item.getRawItemAt(list, 5, 1)?.value).toBe('a'); // 越界且 offset>=0 回 0
    expect(item.getRawItemAt(list, 2, 1)?.value).toBe('a'); // 界内偏移循环
    expect(item.getRawItemAt([], 0)).toBeUndefined();
  });
});
