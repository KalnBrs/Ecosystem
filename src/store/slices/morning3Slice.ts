import { createSlice, PayloadAction } from "@reduxjs/toolkit";

/** Maximum number of tasks that can be picked for Morning 3. */
export const MAX_MORNING3_PICKS = 3;

/** Redux state for selecting and locking the day's Morning 3 tasks. */
export interface MorningState {
  /** Local date on which the selected tasks were locked, formatted as YYYY-MM-DD; null when not locked. */
  picksLockedForDate: string | null,
  /** IDs of tasks currently selected for Morning 3. */
  pickedTaskIds: string[],
  /** Whether the user completed the current set of picks; reset when a new pick starts. */
  selectionComplete: boolean,
  /** Whether the picks are locked for the current day. Drives the working screen instead of the choosing screen. */
  locked: boolean
}

/** Initial Morning 3 state before any tasks are selected or locked. */
const initialState : MorningState = {
  picksLockedForDate: null,
  pickedTaskIds: [],
  selectionComplete: false,
  locked: false
}

/** Reducers for managing the Morning 3 task selection and daily lock. */
export const morning3Slice = createSlice({
  name: 'morning3',
  initialState,
  reducers: {
    /**
     * Toggles a task in the selected Morning 3 task IDs.
     *
     * Does nothing when the picks are already locked for `today`. Picks from a
     * previous day are discarded first, which returns the user to the choosing
     * screen. Adding the third task locks the picks for `today` automatically.
     *
     * @param state - The current Morning 3 state, updated using Immer.
     * @param action - The action containing the task ID and local date key.
     * @param action.payload - The payload containing the task ID and local date.
     * @param action.payload.nodeID - ID of the task to add or remove.
     * @param action.payload.today - Local date key (YYYY-MM-DD) for the current day.
     */
    togglePick: (state: MorningState, { payload: { nodeID, today } }: PayloadAction<{ nodeID: string, today: string }>) => {
      // Locked picks cannot change until the next day.
      if (state.locked && state.picksLockedForDate === today) return;

      // A stale lock belongs to a previous day. Clear it so the user starts over.
      if (state.picksLockedForDate !== null && state.picksLockedForDate !== today) {
        state.picksLockedForDate = null;
        state.pickedTaskIds = [];
        state.selectionComplete = false;
        state.locked = false;
      }

      const indexOfNodeID: number = state.pickedTaskIds.indexOf(nodeID);

      if (indexOfNodeID != -1) {
        state.pickedTaskIds.splice(indexOfNodeID, 1);
        state.selectionComplete = false;
        return;
      }

      if (state.pickedTaskIds.length >= MAX_MORNING3_PICKS) return;

      state.pickedTaskIds.push(nodeID);
      state.selectionComplete = false;

      // The third pick completes the selection, so lock it for the day.
      if (state.pickedTaskIds.length === MAX_MORNING3_PICKS) {
        state.picksLockedForDate = today;
        state.locked = true;
      }
    },

    /**
     * Locks the current selection to today's local date.
     *
     * Locks between one and three picks. Fewer than three is allowed for days
     * with limited work. An empty or oversized selection is ignored.
     *
     * @param state - The current Morning 3 state, updated using Immer.
     * @param action - The action containing the local date key.
     * @param action.payload - The payload containing the local date.
     * @param action.payload.today - Local date key (YYYY-MM-DD) for the current day.
     */
    lockPicksForToday: (state: MorningState, { payload: { today } }: PayloadAction<{ today: string }>) => {
      const pickedCount: number = state.pickedTaskIds.length;

      if (pickedCount < 1 || pickedCount > MAX_MORNING3_PICKS) return;

      state.picksLockedForDate = today;
      state.locked = true;
    },

    /**
     * Clears a lock that belongs to an earlier day.
     *
     * Called on app open so a stale lock cannot keep the user on the working
     * screen. Also clears the picks and selection, which returns the user to
     * the choosing screen. A lock for `today` is left untouched.
     *
     * @param state - The current Morning 3 state, updated using Immer.
     * @param action - The action containing the local date key.
     * @param action.payload - The payload containing the local date.
     * @param action.payload.today - Local date key (YYYY-MM-DD) for the current day.
     */
    syncForToday: (state: MorningState, { payload: { today } }: PayloadAction<{ today: string }>) => {
      if (state.picksLockedForDate === null || state.picksLockedForDate === today) return;

      state.picksLockedForDate = null;
      state.pickedTaskIds = [];
      state.selectionComplete = false;
      state.locked = false;
    },

    /**
     * Called when all the tasks in the lock are completed. Clears the lock on
     * the nodes and the date. Sets selectionComplete so the day is marked done
     * and the user can start a new selection for today.
     *
     * @param state - The current Morning 3 state, updated using Immer.
     */
    completedTodaysSelections: (state: MorningState) => {
      state.selectionComplete = true;
      state.locked = false;
      state.picksLockedForDate = null;
      state.pickedTaskIds = []; // Clears locks
    },

    /**
     * Unlocks the date/morning 3 state so the picks can change again.
     *
     * @param state - The current Morning 3 state, updated using Immer.
     */
    unlock: (state: MorningState) => {
      state.picksLockedForDate = null;
      state.locked = false;
    },

    /**
     * Clears the node IDs stored in the pickedTaskIds array.
     *
     * @param state - The current Morning 3 state, updated using Immer.
     */
    clearPicked: (state: MorningState) => {
      state.pickedTaskIds = [] // Clears the array
    },

    /**
     * Hydrates persisted ritual markers after mount.
     *
     * Sets only the persisted marker fields; picks remain empty.
     *
     * @param state - The current Morning 3 state, updated using Immer.
     * @param action - The action containing persisted marker state.
     */
    hydrateMorning3: (state: MorningState, { payload }: PayloadAction<Pick<MorningState, "picksLockedForDate" | "locked">>) => {
      state.picksLockedForDate = payload.picksLockedForDate;
      state.locked = payload.locked;
      state.pickedTaskIds = [];
      state.selectionComplete = false;
    },

    /**
     * Resets the state to its initial state.
     *
     * @param state - The current Morning 3 state that will be reset, updated using Immer.
     */
    reset: (state: MorningState) => {
      state.picksLockedForDate = initialState.picksLockedForDate
      state.pickedTaskIds = []
      state.selectionComplete = initialState.selectionComplete
      state.locked = initialState.locked
    }
  }
})

/** Actions generated by the Morning 3 slice reducers. */
export const { togglePick, lockPicksForToday, syncForToday, completedTodaysSelections, unlock, clearPicked, hydrateMorning3, reset } = morning3Slice.actions;

/** Reducer for the Morning 3 Redux state. */
export default morning3Slice.reducer;