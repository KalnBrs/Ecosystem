import type { Node } from "@/lib/models";
import type { RootState } from "@/store/store";
import { getDueStatus } from "@/lib/dateUtils";
import { selectActiveTasks } from "@/app/tasks/tasks.util";
import { startDailyReset } from "@/store/slices/dailyResetSlice";
import { selectNeedsDailyReset } from "@/store/slices/dailyResetSelectors";
import { syncForToday } from "@/store/slices/morning3Slice";

/** Actions the first-open-of-day orchestrator may dispatch. */
export type FirstOpenAction =
  | ReturnType<typeof syncForToday>
  | ReturnType<typeof startDailyReset>;

/**
 * Returns IDs of active, incomplete tasks whose due date is in the past.
 *
 * @param nodes - All loaded nodes from the nodes query.
 * @param now - Reference date used for overdue detection; defaults to now.
 * @returns IDs of overdue tasks in node order.
 */
export function selectOverdueTaskIds(nodes: Node[], now: Date = new Date()): string[] {
  return selectActiveTasks(nodes)
    .filter(task => getDueStatus(task.dueDate, now) === "overdue")
    .map(task => task.id);
}

/**
 * Decides which ritual actions to run on first open of the day.
 *
 * Clears a stale Morning 3 lock, then starts Daily Reset when needed.
 * Never auto-picks Morning 3 tasks; their selection UI owns that step.
 * Both reducers are idempotent, so repeated calls do not duplicate work.
 *
 * @param state - Current Redux state before orchestration.
 * @param overdueTaskIds - IDs of overdue tasks from loaded nodes.
 * @param today - Local date key (YYYY-MM-DD) for the current day.
 * @returns Ordered actions to dispatch.
 */
export function getFirstOpenActions(
  state: Pick<RootState, "dailyReset" | "morning3">,
  overdueTaskIds: string[],
  today: string
): FirstOpenAction[] {
  const actions: FirstOpenAction[] = [];

  if (state.morning3.picksLockedForDate !== null && state.morning3.picksLockedForDate !== today) {
    actions.push(syncForToday({ today }));
  }

  if (selectNeedsDailyReset(state, today) && (!state.dailyReset.isActive || state.dailyReset.activeDate !== today)) {
    actions.push(startDailyReset({ today, overdueTaskIds }));
  }

  return actions;
}
