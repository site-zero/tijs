import { describe, expect, it, vi } from 'vitest';
import { reactive } from 'vue';
import {
  DictItem,
  Dicts,
  I18n,
  useBooleanInput,
  useDataLogicType,
  useDisplayText,
  useFormatValue,
  useValueBox,
  useValueInput,
  useValuePipe,
  useValueTranslator,
} from '@site0/tijs';
import type {
  LogicType,
  ValueBoxEmits,
  ValueBoxProps,
  ValueBoxState,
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

function makeBoxState(
  init: Partial<ValueBoxState<string>> = {},
): ValueBoxState<string> {
  return reactive({
    boxInputing: '',
    boxFocused: false,
    boxErrMsg: '',
    prefixIconHovered: false,
    prefixTextHovered: false,
    suffixIconHovered: false,
    suffixTextHovered: false,
    altKey: false,
    ctrlKey: false,
    shiftKey: false,
    metaKey: false,
    ...init,
  }) as ValueBoxState<string>;
}

function makeBox(
  props: ValueBoxProps<string>,
  stateInit: Partial<ValueBoxState<string>> = {},
) {
  const state = makeBoxState(stateInit);
  const emitMock = vi.fn();
  const emit = emitMock as unknown as ValueBoxEmits;
  const box = useValueBox(state, props, {
    emit,
    getBoxElement: () => undefined,
    COM_TYPE: 'TiInput',
  });
  return { box, state, emitMock };
}

describe('value hooks legacy snapshots', () => {
  it('tidyValue: mustInOptions=false keeps non-candidate value and skips dict lookup', async () => {
    const itemSpy = vi.fn(async (_d: any, val: any) => ({ value: val }));
    const input = useValueInput({
      options: { data: [{ value: 1, text: 'A' }], item: itemSpy },
      mustInOptions: false,
    });
    expect(await input.tidyValue(99)).toBe(99);
    expect(itemSpy).not.toHaveBeenCalled();
  });

  it('tidyValue: mustInOptions=true without dict keeps value (dict segment not mounted)', async () => {
    const input = useValueInput({ mustInOptions: true });
    expect(input.dict).toBeUndefined();
    expect(await input.tidyValue('free')).toBe('free');
  });

  it('tidyValue: miss resolves undefined and tail still runs with undefined', async () => {
    const input = useValueInput({
      options: [{ value: 1, text: 'One' }],
      mustInOptions: true,
      afterValueProcessors: (v) => (v === undefined ? 'SAW_UNDEF' : 'OTHER'),
    });
    expect(await input.tidyValue(99)).toBe('SAW_UNDEF');
    expect(await input.tidyValue(99, ['dict'])).toBeUndefined();
  });

  it('tidyValue: mode order is fixed head -> main -> dict -> tail regardless of mode array order', async () => {
    const order: string[] = [];
    const input = useValueInput({
      options: [{ value: 'a', text: 'A' }],
      mustInOptions: true,
      beforeValueProcessors: (v) => {
        order.push('head');
        return v;
      },
      trimed: true,
      afterValueProcessors: (v) => {
        order.push('tail');
        return v;
      },
    });
    await input.tidyValue('a', ['tail', 'head']);
    expect(order).toEqual(['head', 'tail']);

    order.length = 0;
    await input.tidyValue('a', []);
    expect(order).toEqual(['head', 'tail']);
  });

  it('tidyValue: renderHint cooks lookup value with boxVars and overrides boxVars.hint', async () => {
    const seen: any[] = [];
    const boxVars = { country: 'CN', hint: 'BAD' };
    const input = useValueInput({
      options: {
        data: [],
        item: async (_d: any, val: any) => {
          seen.push(val);
          return { value: val, text: String(val) };
        },
      },
      mustInOptions: true,
      renderHint: '${hint}:${country}',
      boxVars,
    });
    expect(await input.tidyValue('G')).toBe('G:CN');
    expect(seen).toEqual(['G:CN']);
    expect(input.cookValHint('G')).toBe('G:CN');
    expect(boxVars.hint).toBe('BAD'); // boxVars 被深拷贝，不被污染
  });

  it('tidyValue: ctrlAbort aborts previous controller signal even if previous call settled', async () => {
    const signals: (AbortSignal | undefined)[] = [];
    const input = useValueInput({
      options: {
        data: [],
        item: async (_d: any, val: any, signal?: AbortSignal) => {
          signals.push(signal);
          return { value: val, text: String(val) };
        },
      },
      mustInOptions: true,
    });
    await input.tidyValue('a');
    expect(signals[0]?.aborted).toBe(false);
    await input.tidyValue('b');
    expect(signals[0]?.aborted).toBe(true);
    expect(signals[1]?.aborted).toBe(false);
  });

  it('tidyValue: processor throw rejects with Error wrapping non-Error', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const input = useValueInput({
        beforeValueProcessors: () => {
          throw 'boom';
        },
      });
      await expect(input.tidyValue('x')).rejects.toBeInstanceOf(Error);
      await input.tidyValue('x').catch((e: unknown) => {
        expect(e).toBeInstanceOf(Error);
        expect((e as Error).message).toBe('boom');
      });
    } finally {
      spy.mockRestore();
    }
  });

  it('translateValue: hit returns DictItem and getOptionIcon overrides icon (string path & fn)', async () => {
    const options = [{ value: 1, text: 'A', icon: 'ic-a', myIcon: 'my-a' }];
    const byStr = useValueInput({ options, getOptionIcon: 'myIcon' });
    const it1 = (await byStr.translateValue(1)) as DictItem<any>;
    expect(it1).toBeInstanceOf(DictItem);
    expect(it1.icon).toBe('my-a');

    const byFn = useValueInput({
      options,
      getOptionIcon: (row: Vars) => (row?.myIcon as string) ?? 'dft',
    });
    const it2 = (await byFn.translateValue(1)) as DictItem<any>;
    expect(it2).toEqual(expect.objectContaining({ value: 1, icon: 'my-a' }));
  });

  it('translateValue: miss returns DictItem with undefined value for both mustInOptions true and false', async () => {
    for (const mustInOptions of [true, false]) {
      const input = useValueInput({
        options: [{ value: 'a', text: 'A' }],
        mustInOptions,
      });
      const got = await input.translateValue('zzz');
      expect(got).toBeInstanceOf(DictItem);
      const item = got as DictItem<any>;
      expect(item.value).toBeUndefined();
      expect(item.text).toBeUndefined();
      expect(item.tip).toBeUndefined();
    }
  });

  it('translateValue: no dict resolves original reference', async () => {
    const input = useValueInput({ mustInOptions: true });
    const obj = { k: 1 };
    expect(await input.translateValue(obj)).toBe(obj);
  });

  it('useValueBox: useRawValue takes priority over getDisplayText', async () => {
    const { box, state } = makeBox(
      {
        value: 'v1',
        options: [{ value: 'v1', text: 'T1' }],
        useRawValue: true,
        getDisplayText: 'text',
      },
      { boxValue: 'v1' },
    );
    await box.doUpdateText();
    expect(state.boxInputing).toBe('v1');
  });

  it('useValueBox: getDisplayText string getOrPick vs fn vs default text', async () => {
    const options = [{ value: 'v1', text: 'T1' }];
    const byStr = makeBox({ value: 'v1', options, getDisplayText: 'tip|text' });
    await byStr.box.doUpdateText();
    expect(byStr.state.boxInputing).toBe('T1');

    const byFn = makeBox({
      value: 'v1',
      options,
      getDisplayText: (item) => 'fn:' + String(item.value),
    });
    await byFn.box.doUpdateText();
    expect(byFn.state.boxInputing).toBe('fn:v1');

    const byDft = makeBox({ value: 'v1', options });
    await byDft.box.doUpdateText();
    expect(byDft.state.boxInputing).toBe('T1');
  });

  it('useValueBox: doChangeValue emits tidied value but does not write state.boxValue', async () => {
    const props: ValueBoxProps<string> = { value: 'init', valueCase: 'upperAll' };
    const { box, state, emitMock } = makeBox(props);
    await box.doChangeValue('x');
    expect(emitMock).toHaveBeenCalledWith('change', 'X');
    expect(state.boxValue).toBe('init');

    props.readonly = true;
    // 重建一个只读实例验证只读拦截
    const ro = makeBox({ ...props, readonly: true });
    await ro.box.doChangeValue('y');
    expect(ro.emitMock).not.toHaveBeenCalled();
  });

  it('useValueBox: autoPrefixIcon reads only initial state.boxIcon', async () => {
    const { box, state } = makeBox(
      {
        value: 'a',
        options: [{ value: 'a', text: 'A', icon: 'dict-icon' }],
        autoPrefixIcon: true,
      },
      { boxIcon: 'init-icon' },
    );
    expect(box.Prefix.icon).toBe('init-icon');
    state.boxIcon = 'later-icon';
    await box.doUpdateValue('a');
    expect(state.boxIcon).toBe('dict-icon');
    expect(box.Prefix.icon).toBe('init-icon'); // 前缀图标不随后续 state.boxIcon 自动刷新
  });

  it('useValueBox: concurrent doUpdateValue lets slower older call overwrite boxInputing', async () => {
    const slowDef = deferred<any>();
    const fastDef = deferred<any>();
    const { box, state } = makeBox({
      value: 'init',
      options: {
        data: [
          { value: 'slow', text: 'Slow' },
          { value: 'fast', text: 'Fast' },
        ],
        item: async (_d: any, val: any) => {
          if (val === 'slow') return slowDef.promise;
          if (val === 'fast') return fastDef.promise;
          return undefined;
        },
      },
    });

    const p1 = box.doUpdateValue('slow') as unknown as Promise<void>;
    const p2 = box.doUpdateValue('fast') as unknown as Promise<void>;

    fastDef.resolve({ value: 'fast', text: 'Fast' });
    await p2;
    expect(state.boxValue).toBe('fast');
    expect(state.boxInputing).toBe('Fast');

    slowDef.resolve({ value: 'slow', text: 'Slow' });
    await p1;
    expect(state.boxValue).toBe('fast');
    expect(state.boxInputing).toBe('Slow'); // 慢的旧响应后写覆盖显示文本
  });

  it('useDisplayText: getDisplayText beats useRawValue; defaults and nil/empty rules', async () => {
    expect(useDisplayText({ getDisplayText: 'text', useRawValue: true })({ text: 'T', value: 'V' })).toBe('T');
    expect(useDisplayText({ useRawValue: true })({ text: 'T', value: 'V' })).toBe('V');
    expect(useDisplayText({})({ text: '', value: 'v' })).toBe('');
    expect(useDisplayText({})({ text: null, value: 'v' })).toBe('v');
    expect(useDisplayText({})({ text: null })).toBe('');
  });

  it('useValuePipe: trimed=false still trims via default $TRIM; valuePiping order & missing name skip', async () => {
    expect(useValuePipe({ trimed: false })(' a ')).toBe('a');
    expect(useValuePipe({ valuePiping: '$F2 | $UNKNOWN' })('3.14159')).toBe('3.14');
    expect(useValuePipe({ valueCase: 'upperAll' })('ab')).toBe('AB');
    expect(useValuePipe({})('ab')).toBe('ab'); // $CASE 未注入 valueCase 时被静默跳过
  });

  it('useValuePipe: pipeProcessers $CASE overrides valueCase $CASE', async () => {
    const pipe = useValuePipe({
      valueCase: 'upperAll',
      pipeProcessers: { $CASE: (v) => 'CUSTOM:' + v },
    });
    expect(pipe('ab')).toBe('CUSTOM:ab');
  });

  it('useDataLogicType: undefined, function identity, ordered rules and LogicType values', async () => {
    expect(useDataLogicType(undefined)).toBeUndefined();
    const fn = (_data: Vars): LogicType | undefined => 'primary';
    expect(useDataLogicType(fn)).toBe(fn);

    const judge = useDataLogicType([
      { test: { status: 'locked', level: 1 }, type: 'danger' },
      { test: { status: 'locked' }, type: 'disable' },
      { test: { level: 9 }, type: 'warn' },
    ]);
    expect(judge?.({ status: 'locked', level: 1 })).toBe('danger'); // 首条短路
    expect(judge?.({ status: 'locked', level: 2 })).toBe('disable');
    expect(judge?.({ status: 'open' })).toBeUndefined();
  });

  it('useValueTranslator: #dict array value sorts input array in place and joins with " or "', async () => {
    Dicts.createDict(
      Dicts.makeDictOptions({
        data: [
          { value: 'a', text: 'Alpha' },
          { value: 'b', text: 'Beta' },
        ],
      }),
      't-dict-trans-1',
    );
    const translate = useValueTranslator({
      valueTranslators: { st: '#t-dict-trans-1' },
    });
    const arr = ['b', 'a'];
    const res = await translate('st', arr);
    expect(res).toBe('Alpha or Beta');
    expect(arr).toEqual(['a', 'b']); // 原地 sort 修改入参数组

    const arr2 = ['b', 'a'];
    expect(await translate('st', [...arr2])).toBe('Alpha or Beta');
    expect(arr2).toEqual(['b', 'a']); // 传副本不改原数组
  });

  it('useValueTranslator: unregistered fallback, matcher explain, builtin-miss reject and missing dict reject', async () => {
    const tNil = useValueTranslator({ valueIsMatcher: false });
    expect(await tNil('none', null)).toBe(`${I18n.get('nil')}`);

    const tMatch = useValueTranslator({ valueIsMatcher: true });
    const exp = await tMatch('m', { status: 'on' });
    expect(typeof exp).toBe('string');
    expect(exp.length).toBeGreaterThan(0);

    const tBad = useValueTranslator({
      valueTranslators: { bad: 'not-a-known-builtin', d: '#t-dict-no-such-dict' },
    });
    await expect(tBad('bad', 1)).rejects.toBe(
      "Fail to found built-in translator 'not-a-known-builtin'",
    );
    await expect(tBad('d', 1)).rejects.toBeInstanceOf(Error);
  });

  it('useBooleanInput / useFormatValue smoke', async () => {
    const emitNum = vi.fn();
    const bNum = useBooleanInput(
      { value: 0 },
      { emit: emitNum },
    );
    expect(bNum.Yes.value).toBe(false);
    bNum.emitToggle();
    expect(emitNum).toHaveBeenCalledWith('change', 1);

    const emitBool = vi.fn();
    const bBool = useBooleanInput(
      { value: true },
      { emit: emitBool },
    );
    expect(bBool.Yes.value).toBe(true);
    bBool.emitToggle();
    expect(emitBool).toHaveBeenCalledWith('change', false);

    const emitRo = vi.fn();
    const bRo = useBooleanInput(
      { value: true, readonly: true },
      { emit: emitRo },
    );
    bRo.emitToggle();
    expect(emitRo).not.toHaveBeenCalled();

    const fmt = useFormatValue({ format: '共 ${val} 条' });
    expect(fmt(3)).toBe('共 3 条');
    const fmtKey = useFormatValue({
      format: '${v} / ${total}',
      valueKeyOfVars: 'v',
      vars: { total: 10 },
    });
    expect(fmtKey(4)).toBe('4 / 10');
    const fmtFn = useFormatValue({
      format: (ctx, item) => `${item?.text}:${ctx.val}`,
    });
    expect(fmtFn('X', { text: 'Item' })).toBe('Item:X');
  });
});
