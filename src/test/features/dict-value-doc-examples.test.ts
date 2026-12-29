import { describe, expect, it } from 'vitest';
import { reactive } from 'vue';
import {
  Dicts,
  useBooleanInput,
  useDataLogicType,
  useDict,
  useDisplayText,
  useFormatValue,
  useLastHint,
  useOptionItem,
  useOptions,
  useOptionsReloading,
  useValueBox,
  useValueInput,
  useValuePipe,
  useValueTranslator,
} from '@site0/tijs';
import type {
  BooleanEmitter,
  BooleanProps,
  BoxOptionsStatus,
  LogicType,
  ReadonlyProps,
  TiDict,
  ValueBoxEmits,
  ValueBoxProps,
  ValueBoxState,
  Vars,
} from '@site0/tijs';

describe('T-DICT doc examples runtime smoke', () => {
  // 来源：doc/reference/10.concepts/06-dict-model.md —— 字典配置：DictSetup（item 三种形态示例）
  it('06-dict-model: item three forms and value field mapping example', async () => {
    const rows = [
      { id: 1, name: 'Alpha', role: 'user' },
      { id: 2, name: 'Beta', role: 'admin' },
      { id: 3, name: 'Gamma', role: 'admin' },
    ];

    const byValue = Dicts.createDict(
      Dicts.makeDictOptions({ data: rows, value: 'id', text: 'name' }),
    );
    const hitDefault = await byValue.getItem(2);

    const byFn = Dicts.createDict(
      Dicts.makeDictOptions({
        data: rows,
        value: 'id',
        text: 'name',
        item: async (dict: TiDict, val: number) => {
          const list = await dict.getData();
          return list.find((r: any) => r.id === val);
        },
      }),
    );
    const hitFn = await byFn.getItem(1);

    const byMatch = Dicts.createDict(
      Dicts.makeDictOptions({
        data: rows,
        value: 'id',
        text: 'name',
        item: { role: 'admin' },
      }),
    );
    const hitMatch = await byMatch.getItem(999);

    const noMatch = Dicts.createDict(
      Dicts.makeDictOptions({ data: rows, item: { role: 'nobody' } }),
    );
    const missMatch = await noMatch.getItem(1);

    expect(hitDefault).toEqual({ id: 2, name: 'Beta', role: 'admin' });
    expect(hitFn).toEqual({ id: 1, name: 'Alpha', role: 'user' });
    expect(hitMatch).toEqual({ id: 2, name: 'Beta', role: 'admin' });
    expect(missMatch).toBeUndefined();
  });

  // 来源：doc/reference/40.features/value/use-value-input.md —— 配合使用（典型调用示例）
  it('use-value-input: strict vs free tidyValue and translateValue example', async () => {
    const strictInput = useValueInput({
      options: [
        { value: 1, text: 'One' },
        { value: 2, text: 'Two' },
      ],
      mustInOptions: true,
    });

    const hit = await strictInput.tidyValue(1);
    const miss = await strictInput.tidyValue(99);
    const stdHit = await strictInput.translateValue(1);
    const stdMiss = await strictInput.translateValue(99);

    const freeInput = useValueInput({
      options: [{ value: 1, text: 'One' }],
      mustInOptions: false,
    });
    const kept = await freeInput.tidyValue(99);

    expect(hit).toBe(1);
    expect(miss).toBeUndefined();
    expect(kept).toBe(99);
    expect(stdHit).toBeInstanceOf(Dicts.DictItem);
    expect((stdHit as any).text).toBe('One');
    expect(stdMiss).toBeInstanceOf(Dicts.DictItem);
    expect((stdMiss as any).value).toBeUndefined();
  });

  // 来源：doc/reference/40.features/value/use-value-box.md —— 配合使用（完整可编译最小调用示例）
  it('use-value-box: doUpdateValue and doChangeValue example', async () => {
    const emitted: unknown[][] = [];
    const emit = ((...args: unknown[]) => {
      emitted.push(args);
    }) as unknown as ValueBoxEmits;

    const props: ValueBoxProps<string> = {
      value: 'a',
      options: [
        { value: 'a', text: 'Alpha' },
        { value: 'b', text: 'Beta' },
      ],
      valueCase: 'upperAll',
      mustInOptions: false,
    };

    const state = reactive<ValueBoxState<string>>({
      boxValue: 'a',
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
    });

    const box = useValueBox(state, props, {
      emit,
      getBoxElement: () => undefined,
      COM_TYPE: 'TiInput',
    });

    await box.doUpdateValue('b');
    expect(state.boxValue).toBe('b');
    expect(state.boxInputing).toBe('Beta');

    await box.doChangeValue('a');
    expect(emitted[0]?.[1]).toBe('A');
    expect(state.boxValue).toBe('b');
  });

  // 来源：doc/reference/40.features/value/use-value-pipe.md —— 配合使用（完整可编译示例）
  it('use-value-pipe: computed upperAll and custom ellipsis pipeline example', () => {
    const pipeProps = { valueCase: 'upperAll' as const };
    const pipe = useValuePipe(pipeProps);
    expect(pipe('  hello  ')).toBe('HELLO');

    const ellipsisPipe = useValuePipe({
      valuePiping: '$TRIM | $ELLIPSIS | $CASE',
      pipeContext: { maxLen: 4, at: 'tail' },
    });
    expect(ellipsisPipe('abcdefgh')).toBe('abcd...');
  });

  // 来源：doc/reference/40.features/value/use-display-text.md —— 典型调用示例
  it('use-display-text: priority rules example', () => {
    const pickDefault = useDisplayText({});
    expect(pickDefault({ text: '文本', value: 'v1' })).toBe('文本');
    expect(pickDefault({ text: '', value: 'v1' })).toBe('');

    const pickRaw = useDisplayText({ useRawValue: true });
    expect(pickRaw({ text: '文本', value: 'v1' })).toBe('v1');

    const pickPriority = useDisplayText({ getDisplayText: 'tip|value|text' });
    expect(pickPriority({ tip: null, text: '文本', value: 'v1' })).toBe('v1');

    const pickBoth = useDisplayText({ getDisplayText: 'text', useRawValue: true });
    expect(pickBoth({ text: '文本', value: 'v1' })).toBe('文本');
  });

  // 来源：doc/reference/40.features/value/use-data-logic-type.md —— 配合使用（规则数组与函数示例）
  it('use-data-logic-type: legal LogicType array and function example', () => {
    const judgeByRules = useDataLogicType([
      { test: { status: 'locked', level: 1 }, type: 'danger' },
      { test: { status: 'locked' }, type: 'disable' },
      { test: { level: 9 }, type: 'warn' },
    ]);
    expect(judgeByRules?.({ status: 'locked', level: 1 })).toBe('danger');
    expect(judgeByRules?.({ status: 'locked', level: 2 })).toBe('disable');
    expect(judgeByRules?.({ status: 'open' })).toBeUndefined();

    const fn = (data: Vars): LogicType | undefined =>
      data.locked ? 'disable' : 'primary';
    const judgeByFn = useDataLogicType(fn);
    expect(judgeByFn).toBe(fn);
    expect(judgeByFn?.({ locked: true })).toBe('disable');
  });

  // 来源：doc/reference/40.features/value/use-value-translator.md —— 配合使用（含 createDict 前置）
  it('use-value-translator: registered #userStatus dict and array copy example', async () => {
    Dicts.createDict(
      Dicts.makeDictOptions({
        data: [
          { value: 'a', text: 'Alpha' },
          { value: 'b', text: 'Beta' },
        ],
      }),
      'userStatus',
    );

    const translate = useValueTranslator({
      valueTranslators: {
        userStatus: '#userStatus',
        level: async (v) => `Lv.${v}`,
      },
      valueIsMatcher: true,
    });

    expect(await translate('userStatus', 'a')).toBe('Alpha');
    const tags = ['b', 'a'];
    expect(await translate('userStatus', [...tags])).toBe('Alpha or Beta');
    expect(tags).toEqual(['b', 'a']);
    expect(await translate('level', 3)).toBe('Lv.3');
  });

  // 来源：doc/reference/40.features/value/dft-val-pipes.md —— 配合使用（从包根 useValuePipe 间接使用）
  it('dft-val-pipes: default pipes through package-root useValuePipe example', () => {
    const onlyTrim = useValuePipe({});
    expect(onlyTrim('  hi  ')).toBe('hi');

    const upper = useValuePipe({ valueCase: 'upperAll' });
    expect(upper('ab')).toBe('AB');

    const money = useValuePipe({ valuePiping: '$TRIM | $F2' });
    expect(money(' 3.14159 ')).toBe('3.14');

    const ellip = useValuePipe({
      valuePiping: '$ELLIPSIS',
      pipeContext: { maxLen: 3, at: 'tail' },
    });
    expect(ellip('abcdefgh')).toBe('abc...');
  });

  // 来源：doc/reference/40.features/value/use-format-value.md —— 配合使用（合并三种形态示例）
  it('use-format-value: template, key rename, function and default example', () => {
    const fmt = useFormatValue({
      format: '共 ${count} 条，当前页 ${val}',
      vars: { count: 128 },
    });
    expect(fmt(3)).toBe('共 128 条，当前页 3');

    const fmt2 = useFormatValue({
      format: '${_val2_} / ${total}',
      valueKeyOfVars: '_val2_',
      vars: { val: '旧的业务值', total: 100 },
    });
    expect(fmt2(7)).toBe('7 / 100');

    const item = { value: '10001', text: '张三' };
    const fmt3 = useFormatValue({
      format: (ctx, item) => (item ? `${item.text}（${ctx.val}）` : `${ctx.val}`),
    });
    expect(fmt3('10001', item)).toBe('张三（10001）');
    expect(fmt3('none')).toBe('none');
    expect(useFormatValue({})(42)).toBe('42');
  });

  // 来源：doc/reference/40.features/value/use-boolean-input.md —— 配合使用（props/emit 与业务枚举示例）
  it('use-boolean-input: values pair and toggle emit example', () => {
    const emitted: unknown[] = [];
    const emit: BooleanEmitter = (event, payload) => {
      if (event === 'change') emitted.push(payload);
    };
    const props: BooleanProps & ReadonlyProps = {
      value: 'on',
      values: ['off', 'on'],
      text: ['停用', '启用'],
    };
    const Bool = useBooleanInput(props, { emit });
    Bool.emitToggle();

    const numEvents: any[] = [];
    const BoolNum = useBooleanInput(
      { value: 0 },
      {
        emit: (_ev, v) => {
          numEvents.push(v);
        },
      },
    );
    BoolNum.emitToggle();

    expect(emitted).toEqual(['off']);
    expect(numEvents).toEqual([1]);
  });

  // 来源：doc/reference/40.features/options/use-options.md —— 配合使用（数组与动态字典注册前置示例）
  it('use-options: array dict and registered dynamic dict example', async () => {
    Dicts.createDynamicDict(
      (_vars) =>
        Dicts.createDict(
          Dicts.makeDictOptions({
            data: [{ value: 'd1', text: 'Pet' }],
          }),
        ),
      'docPet',
    );

    const { dict } = useOptions({
      options: [
        { value: 'a', text: 'Alpha' },
        { value: 'b', text: 'Beta' },
      ],
    });
    const list = dict ? await dict.getData() : [];
    expect(list[0]?.text).toBe('Alpha');

    const dynHit = useOptions({ options: 'docPet(=kind)', dictVars: { kind: 'dog' } });
    const dynEmpty = useOptions({ options: 'docPet(=kind)', dictVars: { kind: '' } });
    expect(dynHit.dict).toBeDefined();
    expect(dynEmpty.dict).toBeUndefined();
  });

  // 来源：doc/reference/40.features/options/use-options-reloading.md —— 完整可独立运行的示例
  it('use-options-reloading: real dict queryData(hint) and state update example', async () => {
    const dict = Dicts.createDict(
      Dicts.makeDictOptions({
        data: [
          { value: 'a', text: 'A' },
          { value: 'b', text: 'B' },
        ],
      }),
    );
    const state = reactive<{
      isReadonly: boolean;
      optionsStatus: BoxOptionsStatus;
      optionsData: Vars[];
    }>({
      isReadonly: false,
      optionsStatus: 'hide',
      optionsData: [],
    });

    const reloader = useOptionsReloading({
      _last_hint: useLastHint(),
      _pipe_value: useValuePipe({ valuePiping: [] }),
      isReadonly: () => state.isReadonly,
      hasOptionsData: () => true,
      isOptionsDataShow: () => state.optionsStatus !== 'hide',
      setOptionsStatus: (s: BoxOptionsStatus) => {
        state.optionsStatus = s;
      },
      getOptionsData: () => state.optionsData,
      setOptionsData: (d: Vars[]) => {
        state.optionsData = d;
      },
      load: async (hint?: string) => dict.queryData(hint ?? ''),
      needReloadWhenHintChange: () => true,
    });

    const firstRet = await reloader.tryReloadOptionsData('a');
    expect(firstRet).toBeUndefined();
    expect(state.optionsStatus).toBe('ready');
    expect(state.optionsData).toEqual([{ value: 'a', text: 'A' }]);
  });

  // 来源：doc/reference/40.features/options/use-option-item.md —— 配合使用（完整可编译示例）
  it('use-option-item: next index, getOptionItemByVal and lookupItem example', () => {
    const itemProps = { lookup: '*text' };
    const list = [
      { value: 'a', text: 'Alpha' },
      { value: 'b', text: 'Beta' },
      { value: 'c', text: 'Gamma' },
    ];
    const boxItem = useOptionItem<any>(itemProps);
    expect(boxItem.getRawItemAt(list, 0, 1)?.value).toBe('b');
    expect(boxItem.getOptionItemByVal(list, 'b')?.text).toBe('Beta');
    expect(boxItem.lookupItem(list, 'Gam')?.value).toBe('c');
  });

  // 来源：doc/reference/40.features/options/use-dict.md —— 配合使用（数组字典构建 + 异步 getText 示例）
  it('use-dict: getValue/getText mapping and async getText example', async () => {
    const dict = useDict({
      options: [
        { id: 'a', label: 'Alpha' },
        { id: 'b', label: 'Beta' },
      ],
      getValue: 'id',
      getText: 'label',
    });
    expect(await dict?.getText('b')).toBe('Beta');
    expect((await dict?.getStdItem('b'))?.text).toBe('Beta');
  });
});
