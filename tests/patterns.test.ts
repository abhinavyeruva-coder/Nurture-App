import assert from "node:assert/strict"
import { test } from "node:test"
import { toDateKey, type CheckInRecord } from "../src/lib/checkins.ts"
import { canLookBack, dayPartOf, findPatterns, untilPatterns } from "../src/lib/patterns.ts"

/** One check-in a day from Monday, June 1, 2026: y = yes, n = no, . = nothing. */
function days(pattern: string, extra: Partial<CheckInRecord> = {}): CheckInRecord[] {
  return [...pattern].flatMap((c, i) =>
    c === "." ? [] : [{ date: toDateKey(new Date(2026, 5, 1 + i, 12)), didHabit: c === "y", howItWent: "words", reason: "words", ...extra }],
  )
}

test("patterns stay locked until the fifth check-in", () => {
  assert.equal(findPatterns([]), null)
  assert.equal(untilPatterns([]), 5)
  assert.equal(findPatterns(days("yyny")), null)
  assert.equal(untilPatterns(days("yyny")), 1)
  assert.equal(untilPatterns(days("yynyy")), 0)
})

test("five check-ins show consistency and roots, without guessing the rest", () => {
  assert.deepEqual(findPatterns(days("yynyy")), {
    showedUp: 4,
    honest: 1,
    strongestDay: null,
    dayPart: null,
    roots: { level: 2, next: 2 },
  })
})

test("30+ days can name a strongest day, counting days nobody checked in", () => {
  // Every Tuesday, and only some of everything else.
  const p = findPatterns(days("yy.yy.yny.y..nyyy.y.yyyy.yny.yy.y"))
  assert.deepEqual(p?.strongestDay, [2])
  assert.deepEqual(p?.roots, { level: 4, next: null })
})

test("two days can share it, but a crowd of them says nothing", () => {
  // Mondays and Thursdays only.
  assert.deepEqual(findPatterns(days("y..y...y..y...y..y..."))?.strongestDay, [1, 4])
  assert.equal(findPatterns(days("yyyy...yyyy...yyyy.n."))?.strongestDay, null)
})

test("a perfect run has no single strongest day", () => {
  assert.equal(findPatterns(days("y".repeat(35)))?.strongestDay, "steady")
  assert.equal(findPatterns(days("n".repeat(20)))?.strongestDay, null)
})

test("time of day needs a clear majority of check-ins that saved an hour", () => {
  assert.equal(findPatterns(days("yyyyy", { hour: 21 }))?.dayPart, "Evening")
  assert.equal(findPatterns([...days("yyyy", { hour: 8 }), ...days(".....yyyyy")])?.dayPart, null)
  assert.equal(findPatterns([...days("yyy", { hour: 8 }), ...days("....yyy", { hour: 14 })])?.dayPart, null)
  assert.deepEqual([3, 4, 11, 12, 16, 17, 23].map(dayPartOf), ["Evening", "Morning", "Morning", "Afternoon", "Afternoon", "Evening", "Evening"])
})

test("Then vs. Now waits two weeks, and for a plant that has changed", () => {
  assert.equal(canLookBack(13, { stage: "sapling" }), false)
  assert.equal(canLookBack(14, { stage: "sprout" }), true)
  assert.equal(canLookBack(40, { stage: "seed" }), false)
})
