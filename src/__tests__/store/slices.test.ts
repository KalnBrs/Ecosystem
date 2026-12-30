/**
 * Slice reducer tests
 *
 * The auth/focus/dailyReset slices currently define no reducers, so those
 * verify the initial state and that unknown actions leave state untouched.
 * The morning3 slice has reducers, so those tests cover the full selection,
 * lock, and daily-rollover behavior.
 */

import authReducer, { authSlice } from "@/store/slices/authSlice";
import focusReducer, { focusSlice } from "@/store/slices/focusSlice";
import morning3Reducer, {
  MAX_MORNING3_PICKS,
  morning3Slice,
  togglePick,
  lockPicksForToday,
  syncForToday,
  completedTodaysSelections,
  unlock,
  clearPicked,
  reset,
  type MorningState,
} from "@/store/slices/morning3Slice";
import {
  selectMorning3,
  selectPickedTaskIds,
  selectPicksLockedForDate,
  selectMorning3SelectionComplete,
  selectIsLocked,
  selectIsMorning3Locked,
  selectNeedsMorning3,
} from "@/store/slices/morning3Selectors";
import type { RootState } from "@/store/store";
import dailyResetReducer, {
  dailyResetSlice,
  startDailyReset,
  resolveCurrent,
  skipCurrent,
  completeDailyReset,
  resetDailyReset,
  type DailyResetState,
} from "@/store/slices/dailyResetSlice";
import {
  selectDailyReset,
  selectIsDailyResetActive,
  selectDailyResetPendingTaskIds,
  selectDailyResetCurrentTaskId,
  selectDailyResetLastDate,
  selectNeedsDailyReset,
  selectDailyResetProgress,
} from "@/store/slices/dailyResetSelectors";

const unknownAction = { type: "unknown/action" };
const today = "2026-12-11";
const yesterday = "2026-12-10";

const rootState = (morning3: MorningState) => ({ morning3 } as RootState);
const dailyResetRootState = (dailyReset: DailyResetState) =>
  ({ dailyReset } as RootState);

describe("authSlice", () => {
  it("has the expected name", () => {
    expect(authSlice.name).toBe("auth");
  });

  it("returns the initial state", () => {
    expect(authReducer(undefined, unknownAction)).toEqual({
      status: "idle",
      user: null,
      error: null,
      initialized: false,
    });
  });

  it("ignores unknown actions", () => {
    const state = {
      status: "authenticated" as const,
      user: { id: "u1", email: "a@b.com", name: "A" },
      error: null,
      initialized: true,
    };
    expect(authReducer(state, unknownAction)).toBe(state);
  });
});

describe("focusSlice", () => {
  it("has the expected name", () => {
    expect(focusSlice.name).toBe("focus");
  });

  it("returns the initial state", () => {
    expect(focusReducer(undefined, unknownAction)).toEqual({
      activeTaskId: null,
      mode: null,
      timerDurationMinutes: null,
      startedAt: null,
      elapsedSeconds: 0,
      isRunning: false,
    });
  });

  it("ignores unknown actions", () => {
    const state = {
      activeTaskId: "t1" as string | null,
      mode: "countdown" as const,
      timerDurationMinutes: 25 as number | null,
      startedAt: "2026-01-01T00:00:00.000Z" as string | null,
      elapsedSeconds: 10,
      isRunning: true,
    };
    expect(focusReducer(state, unknownAction)).toBe(state);
  });
});

describe("morning3Slice", () => {
  it("has the expected name", () => {
    expect(morning3Slice.name).toBe("morning3");
  });

  it("returns the initial state", () => {
    expect(morning3Reducer(undefined, unknownAction)).toEqual({
      picksLockedForDate: null,
      pickedTaskIds: [],
      selectionComplete: false,
      locked: false,
    });
  });

  it("ignores unknown actions", () => {
    const state: MorningState = {
      picksLockedForDate: today,
      pickedTaskIds: ["a", "b", "c"],
      selectionComplete: false,
      locked: true,
    };
    expect(morning3Reducer(state, unknownAction)).toBe(state);
  });

  it("picks tasks without locking until the third pick", () => {
    const state = morning3Reducer(
      undefined,
      togglePick({ nodeID: "a", today })
    );

    expect(state.pickedTaskIds).toEqual(["a"]);
    expect(state.picksLockedForDate).toBeNull();
    expect(state.locked).toBe(false);
  });

  it("locks the picks when the third task is picked", () => {
    let state = morning3Reducer(undefined, togglePick({ nodeID: "a", today }));
    state = morning3Reducer(state, togglePick({ nodeID: "b", today }));
    state = morning3Reducer(state, togglePick({ nodeID: "c", today }));

    expect(state.pickedTaskIds).toEqual(["a", "b", "c"]);
    expect(state.picksLockedForDate).toBe(today);
    expect(state.locked).toBe(true);
  });

  it("removes a picked task", () => {
    const state: MorningState = {
      picksLockedForDate: null,
      pickedTaskIds: ["a", "b"],
      selectionComplete: false,
      locked: false,
    };

    expect(
      morning3Reducer(state, togglePick({ nodeID: "a", today })).pickedTaskIds
    ).toEqual(["b"]);
  });

  it("ignores pick changes while locked for today", () => {
    const state: MorningState = {
      picksLockedForDate: today,
      pickedTaskIds: ["a", "b", "c"],
      selectionComplete: false,
      locked: true,
    };

    expect(morning3Reducer(state, togglePick({ nodeID: "d", today }))).toBe(
      state
    );
    expect(morning3Reducer(state, togglePick({ nodeID: "a", today }))).toBe(
      state
    );
  });

  it(`refuses more than ${MAX_MORNING3_PICKS} picks`, () => {
    const state: MorningState = {
      picksLockedForDate: null,
      pickedTaskIds: ["a", "b", "c"],
      selectionComplete: false,
      locked: false,
    };

    expect(
      morning3Reducer(state, togglePick({ nodeID: "d", today })).pickedTaskIds
    ).toEqual(["a", "b", "c"]);
  });

  it("clears yesterday's picks before a new selection", () => {
    const state: MorningState = {
      picksLockedForDate: yesterday,
      pickedTaskIds: ["old-a", "old-b", "old-c"],
      selectionComplete: false,
      locked: true,
    };

    const next = morning3Reducer(state, togglePick({ nodeID: "a", today }));

    expect(next.pickedTaskIds).toEqual(["a"]);
    expect(next.picksLockedForDate).toBeNull();
    expect(next.locked).toBe(false);
  });

  it("clears the completed selection when a new pick starts", () => {
    const state: MorningState = {
      picksLockedForDate: null,
      pickedTaskIds: [],
      selectionComplete: true,
      locked: false,
    };

    expect(
      morning3Reducer(state, togglePick({ nodeID: "a", today })).selectionComplete
    ).toBe(false);
  });

  it("locks one to three picks for today", () => {
    const state: MorningState = {
      picksLockedForDate: null,
      pickedTaskIds: ["a"],
      selectionComplete: false,
      locked: false,
    };

    const next = morning3Reducer(state, lockPicksForToday({ today }));

    expect(next.picksLockedForDate).toBe(today);
    expect(next.locked).toBe(true);
  });

  it("refuses to lock an empty selection", () => {
    const state: MorningState = {
      picksLockedForDate: null,
      pickedTaskIds: [],
      selectionComplete: false,
      locked: false,
    };

    expect(morning3Reducer(state, lockPicksForToday({ today }))).toBe(state);
  });

  it(`refuses to lock more than ${MAX_MORNING3_PICKS} picks`, () => {
    const state: MorningState = {
      picksLockedForDate: null,
      pickedTaskIds: ["a", "b", "c", "d"],
      selectionComplete: false,
      locked: false,
    };

    expect(morning3Reducer(state, lockPicksForToday({ today }))).toBe(state);
  });

  it("unlocks a lock from an earlier day", () => {
    const state: MorningState = {
      picksLockedForDate: yesterday,
      pickedTaskIds: ["a", "b", "c"],
      selectionComplete: false,
      locked: true,
    };

    expect(morning3Reducer(state, syncForToday({ today }))).toEqual({
      picksLockedForDate: null,
      pickedTaskIds: [],
      selectionComplete: false,
      locked: false,
    });
  });

  it("keeps a lock for today", () => {
    const state: MorningState = {
      picksLockedForDate: today,
      pickedTaskIds: ["a", "b", "c"],
      selectionComplete: false,
      locked: true,
    };

    expect(morning3Reducer(state, syncForToday({ today }))).toBe(state);
    expect(
      morning3Reducer(
        { ...state, locked: false, picksLockedForDate: null },
        syncForToday({ today })
      )
    ).toEqual({ ...state, locked: false, picksLockedForDate: null });
  });

  it("marks the day complete and clears the lock", () => {
    const state: MorningState = {
      picksLockedForDate: today,
      pickedTaskIds: ["a", "b", "c"],
      selectionComplete: false,
      locked: true,
    };

    expect(morning3Reducer(state, completedTodaysSelections())).toEqual({
      picksLockedForDate: null,
      pickedTaskIds: [],
      selectionComplete: true,
      locked: false,
    });
  });

  it("unlocks without clearing the picks", () => {
    const state: MorningState = {
      picksLockedForDate: today,
      pickedTaskIds: ["a", "b"],
      selectionComplete: false,
      locked: true,
    };

    const next = morning3Reducer(state, unlock());

    expect(next.picksLockedForDate).toBeNull();
    expect(next.locked).toBe(false);
    expect(next.pickedTaskIds).toEqual(["a", "b"]);
  });

  it("clears the picked task IDs", () => {
    const state: MorningState = {
      picksLockedForDate: null,
      pickedTaskIds: ["a", "b"],
      selectionComplete: false,
      locked: false,
    };

    expect(morning3Reducer(state, clearPicked()).pickedTaskIds).toEqual([]);
  });

  it("resets to the initial state", () => {
    const state: MorningState = {
      picksLockedForDate: today,
      pickedTaskIds: ["a", "b", "c"],
      selectionComplete: true,
      locked: true,
    };

    expect(morning3Reducer(state, reset())).toEqual(morning3Reducer(undefined, unknownAction));
  });

  it("selects Morning 3 state and its fields from the root state", () => {
    const morning3: MorningState = {
      picksLockedForDate: today,
      pickedTaskIds: ["a", "b"],
      selectionComplete: true,
      locked: true,
    };
    const state = rootState(morning3);

    expect(selectMorning3(state)).toBe(morning3);
    expect(selectPickedTaskIds(state)).toEqual(["a", "b"]);
    expect(selectPicksLockedForDate(state)).toBe(today);
    expect(selectMorning3SelectionComplete(state)).toBe(true);
    expect(selectIsLocked(state)).toBe(true);
  });

  it("reports a lock only for today", () => {
    const locked: MorningState = {
      picksLockedForDate: today,
      pickedTaskIds: ["a", "b", "c"],
      selectionComplete: false,
      locked: true,
    };

    expect(selectIsMorning3Locked(rootState(locked), today)).toBe(true);
    expect(selectIsMorning3Locked(rootState(locked), yesterday)).toBe(false);
    expect(selectNeedsMorning3(rootState(locked), today)).toBe(false);
    expect(selectNeedsMorning3(rootState(locked), yesterday)).toBe(true);
  });

  it("needs Morning 3 when the picks are stale or unlocked", () => {
    expect(
      selectNeedsMorning3(
        rootState({
          picksLockedForDate: null,
          pickedTaskIds: [],
          selectionComplete: false,
          locked: false,
        }),
        today
      )
    ).toBe(true);

    expect(
      selectNeedsMorning3(
        rootState({
          picksLockedForDate: yesterday,
          pickedTaskIds: ["a", "b", "c"],
          selectionComplete: false,
          locked: true,
        }),
        today
      )
    ).toBe(true);
  });
});

describe("dailyResetSlice", () => {
  it("has the expected name", () => {
    expect(dailyResetSlice.name).toBe("dailyReset");
  });

  it("returns the initial state", () => {
    expect(dailyResetReducer(undefined, unknownAction)).toEqual({
      isActive: false,
      pendingTaskIds: [],
      lastResetDate: null,
      activeDate: null,
    });
  });

  it("ignores unknown actions", () => {
    const state = {
      isActive: true,
      pendingTaskIds: ["a"],
      lastResetDate: "2026-01-01",
      activeDate: "2026-01-01",
    };
    expect(dailyResetReducer(state, unknownAction)).toBe(state);
  });

  it("starts a reset and seeds the overdue queue", () => {
    const next = dailyResetReducer(
      undefined,
      startDailyReset({ today, overdueTaskIds: ["t1", "t2", "t3"] })
    );

    expect(next).toEqual({
      isActive: true,
      pendingTaskIds: ["t1", "t2", "t3"],
      lastResetDate: null,
      activeDate: today,
    });
  });

  it("copies overdue ids on start", () => {
    const overdueTaskIds = ["t1", "t2"];
    const next = dailyResetReducer(
      undefined,
      startDailyReset({ today, overdueTaskIds })
    );

    overdueTaskIds.push("t3");

    expect(next.pendingTaskIds).toEqual(["t1", "t2"]);
  });

  it("does not start when already done today or already active for today", () => {
    const doneToday: DailyResetState = {
      isActive: false,
      pendingTaskIds: [],
      lastResetDate: today,
      activeDate: null,
    };
    const active: DailyResetState = {
      isActive: true,
      pendingTaskIds: ["t1"],
      lastResetDate: null,
      activeDate: today,
    };

    expect(
      dailyResetReducer(doneToday, startDailyReset({ today, overdueTaskIds: ["t2"] }))
    ).toBe(doneToday);
    expect(
      dailyResetReducer(active, startDailyReset({ today, overdueTaskIds: ["t2"] }))
    ).toBe(active);
  });

  it("restarts a stale active queue from a previous day", () => {
    const stale: DailyResetState = {
      isActive: true,
      pendingTaskIds: ["old-1", "old-2"],
      lastResetDate: null,
      activeDate: yesterday,
    };

    expect(dailyResetReducer(stale, startDailyReset({ today, overdueTaskIds: ["new-1"] }))).toEqual({
      isActive: true,
      pendingTaskIds: ["new-1"],
      lastResetDate: null,
      activeDate: today,
    });
  });

  it("clears a stale active queue and auto-completes when no tasks are overdue today", () => {
    const stale: DailyResetState = {
      isActive: true,
      pendingTaskIds: ["old-1"],
      lastResetDate: null,
      activeDate: yesterday,
    };

    expect(dailyResetReducer(stale, startDailyReset({ today, overdueTaskIds: [] }))).toEqual({
      isActive: false,
      pendingTaskIds: [],
      lastResetDate: today,
      activeDate: null,
    });
  });

  it("auto-completes start when there are no overdue tasks", () => {
    expect(
      dailyResetReducer(undefined, startDailyReset({ today, overdueTaskIds: [] }))
    ).toEqual({
      isActive: false,
      pendingTaskIds: [],
      lastResetDate: today,
      activeDate: null,
    });
  });

  it("resolves current by removing it so the next item slides into index", () => {
    const state: DailyResetState = {
      isActive: true,
      pendingTaskIds: ["t1", "t2", "t3"],
      lastResetDate: null,
      activeDate: today,
    };

    expect(dailyResetReducer(state, resolveCurrent({ today }))).toEqual({
      isActive: true,
      pendingTaskIds: ["t2", "t3"],
      lastResetDate: null,
      activeDate: today,
    });
  });

  it("auto-completes when resolving the last remaining task", () => {
    const state: DailyResetState = {
      isActive: true,
      pendingTaskIds: ["t1"],
      lastResetDate: null,
      activeDate: today,
    };

    expect(dailyResetReducer(state, resolveCurrent({ today }))).toEqual({
      isActive: false,
      pendingTaskIds: [],
      lastResetDate: today,
      activeDate: null,
    });
  });

  it("moves skipped current task to the end and keeps index unchanged", () => {
    const state: DailyResetState = {
      isActive: true,
      pendingTaskIds: ["t1", "t2", "t3"],
      lastResetDate: null,
      activeDate: today,
    };

    expect(dailyResetReducer(state, skipCurrent())).toEqual({
      isActive: true,
      pendingTaskIds: ["t2", "t3", "t1"],
      lastResetDate: null,
      activeDate: today,
    });
  });

  it("does not change state when skipping a single-item or inactive queue", () => {
    const single: DailyResetState = {
      isActive: true,
      pendingTaskIds: ["t1"],
      lastResetDate: null,
      activeDate: today,
    };
    const inactive: DailyResetState = {
      isActive: false,
      pendingTaskIds: ["t1", "t2"],
      lastResetDate: null,
      activeDate: null,
    };

    expect(dailyResetReducer(single, skipCurrent())).toBe(single);
    expect(dailyResetReducer(inactive, skipCurrent())).toBe(inactive);
  });

  it("completes the reset and clears queue", () => {
    const state: DailyResetState = {
      isActive: true,
      pendingTaskIds: ["t1", "t2"],
      lastResetDate: null,
      activeDate: today,
    };

    expect(dailyResetReducer(state, completeDailyReset({ today }))).toEqual({
      isActive: false,
      pendingTaskIds: [],
      lastResetDate: today,
      activeDate: null,
    });
  });

  it("resets to initial state", () => {
    const state: DailyResetState = {
      isActive: true,
      pendingTaskIds: ["t1", "t2"],
      lastResetDate: yesterday,
      activeDate: yesterday,
    };

    expect(dailyResetReducer(state, resetDailyReset())).toEqual(
      dailyResetReducer(undefined, unknownAction)
    );
  });

  it("selects daily reset state and derived values", () => {
    const dailyReset: DailyResetState = {
      isActive: true,
      pendingTaskIds: ["t1", "t2", "t3"],
      lastResetDate: null,
      activeDate: today,
    };
    const state = dailyResetRootState(dailyReset);

    expect(selectDailyReset(state)).toBe(dailyReset);
    expect(selectIsDailyResetActive(state)).toBe(true);
    expect(selectDailyResetPendingTaskIds(state)).toEqual(["t1", "t2", "t3"]);
    expect(selectDailyResetCurrentTaskId(state)).toBe("t1");
    expect(selectDailyResetLastDate(state)).toBeNull();
    expect(selectDailyResetProgress(state)).toEqual({ current: 1, total: 3, remaining: 3 });
  });

  it("reports needsDailyReset based on last reset date", () => {
    const doneToday: DailyResetState = {
      isActive: false,
      pendingTaskIds: [],
      lastResetDate: today,
      activeDate: null,
    };
    const doneYesterday: DailyResetState = { ...doneToday, lastResetDate: yesterday };
    const neverDone: DailyResetState = { ...doneToday, lastResetDate: null };

    expect(selectNeedsDailyReset(dailyResetRootState(doneToday), today)).toBe(false);
    expect(selectNeedsDailyReset(dailyResetRootState(doneYesterday), today)).toBe(true);
    expect(selectNeedsDailyReset(dailyResetRootState(neverDone), today)).toBe(true);
  });
});
