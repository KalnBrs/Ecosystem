import type { DailyResetState } from "@/store/slices/dailyResetSlice";
import type { MorningState } from "@/store/slices/morning3Slice";

const RITUAL_STORAGE_VERSION = 1;

type RitualStoragePayload = {
  version: 1;
  picksLockedForDate: string | null;
  lastResetDate: string | null;
};

type RitualStorageState = {
  morning3: MorningState;
  dailyReset: DailyResetState;
};

/**
 * Builds the versioned localStorage key for a user's ritual markers.
 *
 * @param userId - The authenticated user's ID.
 * @returns The storage key scoped to that user.
 */
export function ritualStorageKey(userId: string): string {
  return `ecosystem:ritual:v1:${userId}`;
}

/**
 * Checks whether a user ID is usable as a storage scope.
 *
 * @param userId - Candidate user ID.
 * @returns True when `userId` is a non-empty string.
 */
function hasUserId(userId: string | null | undefined): userId is string {
  return typeof userId === "string" && userId.length > 0;
}

/**
 * Returns browser localStorage when it is available in the current runtime.
 *
 * @returns The localStorage object, or `null` when unavailable.
 */
function getStorage(): Storage | null {
  const storage = (globalThis as { localStorage?: Storage }).localStorage;
  return storage ?? null;
}

/**
 * Checks whether a value is either a string or `null`.
 *
 * @param value - Value to validate.
 * @returns True when the value is `string | null`.
 */
function isStringOrNull(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

/**
 * Validates that an unknown value matches the persisted ritual payload shape.
 *
 * @param value - Parsed JSON value to validate.
 * @returns True when the value is a supported ritual storage payload.
 */
function isPayload(value: unknown): value is RitualStoragePayload {
  if (typeof value !== "object" || value === null) return false;

  const payload = value as Record<string, unknown>;
  return (
    payload.version === RITUAL_STORAGE_VERSION &&
    isStringOrNull(payload.picksLockedForDate) &&
    isStringOrNull(payload.lastResetDate)
  );
}

/**
 * Keeps a stored date only when it matches today's local date key.
 *
 * @param value - Stored date value.
 * @param today - Local date key (YYYY-MM-DD) for the current day.
 * @returns The original date when it matches today; otherwise `null`.
 */
function normalizeDate(value: string | null, today: string): string | null {
  return value === today ? value : null;
}

/**
 * Reads persisted ritual markers for a user and converts them into preloaded
 * Redux state for today.
 *
 * Only `picksLockedForDate` and `lastResetDate` are trusted from storage.
 * Missing, malformed, stale, or inaccessible data is treated as no persisted
 * ritual state.
 *
 * @param userId - The authenticated user's ID, if available.
 * @param today - Local date key (YYYY-MM-DD) for the current day.
 * @returns Preloaded `morning3` and `dailyReset` state, or `undefined` when
 * nothing valid should be hydrated.
 */
export function readRitualStorage(
  userId: string | null | undefined,
  today: string
): RitualStorageState | undefined {
  try {
    if (!hasUserId(userId)) return undefined;

    const storage = getStorage();
    if (!storage) return undefined;

    const raw = storage.getItem(ritualStorageKey(userId));
    if (raw === null) return undefined;

    const parsed: unknown = JSON.parse(raw);
    if (!isPayload(parsed)) return undefined;

    const picksLockedForDate = normalizeDate(parsed.picksLockedForDate, today);
    const lastResetDate = normalizeDate(parsed.lastResetDate, today);

    if (picksLockedForDate === null && lastResetDate === null) return undefined;

    return {
      morning3: {
        picksLockedForDate,
        pickedTaskIds: [],
        selectionComplete: false,
        locked: picksLockedForDate === today,
      },
      dailyReset: {
        isActive: false,
        pendingTaskIds: [],
        lastResetDate,
        activeDate: null,
      },
    };
  } catch {
    return undefined;
  }
}

/**
 * Persists only the ritual completion markers for a user.
 *
 * Task IDs and in-progress queue state are intentionally excluded because they
 * are rebuilt from server state. Storage errors are swallowed so persistence
 * remains best-effort.
 *
 * @param userId - The authenticated user's ID, if available.
 * @param state - Current Redux state containing ritual slices to persist from.
 */
export function writeRitualStorage(
  userId: string | null | undefined,
  state: RitualStorageState
): void {
  try {
    if (!hasUserId(userId)) return;

    const storage = getStorage();
    if (!storage) return;

    const payload: RitualStoragePayload = {
      version: RITUAL_STORAGE_VERSION,
      picksLockedForDate: state.morning3.picksLockedForDate ?? null,
      lastResetDate: state.dailyReset.lastResetDate ?? null,
    };

    storage.setItem(ritualStorageKey(userId), JSON.stringify(payload));
  } catch {
    return;
  }
}
