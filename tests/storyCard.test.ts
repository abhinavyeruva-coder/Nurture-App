import assert from "node:assert/strict"
import { test } from "node:test"
import { cardText, wrapLines } from "../src/lib/storyCard.ts"

const width = (s: string) => s.length

test("the card says what the plant is, and leaves the habit out when asked", () => {
  const growth = { stage: "sapling" as const, streak: 9, reflections: 1, growthDays: 11 }
  assert.deepEqual(cardText(growth, " Read "), {
    stage: "Sapling",
    habit: "Read",
    stats: [{ value: "9", label: "day streak" }, { value: "1", label: "reflection" }],
  })
  assert.equal(cardText(growth, null).habit, null)
  assert.deepEqual(cardText(growth, null, true).stats[0], { value: "11", label: "days shown up" })
  assert.equal(cardText(growth, "   ").habit, null)
})

test("long habits wrap, then end in an ellipsis", () => {
  assert.deepEqual(wrapLines("read before bed", 20, 2, width), ["read before bed"])
  assert.deepEqual(wrapLines("read twenty pages before bed", 14, 2, width), ["read twenty", "pages before…"])
  const lines = wrapLines("practice guitar for fifteen minutes every single day after homework", 24, 2, width)
  assert.equal(lines.length, 2)
  assert.ok(lines.every((l) => l.length <= 24))
  assert.ok(lines[1].endsWith("…"))
  assert.deepEqual(wrapLines("a".repeat(50), 10, 2, width), ["a".repeat(9) + "…"])
})
