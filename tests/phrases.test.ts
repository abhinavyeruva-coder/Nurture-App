import assert from "node:assert/strict"
import { test } from "node:test"
import { pickPhrases } from "../src/lib/phrases.ts"

test("phrases are short, in the person's own words, and drawn from both answers", () => {
  const phrases = pickPhrases(["felt heavy at first but calmer by the end", "tea first, and leaving my phone downstairs"])
  assert.deepEqual(phrases, ["felt heavy at first", "tea first", "calmer by the end", "leaving my phone", "downstairs"])
  assert.ok(phrases.every((p) => p.length <= 20))
})

test("odd input never breaks it", () => {
  assert.deepEqual(pickPhrases(["", ""]), [])
  assert.deepEqual(pickPhrases(["a".repeat(160), "the of and"]), [])
  assert.deepEqual(pickPhrases(["same thing", "same thing"]), ["same thing"])
  assert.ok(pickPhrases(["one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen"]).length <= 5)
})
