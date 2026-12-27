// The one place that turns check-ins into a plant. Nothing here is stored:
// streaks, stage and dormancy are always worked out from the check-ins, so
// they can't drift from what the user really did.
// Relative imports only: api/reflect.ts reaches this file through reflect.ts.
import { daysBetween, type CheckInRecord } from "./checkins"

export type GrowthStage = "seed" | "sprout" | "sapling" | "budding" | "flowering"

/** Days someone can miss without losing anything. */
const GRACE_DAYS = 1

/** Days in a row it takes to wake a dormant plant. */
export const REVIVE_DAYS = 2

/** Reflections needed for each root level, which is what Patterns names. The roots themselves grow every time. */
export const ROOT_LEVELS = [1, 3, 7, 15]

/** For each root in the drawing: the reflection it starts at, the one that finishes it, and how long it starts out. */
const ROOT_GROWTH = [
  [1, 12, 0.34],
  [2, 13, 0.25],
  [3, 14, 0.25],
  [4, 14, 0.25],
  [5, 15, 0.25],
  // these branch off the ones above, once those have grown past the fork
  [8, 15, 0.2],
  [9, 15, 0.2],
  [7, 15, 0.2],
  [10, 15, 0.2],
]

/** How much of each root shows, 0 to 1. Every reflection up to 15 makes at least one of them longer. */
export function rootLengths(reflections: number): number[] {
  return ROOT_GROWTH.map(([start, full, first]) => {
    if (reflections < start) return 0
    if (reflections >= full) return 1
    return first + ((1 - first) * (reflections - start)) / (full - start)
  })
}

export interface Growth {
  /** days shown up without a real gap; "No" days neither add nor break it */
  streak: number
  longestStreak: number
  /** check-ins with something written — drives roots and leaf color */
  reflections: number
  /** every day they've shown up. Never goes down, and it's what sets the stage */
  growthDays: number
  stage: GrowthStage
  /** drooping after 2+ missed days, until they show up 2 days in a row */
  dormant: boolean
  /** missed exactly yesterday, and today still saves the streak */
  grace: boolean
}

function stageFor(growthDays: number): GrowthStage {
  if (growthDays <= 3) return "seed"
  if (growthDays <= 7) return "sprout"
  if (growthDays <= 14) return "sapling"
  if (growthDays <= 30) return "budding"
  return "flowering"
}

/** Replays the check-ins in order and returns where the plant stands on `todayKey`. */
export function growthOn(checkIns: CheckInRecord[], todayKey: string): Growth {
  let streak = 0
  let longestStreak = 0
  let growthDays = 0
  let reflections = 0
  let dormant = false
  let last: string | null = null

  // Applies the days nobody checked in between the last check-in and `date`.
  const applyGap = (date: string) => {
    if (!last) return
    const missed = daysBetween(last, date) - 1
    if (missed > GRACE_DAYS) {
      streak = 0
      if (growthDays > 0) dormant = true
    } else if (missed > 0 && dormant) {
      // Waking up takes days in a row, so there's no grace while dormant.
      streak = 0
    }
  }

  for (const c of [...checkIns].sort((a, b) => a.date.localeCompare(b.date))) {
    applyGap(c.date)
    if (c.didHabit) {
      streak++
      growthDays++
      longestStreak = Math.max(longestStreak, streak)
      if (streak >= REVIVE_DAYS) dormant = false
    }
    if (c.howItWent.trim() || c.reason.trim()) reflections++
    last = c.date
  }
  applyGap(todayKey)

  return {
    streak,
    longestStreak,
    reflections,
    growthDays,
    stage: stageFor(growthDays),
    dormant,
    grace: !dormant && streak > 0 && last !== null && daysBetween(last, todayKey) === GRACE_DAYS + 1,
  }
}
