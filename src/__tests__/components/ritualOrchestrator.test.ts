import { Node, Project, Task } from "@/lib/models";
import { getLocalDateKey } from "@/lib/dateUtils";
import { makeStore } from "@/store/store";
import { getFirstOpenActions, selectOverdueTaskIds } from "@/_components/RitualOrchestrator/ritualOrchestrator.util";

const now = new Date(2026, 11, 22, 12, 0, 0);
const today = getLocalDateKey(now);
const yesterday = getLocalDateKey(new Date(2026, 11, 21, 12, 0, 0));

function makeTask(id: string, dueDate?: Date, overrides: { completed?: boolean; status?: "active" | "archived" | "deleted" } = {}) {
  return new Task(
    id, `Task ${id}`, "", now, now, "user-1", [], [], [],
    overrides.status ?? "active",
    overrides.completed ?? false,
    dueDate,
    undefined,
    false
  );
}

describe("selectOverdueTaskIds", () => {
  it("returns only active incomplete tasks due before today", () => {
    const nodes: Node[] = [
      makeTask("overdue-1", new Date(2026, 11, 20)),
      makeTask("overdue-2", new Date(2026, 11, 21)),
      makeTask("due-today", new Date(2026, 11, 22)),
      makeTask("due-tomorrow", new Date(2026, 11, 23)),
      makeTask("undated"),
      makeTask("completed", new Date(2026, 11, 20), { completed: true }),
      makeTask("archived", new Date(2026, 11, 20), { status: "archived" }),
      new Project("p1", "Proj", "", now, now, "user-1", [], [], [], "active"),
    ];

    expect(selectOverdueTaskIds(nodes, now)).toEqual(["overdue-1", "overdue-2"]);
  });
});

describe("getFirstOpenActions", () => {
  it("starts Daily Reset with overdue task IDs", () => {
    const store = makeStore();
    const actions = getFirstOpenActions(store.getState(), ["t1", "t2"], today);

    expect(actions).toHaveLength(1);
    actions.forEach(action => store.dispatch(action));

    expect(store.getState().dailyReset).toEqual({
      isActive: true,
      pendingTaskIds: ["t1", "t2"],
      lastResetDate: null,
      activeDate: today,
    });
    expect(getFirstOpenActions(store.getState(), ["t1", "t2"], today)).toEqual([]);
  });

  it("auto-completes the day when no tasks are overdue", () => {
    const store = makeStore();
    const actions = getFirstOpenActions(store.getState(), [], today);

    expect(actions).toHaveLength(1);
    actions.forEach(action => store.dispatch(action));

    expect(store.getState().dailyReset).toEqual({
      isActive: false,
      pendingTaskIds: [],
      lastResetDate: today,
      activeDate: null,
    });
  });

  it("does nothing when reset is already done today", () => {
    const store = makeStore({
      dailyReset: { isActive: false, pendingTaskIds: [], lastResetDate: today, activeDate: null },
    });

    expect(getFirstOpenActions(store.getState(), ["t1"], today)).toEqual([]);
  });

  it("does nothing when reset is active for today so a reload resumes the queue", () => {
    const store = makeStore({
      dailyReset: { isActive: true, pendingTaskIds: ["t2"], lastResetDate: null, activeDate: today },
    });

    expect(getFirstOpenActions(store.getState(), ["t1", "t2"], today)).toEqual([]);
    expect(store.getState().dailyReset.pendingTaskIds).toEqual(["t2"]);
  });

  it("restarts a stale active queue from a previous day", () => {
    const store = makeStore({
      dailyReset: { isActive: true, pendingTaskIds: ["stale-1"], lastResetDate: null, activeDate: yesterday },
    });

    const actions = getFirstOpenActions(store.getState(), ["today-1", "today-2"], today);
    expect(actions).toHaveLength(1);
    actions.forEach(action => store.dispatch(action));

    expect(store.getState().dailyReset).toEqual({
      isActive: true,
      pendingTaskIds: ["today-1", "today-2"],
      lastResetDate: null,
      activeDate: today,
    });
  });

  it("clears a stale Morning 3 lock before starting Daily Reset", () => {
    const store = makeStore({
      morning3: {
        picksLockedForDate: yesterday,
        pickedTaskIds: ["t1"],
        selectionComplete: false,
        locked: true,
      },
    });

    const actions = getFirstOpenActions(store.getState(), ["t1"], today);
    expect(actions).toHaveLength(2);
    actions.forEach(action => store.dispatch(action));

    expect(store.getState().morning3).toEqual({
      picksLockedForDate: null,
      pickedTaskIds: [],
      selectionComplete: false,
      locked: false,
    });
    expect(store.getState().dailyReset).toEqual({
      isActive: true,
      pendingTaskIds: ["t1"],
      lastResetDate: null,
      activeDate: today,
    });
  });

  it("keeps today's Morning 3 lock and skips reset when already done today", () => {
    const store = makeStore({
      morning3: {
        picksLockedForDate: today,
        pickedTaskIds: ["t1", "t2", "t3"],
        selectionComplete: false,
        locked: true,
      },
      dailyReset: { isActive: false, pendingTaskIds: [], lastResetDate: today, activeDate: null },
    });

    expect(getFirstOpenActions(store.getState(), ["t4"], today)).toEqual([]);
    expect(store.getState().morning3.locked).toBe(true);
  });
});
