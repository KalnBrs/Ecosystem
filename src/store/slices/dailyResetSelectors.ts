import type { RootState } from "@/store/store";

/** Gets the whole daily reset state */
export const selectDailyReset = (state: RootState) => state.dailyReset;

/** Gets the daily active property of the state */
export const selectIsDailyActive = (state: RootState) => selectDailyReset(state).isActive;

/** Gets the pending tasks array */
export const selectPendingTaskIds = (state: RootState) => selectDailyReset(state).pendingTaskIds;

/** Gets the item that is being dealt with, the one at the fron of the queue */
export const selectCurrentTaskId = (state: RootState) => selectPendingTaskIds(state)[0];

/** Gets the date that the user last reset on */
export const selectLastResetDate = (state: RootState) => selectDailyReset(state).lastResetDate;

/** Checks if a reset is needed
 * True if it is needed, false otherwise
 */
export const selectNeedsDailyReset = (state: RootState, today: string) => {
  return selectLastResetDate(state) !== today;
}

/** Gets the number of tasks we have to work through */
export const selectProgress = (state: RootState) => selectPendingTaskIds(state).length;