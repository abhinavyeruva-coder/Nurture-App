import assert from "node:assert/strict"
import { test } from "node:test"
import { toDateKey, type CheckInRecord } from "../src/lib/checkins.ts"
import { growthOn, rootLengths } from "../src/lib/growth.ts"

const day = (n: number) => `2026-06-${String(n).padStart(2, "0")}`

/** "y" showed up, "n" checked in with a No, "." missed. Starts June 1. */
function records(pattern: string): CheckInRecord[] {
  return [...pattern].flatMap((c, i) =>
    c === "."
      ? []
      : [{ date: toDateKey(new Date(2026, 5, i + 1, 12)), didHabit: c === "y", howItWent: "ok", reason: "" }],
  )
}

const on = (pattern: string, today = pattern.length) => growthOn(records(pattern), day(today))

test("a new user has a healthy seed and nothing to lose", () => {
  const g = on("", 20)
  assert.deepEqual([g.streak, g.stage, g.dormant, g.grace], [0, "seed", false, false])
})

test("showing up daily grows streak and stage together", () => {
  assert.equal(on("yyy").stage, "seed")
  assert.equal(on("yyyy").stage, "sprout")
  assert.equal(on("yyyyyyyy").stage, "sapling")
  assert.equal(on("y".repeat(15)).stage, "budding")
  assert.equal(growthOn(records("y".repeat(31)), "2026-07-01").stage, "flowering")
})

test("not having checked in yet today costs nothing", () => {
  const g = on("yyyyy", 6)
  assert.deepEqual([g.streak, g.grace, g.dormant], [5, false, false])
})

test("one missed day is a grace day", () => {
  const g = on("yyyyy", 7)
  assert.deepEqual([g.streak, g.grace, g.dormant], [5, true, false])
  assert.equal(on("yyyyy.y").streak, 6)
})

test("two missed days reset the streak and rest the plant, but never shrink it", () => {
  const g = on("yyyyyyyy", 11)
  assert.deepEqual([g.streak, g.dormant, g.grace], [0, true, false])
  assert.deepEqual([g.stage, g.reflections, g.longestStreak], ["sapling", 8, 8])
  assert.equal(on("yyyyyyyy", 30).stage, "sapling")
})

test("a dormant plant wakes after showing up two days in a row", () => {
  assert.equal(on("yyyyy..y").dormant, true)
  const g = on("yyyyy..yy")
  assert.deepEqual([g.dormant, g.streak, g.growthDays], [false, 2, 7])
})

test("there's no grace day while waking up", () => {
  const g = on("yyyyy..y.y")
  assert.deepEqual([g.dormant, g.streak], [true, 1])
  assert.equal(on("yyyyy..y", 10).grace, false)
  assert.equal(on("yyyyy..y.yy").dormant, false)
})

test("a No check-in holds the streak and counts as a reflection", () => {
  const g = on("yyynny")
  assert.deepEqual([g.streak, g.reflections, g.dormant], [4, 6, false])
  assert.equal(on("yyyyy..yny").dormant, false)
  assert.equal(on("yyyyy..nn").dormant, true)
})

test("someone who has only logged No days has nothing to wilt", () => {
  assert.equal(on("nn", 20).dormant, false)
})

test("check-ins can be stored in any order, and across a clock change", () => {
  const reversed = records("yyyyy").reverse()
  assert.equal(growthOn(reversed, day(5)).streak, 5)
  // US clocks change on March 8 and November 1, 2026.
  const across = ["2026-10-31", "2026-11-01", "2026-11-02"].map((date) => ({
    date, didHabit: true, howItWent: "ok", reason: "",
  }))
  assert.equal(growthOn(across, "2026-11-02").streak, 3)
  assert.equal(growthOn(across, "2026-11-04").grace, true)
})

test("every reflection up to 15 grows the roots, and none ever shrink", () => {
  assert.ok(rootLengths(0).every((l) => l === 0))
  for (let n = 1; n <= 15; n++) {
    const before = rootLengths(n - 1)
    const after = rootLengths(n)
    assert.ok(after.every((l, i) => l >= before[i] && l <= 1), `shrank at ${n}`)
    assert.ok(after.some((l, i) => l - before[i] > 0.04), `nothing visible at ${n}`)
  }
  assert.ok(rootLengths(15).every((l) => l === 1))
  assert.deepEqual(rootLengths(40), rootLengths(15))
})
