import type { RootState } from "@/store/store";

/** Minimal state shape needed by daily reset selectors. */
export type DailyResetRootState = Pick<RootState, "dailyReset">;

/** Gets the whole daily reset state */
export const selectDailyReset = (state: DailyResetRootState) => state.dailyReset;

/** Gets the daily active property of the state */
export const selectIsDailyResetActive = (state: DailyResetRootState) => selectDailyReset(state).isActive;

/** Gets the pending tasks array */
export const selectDailyResetPendingTaskIds = (state: DailyResetRootState) => selectDailyReset(state).pendingTaskIds;

/** Gets the item that is being dealt with, the one at the front of the queue */
export const selectDailyResetCurrentTaskId = (state: DailyResetRootState) =>
  selectDailyResetPendingTaskIds(state)[0] ?? null;

/** Gets the date that the user last reset on */
export const selectDailyResetLastDate = (state: DailyResetRootState) => selectDailyReset(state).lastResetDate;

/** Checks if a reset is needed
 * True if it is needed, false otherwise
 */
export const selectNeedsDailyReset = (state: DailyResetRootState, today: string) => {
  return selectDailyResetLastDate(state) !== today;
}

/** Gets the number of tasks we have to work through */
export const selectDailyResetProgress = (state: DailyResetRootState) => {
  const total = selectDailyResetPendingTaskIds(state).length;

  return {
    current: total === 0 ? 0 : 1,
    total,
    remaining: total,
  };
};