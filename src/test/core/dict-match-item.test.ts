import { describe, expect, it, vi } from 'vitest';
import { DictItem, Dicts } from '@site0/tijs';
import type { DictOptions, TiDict } from '@site0/tijs';

async function withTimeout<T>(p: Promise<T>, ms = 500): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      p,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`T-DICT sentinel timeout after ${ms}ms`)),
          ms,
        );
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

describe('match item loader and dict legacy contracts', () => {
  it('resolves first matching raw row on cache miss without hanging', async () => {
    const d = Dicts.createDict(
      Dicts.makeDictOptions({
        data: [
          { value: 1, text: 'A' },
          { value: 2, text: 'B' },
          { value: 22, text: 'B2' },
        ],
        item: { text: 'B' },
      }),
    );
    const it1 = await withTimeout(d.getItem('cache-miss-key'));
    expect(it1).toEqual({ value: 2, text: 'B' });
  });

  it('getItem again for same requested val hits _cache_item without calling loader again', async () => {
    const opt = Dicts.makeDictOptions({
      data: [
        { value: 1, text: 'A' },
        { value: 2, text: 'B' },
      ],
      item: { text: 'B' },
    });
    const baseItem = opt.item!;
    const itemSpy = vi.fn((dict: TiDict, val: any, signal?: AbortSignal) =>
      baseItem(dict, val, signal),
    );
    opt.item = itemSpy;
    const d = Dicts.createDict(opt);

    const first = await withTimeout(d.getItem('k-req'));
    const second = await withTimeout(d.getItem('k-req'));
    expect(first).toEqual({ value: 2, text: 'B' });
    expect(second).toBe(first);
    expect(itemSpy).toHaveBeenCalledTimes(1);
  });

  it('resolves undefined when fixed Match matches no row', async () => {
    const d = Dicts.createDict(
      Dicts.makeDictOptions({
        data: [
          { value: 1, text: 'A' },
          { value: 2, text: 'B' },
        ],
        item: { value: 999 },
      }),
    );
    expect(await withTimeout(d.getItem('anything'))).toBeUndefined();
    expect(await withTimeout(d.getStdItem('anything'))).toBeUndefined();
  });

  it('getStdItem and checkItem and getText settle for Match item', async () => {
    const d = Dicts.createDict(
      Dicts.makeDictOptions({
        data: [
          { value: 1, text: 'A' },
          { value: 2, text: 'B' },
        ],
        item: { value: 2 },
      }),
    );
    const std = await withTimeout(d.getStdItem('fresh-k'));
    expect(std).toBeInstanceOf(DictItem);
    expect(std?.value).toBe(2);
    expect(std?.text).toBe('B');

    const checked = await withTimeout(d.checkItem('fresh-k2'));
    expect(checked).toEqual({ value: 2, text: 'B' });

    const text = await withTimeout(d.getText('fresh-k3'));
    expect(text).toBe('B');
  });

  it('after getData populates _cache_item, cached value key bypasses Match loader', async () => {
    const opt = Dicts.makeDictOptions({
      data: [
        { value: 1, text: 'A' },
        { value: 2, text: 'B' },
      ],
      item: { value: 2 },
    });
    const baseItem = opt.item!;
    const itemSpy = vi.fn((dict: TiDict, val: any, signal?: AbortSignal) =>
      baseItem(dict, val, signal),
    );
    opt.item = itemSpy;
    const d = Dicts.createDict(opt);

    await d.getData();
    const it2 = await withTimeout(d.getItem(2));
    expect(it2).toEqual({ value: 2, text: 'B' });
    expect(itemSpy).not.toHaveBeenCalled();
  });

  it('after getData, non-cached request val still runs fixed Match loader and caches under request key', async () => {
    const d = Dicts.createDict(
      Dicts.makeDictOptions({
        data: [
          { value: 1, text: 'A' },
          { value: 2, text: 'B' },
        ],
        item: { value: 2 },
      }),
    );
    await d.getData();
    const hit = await withTimeout(d.getItem(999));
    expect(hit).toEqual({ value: 2, text: 'B' });
    // 命中结果按请求键 val=999 写入 _cache_item
    expect(await withTimeout(d.getItem(999))).toEqual({ value: 2, text: 'B' });
  });

  it('function item is passed through by identity and receives val and signal', async () => {
    const fn = vi.fn(async (_d: TiDict, val: any, _signal?: AbortSignal) => ({
      value: val,
      text: 'custom-' + val,
    }));
    const opt = Dicts.makeDictOptions({ item: fn, data: [{ value: 1, text: 'A' }] });
    expect(opt.item).toBe(fn);

    const d = Dicts.createDict(opt);
    const controller = new AbortController();
    const got = await withTimeout(d.getItem(77, controller.signal));
    expect(got).toEqual({ value: 77, text: 'custom-77' });
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn.mock.calls[0][1]).toBe(77);
    expect(fn.mock.calls[0][2]).toBe(controller.signal);
  });

  it('default dft_get_item uses loose equality or isEqual and resolves undefined on miss', async () => {
    const d = Dicts.createDict(
      Dicts.makeDictOptions({
        data: [
          { value: 2, text: 'Two' },
          { value: { id: 1 }, text: 'Obj' },
        ],
      }),
    );
    expect(await withTimeout(d.getItem('2'))).toEqual({ value: 2, text: 'Two' });
    expect(await withTimeout(d.getItem({ id: 1 }))).toEqual({
      value: { id: 1 },
      text: 'Obj',
    });
    expect(await withTimeout(d.getItem(99))).toBeUndefined();
  });

  it('getItemValue / toStdItem / getStdData never produce row-<index> for missing value', async () => {
    const rows = [{ text: 'x' }, { text: 'y' }];
    const opt = Dicts.makeDictOptions({ data: rows });
    expect(opt.getValue!(rows[0], 0)).toBe('row-0');

    const d = Dicts.createDict(opt);
    expect(d.getItemValue(rows[0], 5)).toBeUndefined();
    expect(d.toStdItem(rows[0]).value).toBeUndefined();
    const stdList = await d.getStdData();
    expect(stdList.map((i) => i.value)).toEqual([undefined, undefined]);
  });

  it('getData reloads on empty-array cache but reuses non-empty cache and returns deep clones', async () => {
    let current: any[] = [];
    const dataFn = vi.fn(async () => current);
    const d = Dicts.createDict(Dicts.makeDictOptions({ data: dataFn }));

    await d.getData();
    await d.getData();
    expect(dataFn).toHaveBeenCalledTimes(2); // 空数组不满足非空缓存，会重载

    await d.getData(true);
    expect(dataFn).toHaveBeenCalledTimes(3); // force=true 强制刷新

    current = [{ value: 1, text: 'A' }];
    d.clearCache();
    const l1 = await d.getData();
    expect(dataFn).toHaveBeenCalledTimes(4);
    l1[0].text = 'MUTATED';
    const l2 = await d.getData();
    expect(dataFn).toHaveBeenCalledTimes(4); // 非空缓存复用
    expect(l2[0].text).toBe('A'); // cloneDeep 隔离
  });

  it('queryData empty args delegates to getData and string query uses dft_query', async () => {
    const d = Dicts.createDict(
      Dicts.makeDictOptions({
        data: [
          { value: 'a', text: 'Alpha' },
          { value: 'b', text: 'Beta' },
        ],
      }),
    );
    expect(await d.queryData('')).toHaveLength(2);
    expect(await d.queryData([])).toHaveLength(2);
    const hit = await d.queryData('^(Alpha|Beta)');
    expect(hit.map((r) => r.value)).toEqual(['a', 'b']);
  });

  it('ti-demo style empty-array data + custom function query + getOrCreate works', async () => {
    const dataFn = vi.fn(async () => [] as any[]);
    const queryFn = vi.fn(async (_d: TiDict, input: any) => [
      { value: 'a', text: 'found:' + String(input) },
    ]);
    const name = 't-dict-ext-demo-style';
    const opts: DictOptions<any, any> = Dicts.makeDictOptions({
      data: dataFn,
      query: queryFn,
    });
    const d1 = Dicts.getOrCreate(opts, name);
    const d2 = Dicts.getOrCreate(opts, name);
    expect(d1).toBe(d2);

    await d1.getData();
    await d1.getData();
    expect(dataFn).toHaveBeenCalledTimes(2); // 空数组缓存每次重载

    const q = await d1.queryData('a');
    expect(q).toEqual([{ value: 'a', text: 'found:a' }]);
    expect(queryFn).toHaveBeenCalledTimes(1);
    expect(queryFn.mock.calls[0][1]).toBe('a');
  });
});
