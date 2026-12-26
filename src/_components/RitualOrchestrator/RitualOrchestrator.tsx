"use client"

import { useEffect } from "react"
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

  useEffect(() => {
    if (!isSuccess) return;

    const today = getLocalDateKey();
    const overdueTaskIds = selectOverdueTaskIds(nodes ?? []);
    const actions = getFirstOpenActions({ morning3, dailyReset }, overdueTaskIds, today);

    for (const action of actions) {
      dispatch(action);
    }
  }, [dispatch, isSuccess, nodes, morning3, dailyReset]);

  return null
}
