import { afterEach, describe, expect, it } from "vitest";
import {
  addGlobalValidation,
  buildFieldInvalidChars,
  removeGlobalValidation,
} from "../../lib/_features/validate/use-field-validate";
import { useDataValidate } from "../../lib/_features/validate/use-data-validate";

const RULE_NAME = "test_invalid_chars";

describe("buildFieldInvalidChars", () => {
  afterEach(() => {
    removeGlobalValidation(RULE_NAME);
  });

  it("returns undefined when no rule declares invalidChars", () => {
    expect(buildFieldInvalidChars(/^[A-Z]+$/)).toBeUndefined();
    addGlobalValidation(RULE_NAME, {
      test: /^[A-Z]+$/,
      message: "invalid",
    });
    expect(buildFieldInvalidChars(`@${RULE_NAME}`)).toBeUndefined();
  });

  it("resolves invalidChars from a @global rule", () => {
    addGlobalValidation(RULE_NAME, {
      test: /^[A-Z-]+$/,
      message: "invalid",
      invalidChars: (value: string) =>
        value.split("").filter((c) => !/[A-Z-]/.test(c)),
    });

    const getter = buildFieldInvalidChars(`@${RULE_NAME}`);
    expect(getter).toBeTypeOf("function");
    expect(getter!("A/B.C")).toEqual(["/", "."]);
  });

  it("unions multiple validations and deduplicates chars", () => {
    addGlobalValidation(RULE_NAME, {
      test: /^[A-Z]+$/,
      message: "invalid",
      invalidChars: (value: string) =>
        value.split("").filter((c) => !/[A-Z]/.test(c)),
    });

    const getter = buildFieldInvalidChars([
      `@${RULE_NAME}`,
      {
        test: /^[A-Z\u4e00-\u9fff]+$/,
        message: "invalid",
        invalidChars: (value: string) =>
          value.split("").filter((c) => !/[A-Z\u4e00-\u9fff]/.test(c)),
      },
      /^[A-Z]+$/,
    ]);

    expect(getter).toBeTypeOf("function");
    expect(getter!("A/中.")).toEqual(["/", "中", "."]);
  });

  it("is compiled onto DataValidatableField", () => {
    addGlobalValidation(RULE_NAME, {
      test: /^[A-Z]+$/,
      message: "invalid",
      invalidChars: (value: string) =>
        value.split("").filter((c) => !/[A-Z]/.test(c)),
    });

    const dv = useDataValidate({
      fields: [
        {
          name: "house_bill",
          type: "String",
          title: "House Bill",
          validation: `@${RULE_NAME}`,
        },
      ],
    });

    const fld = dv.getField("house_bill");
    expect(fld).toBeDefined();
    expect(fld?.invalidChars).toBeTypeOf("function");
    expect(fld!.invalidChars!("A/B.C")).toEqual(["/", "."]);
    expect(dv.getField("missing")).toBeUndefined();
  });
});
