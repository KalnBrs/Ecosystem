/**
 * store tests
 *
 * Verifies the Redux store shape after the migration of server state
 * (nodes) to TanStack Query. Redux now only owns local/UI state.
 */

import { makeStore } from "@/store/store";

describe("makeStore", () => {
  it("creates a store with exactly the auth, focus, morning3, and dailyReset reducers", () => {
    const store = makeStore();

    expect(Object.keys(store.getState()).sort()).toEqual([
      "auth",
      "dailyReset",
      "focus",
      "morning3",
    ]);
  });

  it("does not include a nodes reducer (server state now lives in TanStack Query)", () => {
    const store = makeStore();

    expect(store.getState()).not.toHaveProperty("nodes");
  });

  it("initializes auth state", () => {
    const store = makeStore();

    expect(store.getState().auth).toEqual({
      status: "idle",
      user: null,
      error: null,
      initialized: false,
    });
  });

  it("initializes focus state", () => {
    const store = makeStore();

    expect(store.getState().focus).toEqual({
      activeTaskId: null,
      mode: null,
      timerDurationMinutes: null,
      startedAt: null,
      elapsedSeconds: 0,
      isRunning: false,
    });
  });

  it("initializes morning3 state", () => {
    const store = makeStore();

    expect(store.getState().morning3).toEqual({
      picksLockedForDate: null,
      pickedTaskIds: [],
      selectionComplete: false,
      locked: false,
    });
  });

  it("initializes dailyReset state", () => {
    const store = makeStore();

    expect(store.getState().dailyReset).toEqual({
      isActive: false,
      pendingTaskIds: [],
      lastResetDate: null,
      activeDate: null,
    });
  });

  it("hydrates ritual state from preloaded state", () => {
    const store = makeStore({
      morning3: {
        picksLockedForDate: "2026-12-22",
        pickedTaskIds: [],
        selectionComplete: false,
        locked: true,
      },
      dailyReset: {
        isActive: false,
        pendingTaskIds: [],
        lastResetDate: "2026-12-22",
        activeDate: null,
      },
    });

    expect(store.getState().morning3).toEqual({
      picksLockedForDate: "2026-12-22",
      pickedTaskIds: [],
      selectionComplete: false,
      locked: true,
    });
    expect(store.getState().dailyReset).toEqual({
      isActive: false,
      pendingTaskIds: [],
      lastResetDate: "2026-12-22",
      activeDate: null,
    });
    expect(store.getState().auth).toEqual({
      status: "idle",
      user: null,
      error: null,
      initialized: false,
    });
    expect(store.getState().focus.activeTaskId).toBeNull();
  });

  it("hydrates ritual state read from localStorage", () => {
    const storeData = new Map<string, string>([
      [
        "ecosystem:ritual:v1:user-1",
        JSON.stringify({
          version: 1,
          picksLockedForDate: "2026-12-22",
          lastResetDate: "2026-12-22",
        }),
      ],
    ]);

    const localStorageMock = {
      getItem: jest.fn((key: string) => storeData.get(key) ?? null),
      setItem: jest.fn(),
      removeItem: jest.fn(),
      clear: jest.fn(),
    };

    Object.defineProperty(globalThis, "localStorage", {
      value: localStorageMock,
      configurable: true,
      writable: true,
    });

    const { readRitualStorage } = jest.requireActual<typeof import("@/lib/ritualStorage")>("@/lib/ritualStorage");
    const preloadedState = readRitualStorage("user-1", "2026-12-22");
    const store = makeStore(preloadedState);

    expect(store.getState().morning3.locked).toBe(true);
    expect(store.getState().morning3.picksLockedForDate).toBe("2026-12-22");
    expect(store.getState().dailyReset.lastResetDate).toBe("2026-12-22");
    expect(store.getState().focus.isRunning).toBe(false);
  });
});
