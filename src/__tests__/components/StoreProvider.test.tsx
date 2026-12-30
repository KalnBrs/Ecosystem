/**
 * StoreProvider integration tests.
 *
 * @jest-environment jsdom
 */

import * as React from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { useDispatch, useSelector } from "react-redux";
import StoreProvider from "@/store/StoreProvider";
import { getLocalDateKey } from "@/lib/dateUtils";
import { ritualStorageKey } from "@/lib/ritualStorage";
import { startDailyReset } from "@/store/slices/dailyResetSlice";
import type { RootState } from "@/store/store";

jest.mock("@/lib/dateUtils", () => ({
  ...jest.requireActual("@/lib/dateUtils"),
  getLocalDateKey: jest.fn(),
}));

const mockGetLocalDateKey = getLocalDateKey as jest.MockedFunction<typeof getLocalDateKey>;
const today = "2026-12-22";

function createLocalStorageMock() {
  const store = new Map<string, string>();
  return {
    getItem: jest.fn((key: string) => store.get(key) ?? null),
    setItem: jest.fn((key: string, value: string) => {
      store.set(key, value);
    }),
    removeItem: jest.fn((key: string) => {
      store.delete(key);
    }),
    clear: jest.fn(() => {
      store.clear();
    }),
  };
}

function Probe() {
  const dispatch = useDispatch();
  const morning3 = useSelector((state: RootState) => state.morning3);
  const dailyReset = useSelector((state: RootState) => state.dailyReset);

  return (
    <div>
      <div data-testid="locked">{String(morning3.locked)}</div>
      <div data-testid="picksLockedForDate">{morning3.picksLockedForDate ?? "null"}</div>
      <div data-testid="lastResetDate">{dailyReset.lastResetDate ?? "null"}</div>
      <button onClick={() => dispatch(startDailyReset({ today, overdueTaskIds: [] }))}>
        complete-reset
      </button>
    </div>
  );
}

describe("StoreProvider", () => {
  let localStorageMock: ReturnType<typeof createLocalStorageMock>;

  beforeEach(() => {
    mockGetLocalDateKey.mockReturnValue(today);
    localStorageMock = createLocalStorageMock();
    Object.defineProperty(globalThis, "localStorage", {
      value: localStorageMock,
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => cleanup());

  it("hydrates persisted ritual markers after mount and writes marker changes for the user", async () => {
    localStorageMock.setItem(
      ritualStorageKey("user-1"),
      JSON.stringify({
        version: 1,
        picksLockedForDate: today,
        lastResetDate: null,
      })
    );
    localStorageMock.setItem.mockClear();

    render(
      <StoreProvider userId="user-1">
        <Probe />
      </StoreProvider>
    );

    await waitFor(() => expect(screen.getByTestId("locked").textContent).toBe("true"));
    expect(screen.getByTestId("picksLockedForDate").textContent).toBe(today);
    expect(screen.getByTestId("lastResetDate").textContent).toBe("null");
    expect(localStorageMock.setItem).not.toHaveBeenCalled();

    await act(async () => {
      screen.getByRole("button", { name: "complete-reset" }).click();
    });

    await waitFor(() => expect(localStorageMock.setItem).toHaveBeenCalled());
    const lastCall = localStorageMock.setItem.mock.calls.at(-1);
    expect(lastCall?.[0]).toBe(ritualStorageKey("user-1"));
    expect(JSON.parse(String(lastCall?.[1]))).toEqual({
      version: 1,
      picksLockedForDate: today,
      lastResetDate: today,
    });
  });

  it("does not read or write storage when userId is missing", async () => {
    render(
      <StoreProvider userId={null}>
        <Probe />
      </StoreProvider>
    );

    await waitFor(() => expect(screen.getByTestId("locked").textContent).toBe("false"));
    expect(localStorageMock.getItem).not.toHaveBeenCalled();

    await act(async () => {
      screen.getByRole("button", { name: "complete-reset" }).click();
    });

    expect(localStorageMock.setItem).not.toHaveBeenCalled();
  });
});
