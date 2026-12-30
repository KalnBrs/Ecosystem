import { getCalendarDayDiff, getDueStatus, getLocalDateKey } from "@/lib/dateUtils"

describe("dateUtils calendar-day comparisons", () => {
  const today = new Date(2026, 9, 23, 15, 30)

  it("compares today and tomorrow using the day of the month", () => {
    expect(getCalendarDayDiff("2026-10-23", today)).toBe(0)
    expect(getCalendarDayDiff("2026-10-24", today)).toBe(1)
  })

  it("assigns due-date status against the correct local calendar day", () => {
    expect(getDueStatus("2026-10-23", today)).toBe("soon")
    expect(getDueStatus("2026-10-24", today)).toBe("soon")
    expect(getDueStatus("2026-10-22", today)).toBe("overdue")
  })
})

describe("getLocalDateKey", () => {
  it("uses the local calendar day", () => {
    expect(getLocalDateKey(new Date(2026, 0, 2, 23, 30))).toBe("2026-01-02")
    expect(getLocalDateKey(new Date(2026, 0, 2, 0, 15))).toBe("2026-01-02")
  })

  it("pads single-digit months and days", () => {
    expect(getLocalDateKey(new Date(2026, 8, 5, 12, 0))).toBe("2026-09-05")
  })
})