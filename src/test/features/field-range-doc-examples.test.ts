import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  Dicts,
  NumRange,
  is_number,
  parseNameForObjField,
  useBoxOptionsData,
  useDataValidate,
  useDict,
  useFieldChange,
  useFieldCom,
  useFieldSerializer,
  useFieldTransformer,
  useFormFieldChange,
  useInputRangeApi,
  useObjColumns,
  useObjFields,
} from '@site0/tijs';
import type {
  AbstractField,
  CheckProps,
  FieldComProps,
  FieldRefer,
  InputBoxProps,
  InputNumProps,
  RangeApiProps,
  RangeValue,
  Vars,
} from '@site0/tijs';
import { get_range_info_msg_key } from '../../lib/_features/range/range-msg-key';

function expectThrownSync(fn: () => unknown): unknown {
  try {
    fn();
  } catch (e) {
    return e;
  }
  throw new Error('expected function to throw');
}

describe('field/range doc examples regression (T-FIELD)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('independent useFieldSerializer uses Lodash isEmpty on booleans numbers dates and regexps', () => {
    expect(useFieldSerializer({ name: 'b', type: 'Boolean' }).prepareFieldValue(false, {})).toBeUndefined();
    expect(useFieldSerializer({ name: 'n', type: 'Number' }).prepareFieldValue(0, {})).toBeUndefined();
    expect(
      useFieldSerializer({ name: 'd', type: 'Raw', emptyAs: 'E' }).prepareFieldValue(new Date(0), {}),
    ).toBe('E');
    expect(
      useFieldSerializer({ name: 'r', type: 'Raw', emptyAs: 'E' }).prepareFieldValue(/a/, {}),
    ).toBe('E');
    expect(
      useFieldSerializer({ name: 'arr', type: 'Array', emptyAs: ['x'], defaultAs: ['y'] }).prepareFieldValue([], {}),
    ).toEqual(['x']);
    expect(
      useFieldSerializer({ name: 'tags', type: 'Array', emptyAs: '~~undefined~~' }).prepareFieldValue([], {}),
    ).toBeUndefined();
  });

  it('independent useFieldSerializer serializes non-nil fallback and always calls custom serializer', () => {
    const fs = useFieldSerializer({
      name: 'n',
      type: 'Integer',
      defaultAs: '42',
      serializer: (v: any) => v + 1,
    });
    expect(fs.prepareFieldValue(null, {})).toBe(43);

    const fsNil = useFieldSerializer({
      name: 's',
      type: 'String',
      serializer: (v: any) => (v == null ? 'NIL' : String(v)),
    });
    expect(fsNil.prepareFieldValue(undefined, {})).toBe('NIL');
  });

  it('independent useFieldTransformer runs built-in before custom and calls custom on nil', () => {
    const ft = useFieldTransformer({
      name: 'n',
      type: 'Integer',
      transformer: (v: any) => (v === undefined ? -1 : Number(v) + 1),
    });
    expect(ft.getFieldValue({ n: '10' })).toBe(11);
    expect(ft.getFieldValue({})).toBe(-1);

    const objFt = useFieldTransformer({ name: ['from', 'to'], type: 'Object' });
    expect(objFt.getFieldValue({ from: 1, to: 10 })).toEqual({ from: 1, to: 10 });
  });

  it('useFieldChange gates defaultAs emptyAs behind field.serializer and skips serializer on fallback', async () => {
    const collect = () => {
      const payloads: Vars[] = [];
      return {
        payloads,
        emit: (event: string, payload: unknown) => {
          if (event === 'change') payloads.push(payload as Vars);
        },
      };
    };

    const rawField: AbstractField = { uniqKey: 'f', name: 'f', type: 'String', defaultAs: 'D', emptyAs: 'E' };
    const ch0 = useFieldChange({ changeMode: 'diff' }, [rawField]);
    const c0 = collect();
    await ch0.handleValueChange({ uniqKey: 'f', value: '' }, { data: { f: 'init' }, emit: c0.emit });
    expect(c0.payloads).toEqual([{ f: '' }]);

    const serField: AbstractField = {
      uniqKey: 'f',
      name: 'f',
      type: 'String',
      defaultAs: 'D',
      emptyAs: 'E',
      serializer: (v: any) => 'SER:' + v,
    };
    const ch1 = useFieldChange({ changeMode: 'diff' }, [serField]);
    for (const [input, expected] of [
      ['abc', 'SER:abc'],
      [null, 'D'],
      ['', 'E'],
    ] as Array<[unknown, string]>) {
      const c = collect();
      await ch1.handleValueChange({ uniqKey: 'f', value: input }, { data: { f: 'init' }, emit: c.emit });
      expect(c.payloads).toEqual([{ f: expected }]);
    }

    const boolField: AbstractField = {
      uniqKey: 'f',
      name: 'f',
      type: 'Boolean',
      defaultAs: 'D',
      emptyAs: 'E',
      serializer: (v: any) => v,
    };
    const chB = useFieldChange({ changeMode: 'diff' }, [boolField]);
    const cB = collect();
    await chB.handleValueChange({ uniqKey: 'f', value: false }, { data: { f: true }, emit: cB.emit });
    expect(cB.payloads).toEqual([{ f: false }]);
  });

  it('useFieldChange required only treats nil and empty string as empty and blockInvalid controls change event', async () => {
    const fields: AbstractField[] = [
      {
        uniqKey: 'req',
        name: 'req',
        type: 'String',
        isRequired: () => true,
      },
    ];
    const ch = useFieldChange({ changeMode: 'diff' }, fields);
    expect(await ch.verifyFieldChange({ uniqKey: 'req', value: [] }, {})).toEqual({ type: 'OK' });
    expect(await ch.verifyFieldChange({ uniqKey: 'req', value: {} }, {})).toEqual({ type: 'OK' });
    for (const empty of ['', null, undefined]) {
      expect(await ch.verifyFieldChange({ uniqKey: 'req', value: empty }, {})).toEqual({ type: 'VALUE_NIL' });
    }

    const vSpy = vi.fn(async () => ({ type: 'VALUE_INVALID' as const, message: 'custom' }));
    const fieldsWithVal: AbstractField[] = [{ ...fields[0], validate: vSpy }];
    const chVal = useFieldChange({ changeMode: 'diff' }, fieldsWithVal);
    expect(await chVal.verifyFieldChange({ uniqKey: 'req', value: '' }, {})).toEqual({ type: 'VALUE_NIL' });
    expect(vSpy).not.toHaveBeenCalled();

    const eventsOf = () => {
      const events: string[] = [];
      return {
        events,
        emit: (event: string) => {
          events.push(event);
        },
      };
    };
    const chBlock = useFieldChange({ changeMode: 'diff', blockInvalid: true }, fields);
    const eb = eventsOf();
    await chBlock.handleValueChange({ uniqKey: 'req', value: '' }, { data: {}, emit: eb.emit });
    expect(eb.events).toEqual(['change-validate']);

    const chPass = useFieldChange({ changeMode: 'diff', blockInvalid: false }, fields);
    const ep = eventsOf();
    await chPass.handleValueChange({ uniqKey: 'req', value: '' }, { data: {}, emit: ep.emit });
    expect(ep.events).toEqual(['change-validate', 'change', 'change-fields']);
  });

  it('compiled field chain replaces built-in converter and linkFields skip serialization and validation', async () => {
    const ofs = useObjFields('TF15_COMPILED_SET');
    ofs.setField('province', {
      name: 'province',
      title: '省份',
      type: 'String',
      comType: 'TiInput',
      serializer: (v: any) => 'P:' + v,
    });
    ofs.setField('city', {
      name: 'city',
      title: '城市',
      type: 'String',
      comType: 'TiInput',
      required: true,
      serializer: (v: any) => 'C:' + v,
    });

    const fc = useFormFieldChange(
      {
        changeMode: 'all',
        blockInvalid: true,
        linkFields: {
          province: async () => [{ name: 'city', value: 'raw-city' }],
        },
      },
      ['province', 'city'],
      'TF15_COMPILED_SET',
    );
    const events: Array<{ event: string; payload: any }> = [];
    await fc.handleValueChange(
      { uniqKey: 'province', value: 'gd', oldVal: '' },
      {
        data: { province: '', city: '' },
        emit: (event, payload) => events.push({ event, payload }),
      },
    );
    const changeEvt = events.find((e) => e.event === 'change');
    expect(changeEvt).toBeTruthy();
    expect(changeEvt!.payload.province).toBe('P:gd');
    expect(changeEvt!.payload.city).toBe('raw-city');
    expect(
      events.filter((e) => e.event === 'change-validate' && e.payload.uniqKey === 'city'),
    ).toHaveLength(0);

    // defaultAs 与 serializer 分支互斥：defaultAs 替换值不再过自定义 serializer
    const serSpy = vi.fn((v: any) => 'N:' + v);
    ofs.setField('tf15_num_dft', {
      name: 'tf15_num_dft',
      title: '数值',
      type: 'Integer',
      comType: 'TiInputNum',
      serializer: serSpy,
    });
    const fcDft = useFormFieldChange(
      { changeMode: 'all', blockInvalid: true },
      [['tf15_num_dft', { defaultAs: '7' }]],
      'TF15_COMPILED_SET',
    );
    const dftEvents: Array<{ event: string; payload: any }> = [];
    await fcDft.handleValueChange(
      { uniqKey: 'tf15_num_dft', value: null },
      {
        data: { tf15_num_dft: 5 },
        emit: (event, payload) => dftEvents.push({ event, payload }),
      },
    );
    expect(serSpy).not.toHaveBeenCalled();
    expect(dftEvents.find((e) => e.event === 'change')!.payload.tf15_num_dft).toBe('7');
  });

  it('linkFields lookup uses changed uniqKey (province example works, wrong key age does not)', async () => {
    const fields: AbstractField[] = [
      { uniqKey: 'province', name: 'province', type: 'String' },
      { uniqKey: 'city', name: 'city', type: 'String' },
    ];
    const rowData: Vars = { province: 'gd', city: 'sz', age: 38 };
    const events: Array<{ event: string; payload: unknown }> = [];
    const emit = (event: string, payload: unknown) => {
      events.push({ event, payload });
    };

    const change = useFieldChange(
      {
        changeMode: 'all',
        blockInvalid: true,
        linkFields: {
          province: async () => [{ name: 'city', value: null }],
        },
      },
      fields,
    );
    await change.handleValueChange(
      { uniqKey: 'province', value: 'js', oldVal: 'gd' },
      { emit: emit as any, data: rowData, checkEquals: true },
    );
    const changeEvt = events.find((e) => e.event === 'change');
    expect(changeEvt?.payload).toEqual({ province: 'js', city: null, age: 38 });
    const fieldsEvt = events.find((e) => e.event === 'change-fields');
    expect(Array.isArray(fieldsEvt?.payload) && (fieldsEvt!.payload as unknown[]).length).toBe(2);
    expect(events.filter((e) => e.event === 'change-validate')).toHaveLength(0);

    const loadSpy = vi.fn(async () => [{ name: 'city', value: null }]);
    const changeAge = useFieldChange(
      { changeMode: 'all', blockInvalid: true, linkFields: { province: loadSpy } },
      fields,
    );
    await changeAge.handleValueChange(
      { uniqKey: 'age', value: 40, oldVal: 38 },
      { emit: emit as any, data: { ...rowData }, checkEquals: true },
    );
    expect(loadSpy).not.toHaveBeenCalled();
  });

  it('useFieldCom field config evalFunc:false applies to default path but not explicit readonly/activated conf', () => {
    const filterFn = (_ctx: Record<string, unknown>) => 'x';
    const baseConf = {
      optionFilter: filterFn,
      dictVars: { root: '=cate0' },
    };
    const fieldProps: FieldComProps = {
      comType: 'TiDroplist',
      dynamic: true,
      explainOptions: { evalFunc: false },
      comConf: baseConf,
      readonlyComConf: { optionFilter: filterFn },
      activatedComConf: { optionFilter: filterFn },
    };
    const fc = useFieldCom(fieldProps);
    const ctx = { cate0: 'A' };

    const defConf = fc.getComConf(ctx, 'v');
    expect(typeof defConf.optionFilter).toBe('function');
    expect(defConf.dictVars.root).toBe('A');

    const roConf = fc.getReadonlyComConf(ctx, 'v');
    expect(roConf.optionFilter).toBe('x');
    expect(roConf.readonly).toBe(true);

    const actConf = fc.getActivatedComConf(ctx, 'v');
    expect(actConf.optionFilter).toBe('x');

    const autoRo = fc.autoGetComConf({ readonly: true }, ctx, 'v');
    expect(autoRo.optionFilter).toBe('x');

    // 未显式给 readonlyComConf 时 autoGetComConf 回退默认 getComConf 并透传 explainOptions
    const fcFallback = useFieldCom({
      comType: 'TiDroplist',
      dynamic: true,
      explainOptions: { evalFunc: false },
      comConf: baseConf,
    });
    const fbRo = fcFallback.autoGetComConf({ readonly: true }, ctx, 'v');
    expect(typeof fbRo.optionFilter).toBe('function');
    expect(fbRo.dictVars.root).toBe('A');
    expect(fbRo.readonly).toBe(true);
  });

  it('useFieldCom autoGetCom behavior and tiCheckComponent rejection for unknown comType', () => {
    const fc = useFieldCom({ comType: '' });
    expect(fc.getComType().name).toBe('TiLabel');
    expect(fc.getActivatedComType().name).toBe('TiInput');
    expect(fc.autoGetComType({ actived: true }).name).toBe('TiLabel');

    const badFc = useFieldCom({ comType: 'TiNoSuchCom_TF15' });
    expectThrownSync(() => badFc.getComType());
  });

  it('useInputRangeApi main example with new NumRange and direct emit plus readonly guard', async () => {
    const emitted: Array<[string, RangeValue<number> | null]> = [];
    const emit = (event: 'change', payload: RangeValue<number> | null) => {
      emitted.push([event, payload]);
    };
    const props: RangeApiProps<number, CheckProps, InputNumProps> = {
      value: '[1,10)',
      valueType: 'auto',
    };
    const range = useInputRangeApi<number, CheckProps, InputNumProps>(props, {
      valueComType: () => 'TiInputNum',
      valueToRange: (v) => new NumRange(v),
      emit,
      isMatchType: is_number,
      msgPrefix: 'ti-input-num-range',
      defaultValue: 0,
      editFieldType: 'Number',
    });

    expect(range.Info.value).toMatchObject({
      minValue: 1,
      maxValue: 10,
      hasMinValue: true,
      hasMaxValue: true,
      minValueIncluded: true,
      maxValueIncluded: false,
    });
    range.clearRange();
    expect(emitted).toEqual([['change', null]]);

    const roEmit = vi.fn();
    const roApi = useInputRangeApi<number, CheckProps, InputNumProps>(
      { value: '[2,3]', readonly: true },
      {
        valueComType: () => 'TiInputNum',
        valueToRange: (v) => new NumRange(v),
        emit: roEmit,
        isMatchType: is_number,
        msgPrefix: 'ti-input-num-range',
        defaultValue: 0,
        editFieldType: 'Number',
      },
    );
    expect(await roApi.editRange()).toBeUndefined();
    expect(roEmit).not.toHaveBeenCalled();
  });

  it('defaultEditMode and setEditMode value sync emits expected sequence and isEmpty keeps legacy quirk', () => {
    const build = () => {
      const props: RangeApiProps<number, CheckProps, InputNumProps> = {
        value: '[1,10)',
        defaultEditMode: 'value',
        valueType: 'array',
      };
      const emitted: unknown[] = [];
      const range = useInputRangeApi<number, CheckProps, InputNumProps>(props, {
        valueComType: () => 'TiInputNum',
        valueToRange: (v) => new NumRange(v),
        emit: (_event, val) => {
          emitted.push(val);
        },
        isMatchType: is_number,
        msgPrefix: 'ti-input-num-range',
        defaultValue: 0,
        editFieldType: 'Number',
      });
      return { range, emitted };
    };

    const a = build();
    expect(a.emitted).toEqual([]);
    a.range.setEditMode('range');
    expect(a.emitted).toEqual([]);
    a.range.setEditMode('value');
    expect(a.emitted).toEqual([
      [1, 1],
      [10, 10],
    ]);

    const maxOnly = useInputRangeApi<number, CheckProps, InputNumProps>(
      { value: '(,10]', autoI18n: false, placeholder: 'PH' },
      {
        valueComType: () => 'TiInputNum',
        valueToRange: (v) => new NumRange(v),
        emit: () => {},
        isMatchType: is_number,
        msgPrefix: 'ti-input-num-range',
        defaultValue: 0,
        editFieldType: 'Number',
      },
    );
    expect(maxOnly.isEmpty.value).toBe(true);
    expect(maxOnly.InfoText.value).toBe('PH');
  });

  it('get_range_info_msg_key covers all 11 keys including mixed-open equal endpoints', () => {
    const k = (info: Record<string, unknown>) => get_range_info_msg_key(info as any);
    expect(k({ minValue: 5, maxValue: 5, minValueIncluded: true, maxValueIncluded: true })).toBe('eq');
    expect(k({ minValue: 5, maxValue: 5, minValueIncluded: false, maxValueIncluded: false })).toBe('ne');
    expect(k({ minValue: 5, maxValue: 5, minValueIncluded: true, maxValueIncluded: false })).toBe('gtelt');
    expect(k({ minValue: 5, maxValue: 5, minValueIncluded: false, maxValueIncluded: true })).toBe('gtlte');

    expect(k({ minValue: 1, maxValue: 10, minValueIncluded: true, maxValueIncluded: true })).toBe('gtelte');
    expect(k({ minValue: 1, maxValue: 10, minValueIncluded: false, maxValueIncluded: true })).toBe('gtlte');
    expect(k({ minValue: 1, maxValue: 10, minValueIncluded: true, maxValueIncluded: false })).toBe('gtelt');
    expect(k({ minValue: 1, maxValue: 10, minValueIncluded: false, maxValueIncluded: false })).toBe('gtlt');

    expect(k({ minValue: 1, maxValue: undefined, minValueIncluded: true, maxValueIncluded: false })).toBe('gte');
    expect(k({ minValue: 1, maxValue: undefined, minValueIncluded: false, maxValueIncluded: false })).toBe('gt');
    expect(k({ minValue: undefined, maxValue: 10, minValueIncluded: false, maxValueIncluded: true })).toBe('lte');
    expect(k({ minValue: undefined, maxValue: 10, minValueIncluded: false, maxValueIncluded: false })).toBe('lt');
    expect(k({ minValue: undefined, maxValue: undefined, minValueIncluded: false, maxValueIncluded: false })).toBe('NA');

    // 传入 hasMinValue:false 但 minValue 非 nil 时按值重算
    expect(k({ hasMinValue: false, minValue: 1, minValueIncluded: true, maxValue: undefined })).toBe('gte');
  });

  it('field and column shorthand rules match parseNameForObjField and getColumn', () => {
    const age = parseNameForObjField('*age');
    expect(age._key).toBe('age');
    expect(age.required).toBe(true);

    const ro = parseNameForObjField('!name:1/2');
    expect(ro.readonly).toBe(true);
    expect(ro.colStart).toBe(1);
    expect(ro.colSpan).toBe(2);

    expect(parseNameForObjField('~type').disabled).toBe(true);

    const titleOnly = parseNameForObjField('name=/姓名>提示');
    expect(titleOnly.name).toBeUndefined();
    expect(titleOnly.title).toBe('姓名');
    expect(titleOnly.tip).toBe('提示');

    const named = parseNameForObjField('name=real_name/显示名:1/2');
    expect(named.name).toBe('real_name');
    expect(named.title).toBe('显示名');

    expect(parseNameForObjField('###')._key).toBe('-SEP-');

    const cols = useObjColumns('TF15_COL_SET');
    cols.addColumn('type', { name: 'type', title: 'Type', type: 'String' });
    const c = cols.getColumn('~type:!read');
    expect(c.candidate).toBe(true);
    expect(c.readonly).toBe(true);
    expect(c.disabled).toBe(false);
    expect(c.width).toBe(100);
    expect(c.activatedComType).toBeUndefined();

    expectThrownSync(() => cols.getColumn('~not_reg'));
  });

  it('TASK-INDEX 1.5 remote Props recipe drives queryData with tipUseHint and falls back without it', async () => {
    const dictName = 'tf15-taskidx-remote';
    Dicts.createDict(
      Dicts.makeDictOptions({
        data: [],
        query: async (_dict: any, hint: any) => {
          const q = typeof hint === 'string' ? hint : '';
          return [{ value: 'CN', text: 'China' }].filter(
            (it) =>
              it.value.toLowerCase().includes(q.toLowerCase()) ||
              it.text.toLowerCase().includes(q.toLowerCase()),
          );
        },
        value: 'value',
        text: 'text',
      }),
      dictName,
    );

    const remoteSelectProps: InputBoxProps = {
      options: dictName,
      tipUseHint: true,
      mustInOptions: true,
      canInput: true,
    };
    expect(remoteSelectProps.tipUseHint).toBe(true);
    expect(remoteSelectProps.mustInOptions).toBe(true);
    expect(remoteSelectProps.canInput).toBe(true);
    expect(remoteSelectProps.options).toBe(dictName);

    const d = useDict(remoteSelectProps);
    expect(d).toBeTruthy();
    if (!d) throw new Error('expected dict to be found');
    const qSpy = vi.spyOn(d, 'queryData');
    const gSpy = vi.spyOn(d, 'getData');

    const boxOn = useBoxOptionsData({ ...remoteSelectProps }, { dict: d });
    const rows = await boxOn.reloadOptioinsData('CN');
    expect(qSpy.mock.calls.length).toBeGreaterThanOrEqual(1);
    expect(qSpy.mock.calls[qSpy.mock.calls.length - 1][0]).toBe('CN');
    expect(rows.length).toBe(1);
    expect((rows[0] as Vars).value).toBe('CN');

    const boxOff = useBoxOptionsData({ ...remoteSelectProps, tipUseHint: false }, { dict: d });
    qSpy.mockClear();
    gSpy.mockClear();
    const rowsOff = await boxOff.reloadOptioinsData('CN');
    expect(qSpy.mock.calls.length).toBe(0);
    expect(gSpy.mock.calls.length).toBeGreaterThanOrEqual(1);
    expect(rowsOff).toEqual([]);
  });
});
