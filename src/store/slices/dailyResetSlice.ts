import { createSlice, PayloadAction } from "@reduxjs/toolkit";

function compleateDay(state: DailyResetState, today: string) {
  state.isActive = false;
  state.pendingTaskIds.length = 0;
  state.lastResetDate = today;
  state.activeDate = null;
}

function clearActiveQueue(state: DailyResetState) {
  state.isActive = false;
  state.pendingTaskIds.length = 0;
  state.activeDate = null;
}

/** Redux state for the daily reset on the tasks */
export interface DailyResetState {
  isActive: boolean
  /** The string ids that are in queue to make a decision on */
  pendingTaskIds: string[],
  /** The last day that the user did a full reset */
  lastResetDate: string | null // YYYY-MM-DD for "already reset today" check
  /** Local date when the active queue was started; null when no queue is active. */
  activeDate: string | null
}

const initialState : DailyResetState = {
  isActive: false,
  pendingTaskIds: [],
  lastResetDate: null,
  activeDate: null,
}

export const dailyResetSlice = createSlice({
  name: 'dailyReset',
  initialState,
  reducers: {
    /**
     * Sets the state for the day of the overdue tasks. If the user already did a reset 
     * for the day, it does nothing. If there are no overdue tasks, the day is compleated.
     * Otherwise set the state to be active with the overdueTaskIds
     * 
     * @param state - The current daily reset state, updated using Immer
     * @param action - The action containing the today string
     * @param action.payload - The payload containing the today string
     * @param action.payload.today - Local date key (YYYY-MM-DD) for the current day
     * @param action.payload.overdueTaskIds - The array of string id's of the tasks that are overdue
     */
    startDailyReset: (state: DailyResetState, {payload: {today, overdueTaskIds}}: PayloadAction<{today: string, overdueTaskIds: string[] }>) => {
      if (state.lastResetDate === today) { return; }
      if (state.isActive && state.activeDate === today) { return; }
      if (state.isActive && state.activeDate !== today) {
        clearActiveQueue(state);
      }
      if (overdueTaskIds.length === 0) {
        compleateDay(state, today);
      } else {
        state.isActive = true;
        state.pendingTaskIds = [...overdueTaskIds];
        state.activeDate = today;
      } 
    },

    /**
     * Resolves the first item, this will remove it from the queue and if the queue 
     * empties it will compleate the day.
     * 
     * Does nothing if the daily reset isn't active or the pending task id's are empty 
     * 
     * @param state - The current daily reset state, updated using Immer
     * @param action - The action containing the today string
     * @param action.payload - The payload containing the today string
     * @param action.payload.today - Local date key (YYYY-MM-DD) for the current day
     */
    resolveCurrent: (state: DailyResetState, {payload: {today}}: PayloadAction<{today: string}>) => {
      if (!state.isActive || state.pendingTaskIds.length === 0) { return; }
      state.pendingTaskIds = state.pendingTaskIds.slice(1);

      if (state.pendingTaskIds.length === 0) { 
        compleateDay(state, today) 
      } 
    },

    /**
     * Skips the current task, by moving it to the back of the queue
     * 
     * Does nothing if the daily reset isn't active or the pending task id's have 1 item or fewer
     * 
     * @param state - The current daily reset state, updated using Immer
     */
    skipCurrent: (state: DailyResetState) => {
      if (!state.isActive || state.pendingTaskIds.length <= 1) { return; }
      const first = state.pendingTaskIds.shift();
      if (first !== undefined) {
        state.pendingTaskIds.push(first);
      }
    },

    /**
     * Completes the current day 
     * 
     * @param state - The current daily reset state, updated using Immer
     * @param action - The action containing the today string
     * @param action.payload - The payload containing the today string
     * @param action.payload.today - Local date key (YYYY-MM-DD) for the current day
     */
    completeDailyReset: (state: DailyResetState, {payload: {today}}: PayloadAction<{today: string}>) => {
      compleateDay(state, today);
    },

    /**
     * Hydrates the persisted daily reset marker after mount.
     *
     * @param state - The current daily reset state, updated using Immer.
     * @param action - The action containing the persisted marker.
     */
    hydrateDailyReset: (state: DailyResetState, { payload }: PayloadAction<Pick<DailyResetState, "lastResetDate">>) => {
      state.lastResetDate = payload.lastResetDate;
      state.isActive = false;
      state.pendingTaskIds = [];
      state.activeDate = null;
    },

    /**
     * Resets the daily state to it's initial state
     * 
     * @param state - The current daily reset state, updated using Immer
     */
    resetDailyReset: (state: DailyResetState) => {
      state.isActive = initialState.isActive;
      state.lastResetDate = initialState.lastResetDate;
      state.pendingTaskIds = initialState.pendingTaskIds;
      state.activeDate = initialState.activeDate;
    }
  }
})

export const { startDailyReset, resolveCurrent, skipCurrent, completeDailyReset, hydrateDailyReset, resetDailyReset } = dailyResetSlice.actions;
export default dailyResetSlice.reducer;