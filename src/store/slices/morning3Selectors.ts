import type { RootState } from "@/store/store";

/** Selects the complete Morning 3 slice from the Redux store. */
export const selectMorning3 = (state: RootState) => state.morning3;

/** Selects the IDs of tasks currently picked for Morning 3. */
export const selectPickedTaskIds = (state: RootState) =>
  selectMorning3(state).pickedTaskIds;

/** Selects the date on which the Morning 3 picks were locked, if any. */
export const selectPicksLockedForDate = (state: RootState) =>
  selectMorning3(state).picksLockedForDate;

/** Selects whether the Morning 3 selection step is complete. */
export const selectMorning3SelectionComplete = (state: RootState) =>
  selectMorning3(state).selectionComplete;

/** Selects whether the picks are locked, without checking the lock date. */
export const selectIsLocked = (state: RootState) =>
  selectMorning3(state).locked;

/**
 * Selects whether the picks are locked for `today`.
 *
 * The stored lock can go stale when the app stays open past midnight. Checking
 * the date here keeps the working screen from showing yesterday's picks.
 *
 * @param state - The root Redux state.
 * @param today - Local date key (YYYY-MM-DD) for the current day.
 * @returns True when the picks are locked for the current day.
 */
export const selectIsMorning3Locked = (state: RootState, today: string) => {
  const morning3 = selectMorning3(state);

  return morning3.locked && morning3.picksLockedForDate === today;
};

/**
 * Selects whether the user still needs to pick today's Morning 3.
 *
 * @param state - The root Redux state.
 * @param today - Local date key (YYYY-MM-DD) for the current day.
 * @returns True when the user should see the choosing screen.
 */
export const selectNeedsMorning3 = (state: RootState, today: string) =>
  !selectIsMorning3Locked(state, today);
