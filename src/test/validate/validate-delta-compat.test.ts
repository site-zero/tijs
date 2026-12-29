import { afterEach, describe, expect, it, vi } from 'vitest';
import { useDataValidate, useValidateResults } from '@site0/tijs';
import type { DataValidation } from '@site0/tijs';

describe('useValidateResults validateDelta compatibility', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('legacy validateDelta clears row errors, returns validateChange result and does not write back', async () => {
    const dv = useDataValidate({
      fields: [{ name: 'age', type: 'Number', title: '年龄', minLen: 5 }],
    });
    const vr = useValidateResults({
      getValidation: () => dv,
      getId: (row) => row.id as string | undefined,
    });
    vr.setVarifyField('r1', 'oldField', { type: 'error', text: 'old' });

    const returned = await vr.validateDelta({ id: 'r1', age: 1 }, { age: 1 });
    const snapObj = {
      returned,
      stored: vr.getVarifyResult('r1'),
      hasRowErr: vr.hasVarifyError('r1'),
      hasAnyErr: vr.hasVarifyError(),
    };
    const expected = {
      returned: {
        age: {
          type: 'error',
          text: "Field '年龄' value too short, it should be at least 5 characters",
        },
      },
      stored: {},
      hasRowErr: false,
      hasAnyErr: false,
    };
    expect(snapObj).toEqual(expected);
    expect(snapObj).toMatchInlineSnapshot(`
      {
        "hasAnyErr": false,
        "hasRowErr": false,
        "returned": {
          "age": {
            "text": "Field '年龄' value too short, it should be at least 5 characters",
            "type": "error",
          },
        },
        "stored": {},
      }
    `);
  });

  it('legacy validateDelta merges options after defaults (checkRequired and okAs)', async () => {
    const dv = useDataValidate({
      fields: [
        { name: 'tag', type: 'String', title: '标签', validation: /^[a-z]+$/ },
        { name: 'req', type: 'String', title: '必填', required: true },
      ],
    });
    const vr = useValidateResults({
      getValidation: () => dv,
      getId: (row) => row.id as string | undefined,
    });
    const row = { id: 'r1', tag: 'abc', req: '' };

    expect(await vr.validateDelta(row, { tag: 'abc' })).toEqual({ tag: null });
    expect(await vr.validateDelta(row, { tag: 'abc' }, { okAs: 'ok' })).toEqual({
      tag: { type: 'ok' },
    });
    expect(await vr.validateDelta(row, { req: '' })).toEqual({
      req: { type: 'error', text: "Field '必填' is required" },
    });
    expect(await vr.validateDelta(row, { req: '' }, { checkRequired: false })).toEqual({});
    expect(vr.getVarifyResult('r1')).toEqual({});
  });

  it('legacy validateDelta returns {} without clearing when item empty or getId is nil', async () => {
    const dv = useDataValidate({
      fields: [{ name: 'age', type: 'Number', title: '年龄', minLen: 5 }],
    });
    const vr = useValidateResults({
      getValidation: () => dv,
      getId: (row) => row.id as string | undefined,
    });
    vr.setVarifyField('r1', 'age', { type: 'error', text: 'old' });

    expect(await vr.validateDelta({}, { age: 1 })).toEqual({});
    expect(vr.getVarifyResult('r1')).toEqual({ age: { type: 'error', text: 'old' } });

    const vrNilId = useValidateResults({
      getValidation: () => dv,
      getId: () => null,
    });
    vrNilId.setVarifyField('r1', 'age', { type: 'error', text: 'old' });
    expect(await vrNilId.validateDelta({ id: 'r2', age: 1 }, { age: 1 })).toEqual({});
    expect(vrNilId.getVarifyResult('r1')).toEqual({ age: { type: 'error', text: 'old' } });
  });

  it('legacy validateDelta clears row before returning {} when getValidation is undefined', async () => {
    const vr = useValidateResults({
      getValidation: () => undefined,
      getId: (row) => row.id as string | undefined,
    });
    vr.setVarifyField('r1', 'age', { type: 'error', text: 'old' });

    expect(await vr.validateDelta({ id: 'r1' }, { age: 1 })).toEqual({});
    expect(vr.getVarifyResult('r1')).toEqual({});
  });

  it('legacy and opt-in validateDelta propagate rejection unchanged after clearing row', async () => {
    const sentinel = new Error('tf15-sentinel-reject');
    const fakeDv = {
      validateChange: async () => {
        throw sentinel;
      },
    } as unknown as DataValidation;
    const vrLegacy = useValidateResults({
      getValidation: () => fakeDv,
      getId: (row) => row.id as string | undefined,
    });
    const vrOptIn = useValidateResults({
      getValidation: () => fakeDv,
      getId: (row) => row.id as string | undefined,
    });
    vrLegacy.setVarifyField('r1', 'age', { type: 'error', text: 'old' });
    vrOptIn.setVarifyField('r1', 'age', { type: 'error', text: 'old' });
    const row = { id: 'r1', age: 1 };

    await expect(vrLegacy.validateDelta(row, { age: 1 })).rejects.toBe(sentinel);
    await expect(vrOptIn.validateDelta(row, { age: 1 }, {}, true)).rejects.toBe(sentinel);
    expect(vrLegacy.getVarifyResult('r1')).toEqual({});
    expect(vrOptIn.getVarifyResult('r1')).toEqual({});
  });

  it('opt-in writeBack=true writes new errors into _results and returns same table', async () => {
    const dv = useDataValidate({
      fields: [{ name: 'age', type: 'Number', title: '年龄', minLen: 5 }],
    });
    const vr = useValidateResults({
      getValidation: () => dv,
      getId: (row) => row.id as string | undefined,
    });

    const returned = await vr.validateDelta({ id: 'r1', age: 1 }, { age: 1 }, {}, true);
    expect(vr.getVarifyResult('r1').age).toEqual({
      type: 'error',
      text: "Field '年龄' value too short, it should be at least 5 characters",
    });
    expect(vr.hasVarifyError('r1')).toBe(true);
    expect(vr.hasVarifyError()).toBe(true);
    const snapObj = { returned, stored: vr.getVarifyResult('r1') };
    const expected = {
      returned: {
        age: {
          type: 'error',
          text: "Field '年龄' value too short, it should be at least 5 characters",
        },
      },
      stored: {
        age: {
          type: 'error',
          text: "Field '年龄' value too short, it should be at least 5 characters",
        },
      },
    };
    expect(snapObj).toEqual(expected);
    expect(snapObj).toMatchInlineSnapshot(`
      {
        "returned": {
          "age": {
            "text": "Field '年龄' value too short, it should be at least 5 characters",
            "type": "error",
          },
        },
        "stored": {
          "age": {
            "text": "Field '年龄' value too short, it should be at least 5 characters",
            "type": "error",
          },
        },
      }
    `);

    const retObj = { custom: { type: 'error' as const, text: 'ret' } };
    const validateChangeMock = vi.fn(async () => retObj);
    const fakeDv = { validateChange: validateChangeMock } as unknown as DataValidation;
    const vrRef = useValidateResults({
      getValidation: () => fakeDv,
      getId: (row) => row.id as string | undefined,
    });
    const returnedRef = await vrRef.validateDelta({ id: 'r1', age: 1 }, { age: 1 }, {}, true);
    expect(returnedRef).toBe(retObj);
    expect(validateChangeMock).toHaveBeenCalledTimes(1);
  });

  it('opt-in writeBack=true removes null and ok entries from storage on subsequent passes', async () => {
    const dv = useDataValidate({
      fields: [{ name: 'code', type: 'String', title: '编码', validation: /^[a-z]+$/ }],
    });
    const vr = useValidateResults({
      getValidation: () => dv,
      getId: (row) => row.id as string | undefined,
    });

    await vr.validateDelta({ id: 'r1', code: '123' }, { code: '123' }, {}, true);
    expect(vr.hasVarifyError('r1')).toBe(true);

    const retNull = await vr.validateDelta({ id: 'r1', code: 'abc' }, { code: 'abc' }, {}, true);
    expect(retNull).toEqual({ code: null });
    expect(vr.getVarifyResult('r1')).toEqual({});
    expect(vr.hasVarifyError('r1')).toBe(false);

    const retOk = await vr.validateDelta(
      { id: 'r1', code: 'abc' },
      { code: 'abc' },
      { okAs: 'ok' },
      true,
    );
    expect(retOk).toEqual({ code: { type: 'ok' } });
    expect(vr.getVarifyResult('r1')).toEqual({});
  });

  it('opt-in writeBack=true obeys early-return guards identically to legacy', async () => {
    const dv = useDataValidate({
      fields: [{ name: 'age', type: 'Number', title: '年龄', minLen: 5 }],
    });
    const vr = useValidateResults({
      getValidation: () => dv,
      getId: (row) => row.id as string | undefined,
    });
    vr.setVarifyField('r1', 'age', { type: 'error', text: 'old' });
    expect(await vr.validateDelta({}, { age: 1 }, {}, true)).toEqual({});
    expect(vr.getVarifyResult('r1')).toEqual({ age: { type: 'error', text: 'old' } });

    const vrUndefId = useValidateResults({
      getValidation: () => dv,
      getId: () => undefined,
    });
    vrUndefId.setVarifyField('r1', 'age', { type: 'error', text: 'old' });
    expect(await vrUndefId.validateDelta({ id: 'r1', age: 1 }, { age: 1 }, {}, true)).toEqual({});
    expect(vrUndefId.getVarifyResult('r1')).toEqual({ age: { type: 'error', text: 'old' } });
  });

  it('full validate writes back errors, resolves undefined, and clears clean rows', async () => {
    const dv = useDataValidate({
      fields: [{ name: 'age', type: 'Number', title: '年龄', minLen: 5 }],
    });
    const vr = useValidateResults({
      getValidation: () => dv,
      getId: (row) => row.id as string | undefined,
    });

    const r = await vr.validate({ id: 'r1', age: 1 });
    expect(r).toBeUndefined();
    expect(vr.hasVarifyError('r1')).toBe(true);
    expect(vr.getVarifyResult('r1').age).toMatchObject({ type: 'error' });

    const rClean = await vr.validate({ id: 'r1', age: 123456 });
    expect(rClean).toBeUndefined();
    expect(vr.getVarifyResult('r1')).toEqual({});
    expect(vr.hasVarifyError('r1')).toBe(false);

    expect(await vr.validate(undefined)).toBeUndefined();
  });

  it('getId empty string writes empty-string key row while hasVarifyError treats it as all-rows query', async () => {
    const dv = useDataValidate({
      fields: [{ name: 'age', type: 'Number', title: '年龄', minLen: 5 }],
    });
    const vr = useValidateResults({
      getValidation: () => dv,
      getId: (row) => row.id as string | undefined,
    });

    await vr.validateDelta({ id: '', age: 1 }, { age: 1 }, {}, true);
    expect(vr.getVarifyResult('').age).toMatchObject({ type: 'error' });
    expect(vr.hasVarifyError('')).toBe(true);

    vr.clearVarifyResult('');
    expect(vr.getVarifyResult('')).toEqual({});
    expect(vr.hasVarifyError('')).toBe(false);
  });

  it('updateVarifyResult, assignVarifyResult, setVarifyResult and setVarifyField differ per source', () => {
    const vr = useValidateResults({
      getValidation: () => undefined,
      getId: (row) => row.id as string | undefined,
    });
    vr.setVarifyField('r1', 'keep', { type: 'warn', text: 'keep' });
    vr.setVarifyField('r1', 'del', { type: 'error', text: 'del' });

    vr.updateVarifyResult('r1', {
      del: null,
      okKey: { type: 'ok' },
      add: { type: 'error', text: 'a' },
    });
    expect(vr.getVarifyResult('r1')).toEqual({
      keep: { type: 'warn', text: 'keep' },
      add: { type: 'error', text: 'a' },
    });

    vr.updateVarifyResult('r1', { age: { type: 'error', text: 'nested' } }, 'grp');
    expect(vr.getVarifyResult('r1')['grp.age']).toEqual({ type: 'error', text: 'nested' });

    vr.assignVarifyResult('r1', {
      okMerged: { type: 'ok' },
      extra: { type: 'warn', text: 'w' },
    });
    expect(vr.getVarifyResult('r1').keep).toEqual({ type: 'warn', text: 'keep' });
    expect(vr.getVarifyResult('r1').okMerged).toEqual({ type: 'ok' });

    vr.setVarifyResult('r1', { only: { type: 'error', text: 'only' } });
    expect(vr.getVarifyResult('r1')).toEqual({ only: { type: 'error', text: 'only' } });

    vr.setVarifyField('r1', 'only', { type: 'ok' });
    expect(vr.getVarifyResult('r1')).toEqual({});
  });

  it('legacy validateDelta default behavior matches committed inline snapshot', async () => {
    const dv = useDataValidate({
      fields: [
        { name: 'age', type: 'Number', title: '年龄', minLen: 5 },
        { name: 'code', type: 'String', title: '编码', minLen: 3 },
      ],
    });
    const vr = useValidateResults({
      getValidation: () => dv,
      getId: (row) => row.id as string | undefined,
    });
    vr.setVarifyField('r1', 'age', { type: 'error', text: 'old-age' });
    vr.setVarifyField('r1', 'code', { type: 'error', text: 'old-code' });

    const returned = await vr.validateDelta(
      { id: 'r1', age: 1, code: 'abcd' },
      { age: 1 },
    );
    const snapObj = {
      returned,
      rowResult: vr.getVarifyResult('r1'),
      hasRowErr: vr.hasVarifyError('r1'),
      hasAnyErr: vr.hasVarifyError(),
    };
    const expected = {
      returned: {
        age: {
          type: 'error',
          text: "Field '年龄' value too short, it should be at least 5 characters",
        },
      },
      rowResult: {},
      hasRowErr: false,
      hasAnyErr: false,
    };
    expect(snapObj).toEqual(expected);
    expect(snapObj).toMatchInlineSnapshot(`
      {
        "hasAnyErr": false,
        "hasRowErr": false,
        "returned": {
          "age": {
            "text": "Field '年龄' value too short, it should be at least 5 characters",
            "type": "error",
          },
        },
        "rowResult": {},
      }
    `);
  });
});
