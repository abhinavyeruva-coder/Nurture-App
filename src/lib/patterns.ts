// The calm insights under the Growth Log calendar. Only things the check-ins
// really show: when there isn't enough to go on, these say so instead of guessing.
import { daysBetween, fromDateKey, type CheckInRecord } from "./checkins"
import { ROOT_LEVELS, type Growth } from "./growth"

export const PATTERNS_UNLOCK_AT = 5
/** Two of every weekday, so a strong day isn't just an accident of the calendar. */
const WEEKDAY_MIN_DAYS = 14
const TIMING_MIN_CHECKINS = 5
/** The day of the journey "Then vs. Now" can first show. */
export const LOOK_BACK_AT = 14
/** Weekdays this close together (as a share of weeks) count as the same. */
const STEADY_WITHIN = 0.25

export type DayPart = "Morning" | "Afternoon" | "Evening"

export interface Patterns {
  showedUp: number
  /** honest "No" days */
  honest: number
  /** one or two weekdays (0 = Sunday), "steady" when they're all alike, null when there's nothing clear to say */
  strongestDay: number[] | "steady" | null
  /** when they usually check in, if there's a clear answer */
  dayPart: DayPart | null
  roots: { level: number; next: number | null }
}

/** Check-ins still needed before patterns show. */
export function untilPatterns(checkIns: CheckInRecord[]): number {
  return Math.max(0, PATTERNS_UNLOCK_AT - checkIns.length)
}

/** Two weeks in, and only once the plant really looks different from the seed it was. */
export function canLookBack(journeyDay: number, { stage }: Pick<Growth, "stage">): boolean {
  return journeyDay >= LOOK_BACK_AT && stage !== "seed"
}

export function dayPartOf(hour: number): DayPart {
  if (hour >= 4 && hour < 12) return "Morning"
  if (hour >= 12 && hour < 17) return "Afternoon"
  return "Evening"
}

function strongestDay(checkIns: CheckInRecord[]): Patterns["strongestDay"] {
  const dates = checkIns.map((c) => c.date).sort()
  const first = dates[0]
  const span = daysBetween(first, dates[dates.length - 1]) + 1
  if (span < WEEKDAY_MIN_DAYS) return null

  const shows = Array<number>(7).fill(0)
  for (const c of checkIns) if (c.didHabit) shows[fromDateKey(c.date).getDay()]++
  // Days nobody checked in count too, so this is how often each weekday works out.
  const rates = shows.map((n, day) => {
    const offset = (day - fromDateKey(first).getDay() + 7) % 7
    return n / (Math.floor((span - 1 - offset) / 7) + 1)
  })
  const best = Math.max(...rates)
  if (best - Math.min(...rates) < STEADY_WITHIN) return "steady"
  const winners = rates.flatMap((r, day) => (best - r < 1e-9 ? [day] : []))
  return winners.length <= 2 ? winners : null
}

function usualDayPart(checkIns: CheckInRecord[]): DayPart | null {
  // Check-ins from before the hour was saved don't have one.
  const parts = checkIns.flatMap((c) => (c.hour === undefined ? [] : [dayPartOf(c.hour)]))
  if (parts.length < TIMING_MIN_CHECKINS) return null
  return (["Morning", "Afternoon", "Evening"] as const).find((p) => parts.filter((x) => x === p).length > parts.length / 2) ?? null
}

export function findPatterns(checkIns: CheckInRecord[]): Patterns | null {
  if (untilPatterns(checkIns) > 0) return null
  const showedUp = checkIns.filter((c) => c.didHabit).length
  const reflections = checkIns.filter((c) => c.howItWent.trim() || c.reason.trim()).length
  const nextLevel = ROOT_LEVELS.find((n) => reflections < n)
  return {
    showedUp,
    honest: checkIns.length - showedUp,
    strongestDay: showedUp > 0 ? strongestDay(checkIns) : null,
    dayPart: usualDayPart(checkIns),
    roots: {
      level: ROOT_LEVELS.filter((n) => reflections >= n).length,
      next: nextLevel === undefined ? null : nextLevel - reflections,
    },
  }
}
