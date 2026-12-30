// app/StoreProvider.tsx
'use client';
import { useEffect, useState } from 'react';
import { Provider } from 'react-redux';
import { makeStore, AppStore } from './store';
import { getLocalDateKey } from '@/lib/dateUtils';
import { readRitualStorage, writeRitualStorage } from '@/lib/ritualStorage';

export default function StoreProvider({
  children,
  userId
}: {
  children: React.ReactNode;
  userId: string | null;
}) {
  const [store] = useState<AppStore>(() => {
    const today = getLocalDateKey();
    return makeStore(readRitualStorage(userId, today));
  });

  useEffect(() => {
    writeRitualStorage(userId, store.getState());
    
    let prev = {
      picksLockedForDate: store.getState().morning3.picksLockedForDate,
      lastResetDate: store.getState().dailyReset.lastResetDate,
    };

    const unsubscribe = store.subscribe(() => {
      const state = store.getState();
      const next = {
        picksLockedForDate: state.morning3.picksLockedForDate,
        lastResetDate: state.dailyReset.lastResetDate,
      };

      if (
        next.picksLockedForDate === prev.picksLockedForDate &&
        next.lastResetDate === prev.lastResetDate
      ) {
        return;
      }

      prev = next;
      writeRitualStorage(userId, state);
    });

    return unsubscribe;
  }, [store, userId]);

  return <Provider store={store}>{children}</Provider>;
}
