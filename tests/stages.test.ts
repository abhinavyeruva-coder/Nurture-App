import assert from "node:assert/strict"
import { test } from "node:test"
import { toDateKey, type CheckInRecord } from "../src/lib/checkins.ts"
import { growthOn } from "../src/lib/growth.ts"
import { milestoneReached } from "../src/lib/stages.ts"

/** "y" showed up, "n" checked in with a No, "." missed. Starts June 1. */
function records(pattern: string): CheckInRecord[] {
  return [...pattern].flatMap((c, i) =>
    c === "." ? [] : [{ date: toDateKey(new Date(2026, 5, i + 1, 12)), didHabit: c === "y", howItWent: "ok", reason: "" }],
  )
}

/** What the last check-in in the pattern reached. */
function reached(pattern: string) {
  const today = toDateKey(new Date(2026, 5, pattern.length, 12))
  return milestoneReached(growthOn(records(pattern.slice(0, -1)), today), growthOn(records(pattern), today))
}

test("only new stages and Days 7, 14 and 30 offer to share", () => {
  const found = Array.from({ length: 35 }, (_, i) => [i + 1, reached("y".repeat(i + 1))]).filter(([, m]) => m)
  assert.deepEqual(found, [[4, "stage"], [7, "days"], [8, "stage"], [14, "days"], [15, "stage"], [30, "days"], [31, "stage"]])
})

test("a No never reaches one, even right after Day 7", () => {
  assert.equal(reached("yyyn"), null)
  assert.equal(reached("yyyyyyyn"), null)
})

test("days count from showing up, so a missed day doesn't take one away", () => {
  assert.equal(reached("yyyyyy.y"), "days")
})

test("a resting plant isn't asked to pose, and waking up on a milestone counts", () => {
  assert.equal(reached("yyyyyy...y"), null)
  assert.equal(reached("yyyyy...yy"), "days")
})
