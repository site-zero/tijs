import { describe, expect, it, vi } from 'vitest';
import { Dicts, TiDict } from '../../core/';

async function withTimeout<T>(p: Promise<T>, ms = 2000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      p,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('dict test timeout')), ms);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

describe('DictImpl refactored loading and cache contracts', () => {
  it('concurrent getData shares one load and all reject when loader fails, then recovers', async () => {
    let failNext = true;
    const dataFn = vi.fn(async () => {
      if (failNext) {
        failNext = false;
        throw new Error('network-down');
      }
      return [{ value: 1, text: 'A' }];
    });
    const d = Dicts.createDict(Dicts.makeDictOptions({ data: dataFn }));

    const results = await withTimeout(
      Promise.allSettled([d.getData(), d.getData(), d.getData(true)]),
    );
    expect(results.every((r) => r.status === 'rejected')).toBe(true);
    for (const r of results) {
      if (r.status === 'rejected') {
        expect((r.reason as Error).message).toBe('network-down');
      }
    }
    expect(dataFn).toHaveBeenCalledTimes(1);

    // 失败后 _inflight 已复位，后续调用可以重新加载成功
    const list = await withTimeout(d.getData());
    expect(list).toEqual([{ value: 1, text: 'A' }]);
    expect(dataFn).toHaveBeenCalledTimes(2);
  });

  it('concurrent getData callers receive independent deep clones', async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const d = Dicts.createDict(
      Dicts.makeDictOptions({
        data: async () => {
          await gate;
          return [{ value: 1, text: 'A' }];
        },
      }),
    );

    const p1 = d.getData();
    const p2 = d.getData();
    release();
    const [l1, l2] = await withTimeout(Promise.all([p1, p2]));
    expect(l1).toEqual(l2);
    expect(l1).not.toBe(l2);
    l1[0].text = 'MUTATED';
    expect(l2[0].text).toBe('A');
  });

  it('rows with nil value do not overwrite each other under undefined cache key', async () => {
    const rows = [{ text: 'no-value-0' }, { text: 'no-value-1' }, { value: 'ok', text: 'v' }];
    const d = Dicts.createDict(Dicts.makeDictOptions({ data: rows })) as TiDict & {
      _cache_item: Map<any, any>;
    };
    await d.getData();
    expect(d._cache_item.has(undefined)).toBe(false);
    expect(d._cache_item.get('ok')).toEqual({ value: 'ok', text: 'v' });
    // getItemValue 历史契约保持 -1 下标 -> undefined
    expect(d.getItemValue(rows[0], 0)).toBeUndefined();
  });

  it('fixed Match item loader propagates getData failure instead of hanging', async () => {
    const d = Dicts.createDict(
      Dicts.makeDictOptions({
        data: async () => {
          throw new Error('data-boom');
        },
        item: { text: 'B' },
      }),
    );
    await expect(withTimeout(d.getItem('req-1'))).rejects.toThrow('data-boom');
  });

  it('wrapDict overrides getters without mutating source dict', async () => {
    const base = Dicts.createDict(
      Dicts.makeDictOptions({
        data: [{ code: 'a', label: 'Alpha' }],
        value: 'code',
        text: 'label',
      }),
    );
    const wrapped = Dicts.wrapDict(base, {
      data: async () => [],
      getText: (it: any) => it.code,
      getValue: (it: any) => it.code,
    });
    expect(await wrapped.getText('a')).toBe('a');
    expect(await base.getText('a')).toBe('Alpha');
    const std = await wrapped.getStdItem('a');
    expect(std?.text).toBe('a');
    expect(std?.value).toBe('a');
  });
});
