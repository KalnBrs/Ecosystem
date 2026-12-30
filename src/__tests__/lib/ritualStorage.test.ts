/**
 * ritualStorage tests
 *
 * Verifies localStorage read/write/validation for persisted ritual markers.
 * Jest runs in node env, so localStorage is mocked in-memory.
 */

import { readRitualStorage, writeRitualStorage, ritualStorageKey } from "@/lib/ritualStorage";

const today = "2026-12-22";
const yesterday = "2026-12-21";
const userId = "user-1";

function createLocalStorageMock() {
  const store = new Map<string, string>();

  return {
    getItem: jest.fn((key: string) => store.get(key) ?? null),
    setItem: jest.fn((key: string, value: string) => {
      store.set(key, value);
    }),
    removeItem: jest.fn((key: string) => {
      store.delete(key);
    }),
    clear: jest.fn(() => {
      store.clear();
    }),
  };
}

describe("ritualStorage", () => {
  let localStorageMock: ReturnType<typeof createLocalStorageMock>;

  beforeEach(() => {
    localStorageMock = createLocalStorageMock();
    Object.defineProperty(globalThis, "localStorage", {
      value: localStorageMock,
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("builds a versioned per-user key", () => {
    expect(ritualStorageKey(userId)).toBe("ecosystem:ritual:v1:user-1");
  });

  it("returns undefined when user id is missing", () => {
    expect(readRitualStorage(null, today)).toBeUndefined();
    expect(readRitualStorage(undefined, today)).toBeUndefined();
    expect(readRitualStorage("", today)).toBeUndefined();
  });

  it("returns undefined when there is no stored value", () => {
    expect(readRitualStorage(userId, today)).toBeUndefined();
  });

  it("returns undefined for malformed json", () => {
    localStorageMock.setItem(ritualStorageKey(userId), "{not json");

    expect(readRitualStorage(userId, today)).toBeUndefined();
  });

  it("returns undefined for wrong version or shape", () => {
    const key = ritualStorageKey(userId);
    localStorageMock.setItem(
      key,
      JSON.stringify({ version: 2, picksLockedForDate: today, lastResetDate: today })
    );
    expect(readRitualStorage(userId, today)).toBeUndefined();

    localStorageMock.setItem(key, JSON.stringify({ version: 1, picksLockedForDate: 123 }));
    expect(readRitualStorage(userId, today)).toBeUndefined();
  });

  it("ignores stale dates", () => {
    localStorageMock.setItem(
      ritualStorageKey(userId),
      JSON.stringify({
        version: 1,
        picksLockedForDate: yesterday,
        lastResetDate: yesterday,
      })
    );

    expect(readRitualStorage(userId, today)).toBeUndefined();
  });

  it("hydrates morning 3 lock only when the stored date matches today", () => {
    localStorageMock.setItem(
      ritualStorageKey(userId),
      JSON.stringify({
        version: 1,
        picksLockedForDate: today,
        lastResetDate: yesterday,
      })
    );

    expect(readRitualStorage(userId, today)).toEqual({
      morning3: {
        picksLockedForDate: today,
        pickedTaskIds: [],
        selectionComplete: false,
        locked: true,
      },
      dailyReset: {
        isActive: false,
        pendingTaskIds: [],
        lastResetDate: null,
        activeDate: null,
      },
    });
  });

  it("hydrates daily reset completion only when the stored date matches today", () => {
    localStorageMock.setItem(
      ritualStorageKey(userId),
      JSON.stringify({
        version: 1,
        picksLockedForDate: yesterday,
        lastResetDate: today,
      })
    );

    expect(readRitualStorage(userId, today)).toEqual({
      morning3: {
        picksLockedForDate: null,
        pickedTaskIds: [],
        selectionComplete: false,
        locked: false,
      },
      dailyReset: {
        isActive: false,
        pendingTaskIds: [],
        lastResetDate: today,
        activeDate: null,
      },
    });
  });

  it("keeps both markers when both match today", () => {
    localStorageMock.setItem(
      ritualStorageKey(userId),
      JSON.stringify({
        version: 1,
        picksLockedForDate: today,
        lastResetDate: today,
      })
    );

    expect(readRitualStorage(userId, today)).toEqual({
      morning3: {
        picksLockedForDate: today,
        pickedTaskIds: [],
        selectionComplete: false,
        locked: true,
      },
      dailyReset: {
        isActive: false,
        pendingTaskIds: [],
        lastResetDate: today,
        activeDate: null,
      },
    });
  });

  it("writes only ritual markers", () => {
    writeRitualStorage(userId, {
      morning3: {
        picksLockedForDate: today,
        pickedTaskIds: ["t1"],
        selectionComplete: false,
        locked: true,
      },
      dailyReset: {
        isActive: true,
        pendingTaskIds: ["t2"],
        lastResetDate: null,
        activeDate: today,
      },
    });

    expect(localStorageMock.setItem).toHaveBeenCalledWith(
      "ecosystem:ritual:v1:user-1",
      JSON.stringify({
        version: 1,
        picksLockedForDate: today,
        lastResetDate: null,
      })
    );
  });

  it("skips writes when user id is missing", () => {
    writeRitualStorage(null, {
      morning3: {
        picksLockedForDate: today,
        pickedTaskIds: [],
        selectionComplete: false,
        locked: true,
      },
      dailyReset: {
        isActive: false,
        pendingTaskIds: [],
        lastResetDate: today,
        activeDate: null,
      },
    });

    expect(localStorageMock.setItem).not.toHaveBeenCalled();
  });

  it("swallows storage errors", () => {
    localStorageMock.getItem.mockImplementation(() => {
      throw new Error("blocked");
    });
    localStorageMock.setItem.mockImplementation(() => {
      throw new Error("blocked");
    });

    expect(() => readRitualStorage(userId, today)).not.toThrow();
    expect(readRitualStorage(userId, today)).toBeUndefined();

    expect(() =>
      writeRitualStorage(userId, {
        morning3: {
          picksLockedForDate: today,
          pickedTaskIds: [],
          selectionComplete: false,
          locked: true,
        },
        dailyReset: {
          isActive: false,
          pendingTaskIds: [],
          lastResetDate: today,
          activeDate: null,
        },
      })
    ).not.toThrow();
  });
});
