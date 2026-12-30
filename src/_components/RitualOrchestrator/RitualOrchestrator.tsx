"use client"

import { useEffect, useState } from "react"
import { useDispatch, useSelector } from "react-redux"

import { getLocalDateKey } from "@/lib/dateUtils"
import { useNodes } from "@/queries/nodeQueries"
import type { RootState } from "@/store/store"
import { getFirstOpenActions, selectOverdueTaskIds } from "./ritualOrchestrator.util"

/**
 * Starts the day's rituals once node data has loaded.
 *
 * Returns no UI. Mounted in AppShell so it runs on every non-auth page.
 */
export default function RitualOrchestrator() {
  const dispatch = useDispatch()
  const { data: nodes, isSuccess } = useNodes()
  const morning3 = useSelector((state: RootState) => state.morning3)
  const dailyReset = useSelector((state: RootState) => state.dailyReset)
  const [now, setNow] = useState(() => Date.now())
  

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;

    const scheduleNextMidnight = () => {
      const currentTime = Date.now();
      const nextMidnight = new Date(currentTime);
      nextMidnight.setHours(24, 0, 0, 0);

      timeoutId = setTimeout(() => {
        setNow(Date.now());
        scheduleNextMidnight();
      }, nextMidnight.getTime() - currentTime);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        clearTimeout(timeoutId);
        setNow(Date.now());
        scheduleNextMidnight();
      }
    };

    scheduleNextMidnight();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    if (!isSuccess) return;

    const today = getLocalDateKey();
    const overdueTaskIds = selectOverdueTaskIds(nodes ?? []);
    const actions = getFirstOpenActions({ morning3, dailyReset }, overdueTaskIds, today);

    for (const action of actions) {
      dispatch(action);
    }

    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    }
  }, [dispatch, isSuccess, nodes, morning3, dailyReset]);

  return null;
}
