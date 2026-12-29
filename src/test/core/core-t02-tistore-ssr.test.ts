// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const STORAGE_KEYS = ["sessionStorage", "localStorage"] as const;
let savedDescriptors: Record<
  (typeof STORAGE_KEYS)[number],
  PropertyDescriptor | undefined
> = {
  sessionStorage: undefined,
  localStorage: undefined,
};

function createMemoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    key(index: number) {
      return Array.from(data.keys())[index] ?? null;
    },
    getItem(key: string) {
      return data.has(key) ? data.get(key)! : null;
    },
    setItem(key: string, value: string) {
      data.set(String(key), String(value));
    },
    removeItem(key: string) {
      data.delete(key);
    },
    clear() {
      data.clear();
    },
  };
}

describe("T02-F05 TiStore module evaluation with missing or throwing Storage", () => {
  beforeEach(() => {
    savedDescriptors = {
      sessionStorage: Object.getOwnPropertyDescriptor(globalThis, "sessionStorage"),
      localStorage: Object.getOwnPropertyDescriptor(globalThis, "localStorage"),
    };
    vi.resetModules();
  });

  afterEach(() => {
    for (const key of STORAGE_KEYS) {
      const desc = savedDescriptors[key];
      if (desc) {
        Object.defineProperty(globalThis, key, desc);
      } else {
        Reflect.deleteProperty(globalThis, key);
      }
    }
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  test("undefined global storages: dynamic import resolves, built-in instances throw TypeError on method use, custom Storage works", async () => {
    Object.defineProperty(globalThis, "sessionStorage", {
      configurable: true,
      value: undefined,
    });
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: undefined,
    });
    vi.resetModules();

    const m = await import("../../core/storage/ti-storage");
    expect(typeof m.TiStorage).toBe("function");
    expect(() => m.local.getString("k")).toThrow(TypeError);
    expect(() => m.session.getString("k")).toThrow(TypeError);

    const mem = createMemoryStorage();
    const custom = new m.TiStorage(mem);
    expect(custom.getString("missing", "D")).toBe("D");
    custom.set("hello", "world");
    expect(custom.getString("hello")).toBe("world");
  }, 15000);

  test("sessionStorage getter throwing SecurityError: module import itself rejects", async () => {
    Object.defineProperty(globalThis, "sessionStorage", {
      configurable: true,
      get() {
        throw new DOMException("blocked session", "SecurityError");
      },
    });
    vi.resetModules();

    await expect(import("../../core/storage/ti-storage")).rejects.toThrow();
  }, 15000);

  test("localStorage getter throwing SecurityError with normal sessionStorage: module import rejects", async () => {
    const normalSession = createMemoryStorage();
    Object.defineProperty(globalThis, "sessionStorage", {
      configurable: true,
      value: normalSession,
    });
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        throw new DOMException("blocked local", "SecurityError");
      },
    });
    vi.resetModules();

    await expect(import("../../core/storage/ti-storage")).rejects.toThrow();
  }, 15000);
});
