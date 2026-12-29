import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  Dicts,
  addGlobalValidation,
  buildFieldValidator,
  buildFieldValidatorGroup,
  getGlobalValidation,
  removeGlobalValidation,
  useDataValidate,
  useFormFieldChange,
  useObjFields,
} from '@site0/tijs';
import type { AbstractField, FormField, ValidatableFieldRefer } from '@site0/tijs';

function expectThrownSync(fn: () => unknown): unknown {
  try {
    fn();
  } catch (e) {
    return e;
  }
  throw new Error('expected function to throw');
}

describe('field/validate doc examples regression (T-FIELD)', () => {
  const ruleNames = ['tf15-doc-email', 'tf15-overwrite-rule'];
  const dictNames = ['tf15-user-dict-ok'];

  afterEach(() => {
    for (const name of ruleNames) removeGlobalValidation(name);
    for (const name of dictNames) {
      const prev = (globalThis as any).__tf15_prev_dicts?.[name];
      if (prev) Dicts.setDict(name, prev);
      delete (globalThis as any).__tf15_prev_dicts?.[name];
    }
    vi.restoreAllMocks();
  });

  it('string refer drops registered minLen, tuple override adds it, full object keeps it', () => {
    const ofs = useObjFields();
    const regStr: FormField & { minLen?: number } = {
      name: 'tf_s',
      title: '字符串引用',
      type: 'Number',
      minLen: 2,
    };
    const regTuple: FormField & { minLen?: number } = {
      name: 'tf_t',
      title: '元组引用',
      type: 'Number',
      minLen: 2,
    };
    ofs.setField('tf_s', regStr);
    ofs.setField('tf_t', regTuple);

    const refs: ValidatableFieldRefer[] = [
      'tf_s',
      ['tf_t', { minLen: 3 }],
      { name: 'tf_o', title: '完整对象', type: 'Number', minLen: 4 },
    ];
    const dv = useDataValidate({ fields: refs });
    expect(dv.getField('tf_s')?.minLen).toBeUndefined();
    expect(dv.getField('tf_t')?.minLen).toBe(3);
    expect(dv.getField('tf_o')?.minLen).toBe(4);

    const fnDef: FormField & { minLen?: number } = {
      name: 'tf_fn_src',
      title: '函数覆盖',
      type: 'Number',
      minLen: 2,
    };
    ofs.setField('tf_fn_src', fnDef);
    const dvFn = useDataValidate({
      fields: [['tf_fn_src', (f) => ({ ...f, minLen: 6 })]],
    });
    expect(dvFn.getField('tf_fn_src')?.minLen).toBe(6);
  });

  it('useDataValidate doc main example with setField reproduces fixed st and all results', async () => {
    const ofs = useObjFields();
    ofs.setField('demo_name', {
      name: 'demo_name',
      title: '姓名',
      type: 'String',
      required: true,
    });
    ofs.setField('demo_age', { name: 'demo_age', title: '年龄', type: 'Number' });

    const dv = useDataValidate({
      fields: [
        '*demo_name',
        ['demo_age', { minLen: 1, validation: /^[0-9]+$/ }],
      ],
    });
    const rowData = { demo_name: 'Tom', demo_age: 40 };

    const st = await dv.validateChange(
      { demo_age: 40 },
      rowData,
      { checkRequired: true, okAs: 'null' },
    );
    const all = await dv.validateData(rowData, { checkRequired: true });
    expect(st).toEqual({ demo_age: null });
    expect(all).toEqual({});
  });

  it('length-only pass writes no okAs entry while validator OK writes via okAs', async () => {
    const dv = useDataValidate({
      fields: [
        { name: 'lenOnly', type: 'String', title: '仅长度', minLen: 2 },
        { name: 'withRule', type: 'String', title: '带规则', minLen: 2, validation: /^[a-z]+$/ },
      ],
    });
    const row = { lenOnly: 'abcd', withRule: 'abcd' };

    const r1 = await dv.validateChange(row, row, { checkRequired: true, okAs: 'ok' });
    expect(r1).toEqual({ withRule: { type: 'ok' } });
    const r2 = await dv.validateChange(
      { lenOnly: '', withRule: '' },
      row,
      { checkRequired: false, okAs: 'ok' },
    );
    expect(r2).toEqual({});

    const rNull = await dv.validateChange(
      { lenOnly: 'abcd' },
      row,
      { checkRequired: true, okAs: 'null' },
    );
    expect(rNull).toEqual({});

    const dvUndef = useDataValidate({
      fields: [
        {
          name: 'undefRule',
          type: 'String',
          title: '返回undefined',
          validation: async () => undefined,
        },
      ],
    });
    const rUndef = await dvUndef.validateChange(
      { undefRule: 'abcd' },
      { undefRule: 'abcd' },
      { checkRequired: true, okAs: 'ok' },
    );
    expect(rUndef).toEqual({ undefRule: { type: 'ok' } });
  });

  it('nil and empty-string branches obey checkRequired and required with exact okAs results', async () => {
    const dvReq = useDataValidate({
      fields: [{ name: 'age', type: 'Number', title: 'Age', minLen: 1, required: true }],
    });
    const rErr = await dvReq.validateChange({ age: '' }, {}, { checkRequired: true, okAs: 'null' });
    expect(rErr.age).toMatchObject({ type: 'error' });
    expect(await dvReq.validateChange({ age: null }, {}, { okAs: 'null' })).toEqual({});

    const dvOpt = useDataValidate({
      fields: [{ name: 'age', type: 'Number', title: 'Age', minLen: 1 }],
    });
    expect(
      await dvOpt.validateChange({ age: undefined }, {}, { checkRequired: true, okAs: 'ok' }),
    ).toEqual({ age: { type: 'ok' } });

    const dvZeroLen = useDataValidate({
      fields: [{ name: 'age', type: 'String', title: 'Age', minLen: 0, maxLen: 0 }],
    });
    expect(
      await dvZeroLen.validateChange({ age: 'any-length-string-ok' }, {}, { checkRequired: true }),
    ).toEqual({});
  });

  it('validateChange matches delta keys by uniqKey while validateData reads by name', async () => {
    const dv = useDataValidate({
      fields: [{ uniqKey: 'u1', name: 'real_name', type: 'String', title: 'RN', required: true }],
    });
    const r1 = await dv.validateChange({ u1: '' }, { real_name: '' }, { checkRequired: true });
    expect(r1.u1).toMatchObject({ type: 'error' });
    expect(Object.keys(r1)).toEqual(['u1']);
    expect(await dv.validateChange({ real_name: '' }, { real_name: '' }, { checkRequired: true })).toEqual({});
    const r3 = await dv.validateData({ real_name: '' }, { checkRequired: true });
    expect(r3.u1).toMatchObject({ type: 'error' });
    expect(Object.keys(r3)).toEqual(['u1']);
  });

  it('hidden disabled and readonly fields skipped by default and checked with opt-in flags', async () => {
    const dv = useDataValidate({
      fields: [
        { name: 'hF', type: 'String', title: 'H', hidden: true, required: true },
        { name: 'dF', type: 'String', title: 'D', disabled: true, required: true },
        { name: 'roF', type: 'String', title: 'RO', readonly: true, required: true },
      ],
    });
    const emptyRow = { hF: '', dF: '', roF: '' };
    expect(await dv.validateData(emptyRow, { checkRequired: true })).toEqual({});

    const rHidden = await dv.validateData(emptyRow, { checkRequired: true, checkHidden: true });
    expect(Object.keys(rHidden)).toEqual(['hF']);

    const rDisabled = await dv.validateData(emptyRow, {
      checkRequired: true,
      checkDisabled: true,
    });
    expect(Object.keys(rDisabled).sort()).toEqual(['dF', 'roF']);
  });

  it('#dict with registered dict and matching item returns OK and item miss returns VALUE_INVALID', async () => {
    const prev = Dicts.getDict('tf15-user-dict-ok');
    (globalThis as any).__tf15_prev_dicts = {
      ...((globalThis as any).__tf15_prev_dicts ?? {}),
      'tf15-user-dict-ok': prev,
    };
    Dicts.createDict(
      Dicts.makeDictOptions({
        data: [{ value: 'a@b.com', text: 'A' }],
        value: 'value',
        text: 'text',
      }),
      'tf15-user-dict-ok',
    );

    addGlobalValidation('tf15-doc-email', {
      test: /^[^@]+@[^@]+[.][^@]+$/,
      message: '邮箱格式不正确',
    });
    const validate = buildFieldValidatorGroup(['@tf15-doc-email', '#tf15-user-dict-ok'])!;
    const field: AbstractField = { uniqKey: 'email', name: 'email', type: 'String' };
    const data = { email: 'a@b.com' };

    const re = await validate('a@b.com', field, data);
    expect(re).toEqual({ type: 'OK' });
    const miss = await validate('other@b.com', field, { email: 'other@b.com' });
    expect(miss).toMatchObject({ type: 'VALUE_INVALID' });
    expect(miss && typeof miss.message === 'string' && miss.message.includes('out of')).toBe(true);
  });

  it('#missing-dict throws synchronously at compile while unregistered @rule fails by Match at runtime', async () => {
    const thrown = expectThrownSync(() => buildFieldValidatorGroup('#tf15-no-such-dict-xyz'));
    expect(thrown).toBeTruthy();

    const v = buildFieldValidatorGroup('@tf15-unregistered-rule-xyz')!;
    expect(typeof v).toBe('function');
    const field: AbstractField = { uniqKey: 'email', name: 'email', type: 'String' };
    const re = await v('a@b.com', field, {});
    expect(re).toMatchObject({ type: 'VALUE_INVALID' });
  });

  it('useFormFieldChange doc example with named field set works and unregistered set throws', async () => {
    const ofs = useObjFields('FORM_CHANGE_DEMO_TEST');
    ofs.setField('name', { name: 'name', title: '姓名', type: 'String', comType: 'TiInput' });
    ofs.setField('age', { name: 'age', title: '年龄', type: 'Integer', comType: 'TiInputNum' });

    const fc = useFormFieldChange(
      { changeMode: 'all', blockInvalid: true },
      ['*name', ['age', { required: true }]],
      'FORM_CHANGE_DEMO_TEST',
    );

    const rowData = { name: '', age: 20 };
    const errors: import('@site0/tijs').FieldChangeValidateResult[] = [];
    await fc.handleValueChange(
      { uniqKey: 'name', value: '', oldVal: 'Tom' },
      {
        data: rowData,
        emit: (event, payload) => {
          if (event === 'change-validate') {
            errors.push(payload as import('@site0/tijs').FieldChangeValidateResult);
          }
        },
      },
    );

    expect(errors.length).toBe(1);
    expect(errors[0].type).toBe('error');
    expect(errors[0].uniqKey).toBe('name');
    const html = fc.buildErrorMessageAsHtml(errors, rowData);
    expect(html.startsWith('<ol>')).toBe(true);
    expect(html.endsWith('</ol>')).toBe(true);
    expect(html).toContain('姓名');
    expect(html).toContain('<em>');

    useObjFields('TF15_EMPTY_SET');
    expectThrownSync(() => useFormFieldChange({}, ['name'], 'TF15_EMPTY_SET'));
  });

  it('object rule with not:true and custom message plus invalidChars stays intact', async () => {
    const v = buildFieldValidator({
      test: /^[a-z]+$/,
      not: true,
      message: 'NO_LOWER',
      invalidChars: () => ['@'],
    })!;
    expect(await v('123', { uniqKey: 'a', name: 'a', type: 'String' }, {})).toEqual({ type: 'OK' });
    expect(await v('abc', { uniqKey: 'a', name: 'a', type: 'String' }, {})).toEqual({
      type: 'VALUE_INVALID',
      message: 'NO_LOWER',
    });
  });

  it('addGlobalValidation overwrite warns and removeGlobalValidation deletes rule', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    addGlobalValidation('tf15-overwrite-rule', /^first$/);
    addGlobalValidation('tf15-overwrite-rule', /^second$/);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(getGlobalValidation('tf15-overwrite-rule')).toEqual(/^second$/);
    removeGlobalValidation('tf15-overwrite-rule');
    expect(getGlobalValidation('tf15-overwrite-rule')).toBeUndefined();
  });

  it('buildFieldValidatorGroup empty array vs undefined and first error short-circuit', async () => {
    expect(buildFieldValidatorGroup(undefined)).toBeUndefined();
    const emptyV = buildFieldValidatorGroup([])!;
    const field: AbstractField = { uniqKey: 'x', name: 'x', type: 'String' };
    expect(await emptyV('anything', field, {})).toEqual({ type: 'OK' });

    let secondCalled = 0;
    const fnFail1 = () => ({ type: 'VALUE_INVALID' as const, message: 'first' });
    const fnFail2 = () => {
      secondCalled += 1;
      return { type: 'VALUE_INVALID' as const, message: 'second' };
    };
    const group = buildFieldValidatorGroup([fnFail1, fnFail2])!;
    expect(await group('x', field, {})).toEqual({ type: 'VALUE_INVALID', message: 'first' });
    expect(secondCalled).toBe(0);
  });
});
