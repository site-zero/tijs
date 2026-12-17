import { describe, expect, it } from "vitest";
import { useAsyncFire } from "../../lib/action/actionbar/support/use-async-fire";

describe("useAsyncFire", () => {
  it("resets the running state after an async action rejects", async () => {
    let calls = 0;
    const fire = useAsyncFire({
      fn: async () => {
        calls++;
        throw new Error("boom");
      },
      logName: "test-action",
    });

    await expect(fire()).rejects.toThrow("boom");
    await expect(fire()).rejects.toThrow("boom");
    expect(calls).toBe(2);
  });

  it("resets the running state after a synchronous throw", async () => {
    let calls = 0;
    const fire = useAsyncFire({
      fn: () => {
        calls++;
        throw new Error("sync-boom");
      },
    });

    await expect(fire()).rejects.toThrow("sync-boom");
    await expect(fire()).rejects.toThrow("sync-boom");
    expect(calls).toBe(2);
  });

  it("still ignores a second call while the action is running", async () => {
    let release!: () => void;
    let calls = 0;
    const fire = useAsyncFire({
      fn: () => {
        calls++;
        return new Promise<void>((resolve) => {
          release = resolve;
        });
      },
    });

    const first = fire();
    await fire();
    expect(calls).toBe(1);
    release();
    await first;
    const second = fire();
    expect(calls).toBe(2);
    release();
    await second;
  });
});
