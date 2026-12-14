import { createCache } from "./cache";

describe("createCache", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("returns the cached value without calling the loader again", async () => {
    const cache = createCache({ ttlMs: 1000 });
    const load = jest.fn().mockResolvedValue("pasta");

    await expect(cache.get("key", load)).resolves.toBe("pasta");
    await expect(cache.get("key", load)).resolves.toBe("pasta");

    expect(load).toHaveBeenCalledTimes(1);
  });

  it("shares one in-flight request between concurrent callers", async () => {
    const cache = createCache({ ttlMs: 1000 });
    const load = jest.fn().mockResolvedValue("pasta");

    const [first, second] = await Promise.all([
      cache.get("key", load),
      cache.get("key", load),
    ]);

    expect(first).toBe("pasta");
    expect(second).toBe("pasta");
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("reloads once the entry has expired", async () => {
    const cache = createCache({ ttlMs: 1000 });
    const load = jest
      .fn()
      .mockResolvedValueOnce("old")
      .mockResolvedValueOnce("new");

    await cache.get("key", load);
    jest.advanceTimersByTime(999);
    await expect(cache.get("key", load)).resolves.toBe("old");

    jest.advanceTimersByTime(1);
    await expect(cache.get("key", load)).resolves.toBe("new");
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("lets a single call override the default ttl", async () => {
    const cache = createCache({ ttlMs: 1000 });
    const load = jest.fn().mockResolvedValue("value");

    await cache.get("key", load, 5000);
    jest.advanceTimersByTime(4000);
    await cache.get("key", load, 5000);

    expect(load).toHaveBeenCalledTimes(1);
  });

  it("does not cache failed loads", async () => {
    const cache = createCache({ ttlMs: 1000 });
    const load = jest
      .fn()
      .mockRejectedValueOnce(new Error("network down"))
      .mockResolvedValueOnce("recovered");

    await expect(cache.get("key", load)).rejects.toThrow("network down");
    expect(cache.size).toBe(0);

    await expect(cache.get("key", load)).resolves.toBe("recovered");
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("keeps a newer entry when a replaced request fails late", async () => {
    const cache = createCache({ ttlMs: 1000 });
    let failStale!: (error: Error) => void;
    const stale = new Promise<string>((_, reject) => (failStale = reject));

    const staleRequest = cache.get("key", () => stale);
    cache.invalidate("key");
    await cache.get("key", () => Promise.resolve("fresh"));

    failStale(new Error("timed out"));
    await expect(staleRequest).rejects.toThrow("timed out");

    await expect(
      cache.get("key", () => Promise.resolve("unused")),
    ).resolves.toBe("fresh");
  });

  it("evicts the least recently used entry when full", async () => {
    const cache = createCache({ ttlMs: 1000, maxEntries: 2 });
    const load = jest.fn((value: string) => Promise.resolve(value));

    await cache.get("a", () => load("a"));
    await cache.get("b", () => load("b"));
    // Reading "a" makes "b" the least recently used.
    await cache.get("a", () => load("a"));
    await cache.get("c", () => load("c"));

    expect(cache.size).toBe(2);
    await cache.get("a", () => load("a"));
    await cache.get("b", () => load("b"));

    expect(load.mock.calls.map(([value]) => value)).toEqual([
      "a",
      "b",
      "c",
      "b",
    ]);
  });

  it("supports invalidating a single key or clearing everything", async () => {
    const cache = createCache({ ttlMs: 1000 });
    const load = jest.fn().mockResolvedValue("value");

    await cache.get("a", load);
    await cache.get("b", load);

    cache.invalidate("a");
    expect(cache.size).toBe(1);

    cache.clear();
    expect(cache.size).toBe(0);

    await cache.get("a", load);
    expect(load).toHaveBeenCalledTimes(3);
  });
});
