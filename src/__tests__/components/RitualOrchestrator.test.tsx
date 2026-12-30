/**
 * RitualOrchestrator integration tests.
 *
 * @jest-environment jsdom
 */

import * as React from "react";
import { cleanup, render, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import RitualOrchestrator from "@/_components/RitualOrchestrator/RitualOrchestrator";
import { Task } from "@/lib/models";
import { getLocalDateKey } from "@/lib/dateUtils";
import { useNodes } from "@/queries/nodeQueries";
import { makeStore } from "@/store/store";

jest.mock("@/queries/nodeQueries", () => ({
  useNodes: jest.fn(),
}));

jest.mock("@/lib/dateUtils", () => ({
  ...jest.requireActual("@/lib/dateUtils"),
  getLocalDateKey: jest.fn(),
}));

const mockUseNodes = useNodes as jest.MockedFunction<typeof useNodes>;
const mockGetLocalDateKey = getLocalDateKey as jest.MockedFunction<typeof getLocalDateKey>;
const now = new Date(2026, 11, 22, 12, 0, 0);
const today = "2026-12-22";
const yesterday = "2026-12-21";

function makeTask(id: string, dueDate?: Date) {
  return new Task(id, `Task ${id}`, "", now, now, "user-1", [], [], [], "active", false, dueDate, undefined, false);
}

describe("RitualOrchestrator", () => {
  beforeEach(() => {
    mockGetLocalDateKey.mockReturnValue(today);
  });

  afterEach(() => cleanup());

  it("waits for query success before dispatching first-open actions", async () => {
    const store = makeStore();
    const dispatchSpy = jest.spyOn(store, "dispatch");

    mockUseNodes.mockReturnValue({ data: undefined, isSuccess: false } as ReturnType<typeof useNodes>);
    const { rerender } = render(
      <Provider store={store}>
        <RitualOrchestrator />
      </Provider>
    );

    expect(dispatchSpy).not.toHaveBeenCalled();

    mockUseNodes.mockReturnValue({
      data: [makeTask("overdue-1", new Date(2026, 11, 20))],
      isSuccess: true,
    } as ReturnType<typeof useNodes>);

    rerender(
      <Provider store={store}>
        <RitualOrchestrator />
      </Provider>
    );

    await waitFor(() => expect(dispatchSpy).toHaveBeenCalledTimes(1));
    expect(store.getState().dailyReset).toEqual({
      isActive: true,
      pendingTaskIds: ["overdue-1"],
      lastResetDate: null,
      activeDate: today,
    });
  });

  it("dispatches stale-lock clear then reset once, and does not redispatch on rerender", async () => {
    const store = makeStore({
      morning3: {
        picksLockedForDate: yesterday,
        pickedTaskIds: ["old"],
        selectionComplete: false,
        locked: true,
      },
    });
    const dispatchSpy = jest.spyOn(store, "dispatch");

    mockUseNodes.mockReturnValue({
      data: [makeTask("overdue-1", new Date(2026, 11, 20))],
      isSuccess: true,
    } as ReturnType<typeof useNodes>);

    const { rerender } = render(
      <Provider store={store}>
        <RitualOrchestrator />
      </Provider>
    );

    await waitFor(() => expect(dispatchSpy).toHaveBeenCalledTimes(2));
    expect(dispatchSpy.mock.calls[0][0]).toMatchObject({ type: "morning3/syncForToday" });
    expect(dispatchSpy.mock.calls[1][0]).toMatchObject({ type: "dailyReset/startDailyReset" });

    rerender(
      <Provider store={store}>
        <RitualOrchestrator />
      </Provider>
    );

    await waitFor(() => expect(dispatchSpy).toHaveBeenCalledTimes(2));
    expect(store.getState().morning3.picksLockedForDate).toBeNull();
    expect(store.getState().dailyReset.activeDate).toBe(today);
  });
});
