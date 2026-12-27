import assert from "node:assert/strict"
import { beforeEach, test } from "node:test"
import { toDateKey } from "../src/lib/checkins.ts"
import { canHarvest, harvestAndReplant } from "../src/lib/greenhouse.ts"
import { growthOn } from "../src/lib/growth.ts"
import { createProfile, loadProfile, saveProfile, type UserProfile } from "../src/lib/profile.ts"

const store = new Map<string, string>()
globalThis.localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
} as Storage
beforeEach(() => store.clear())

const TODAY = toDateKey(new Date(2026, 5, 32, 12))
const grown: UserProfile = {
  ...createProfile({ name: "Sam", habit: "Read", whyItMatters: "calm", when: "Evening", plant: "herb" }),
  onboardedAt: "2026-06-01T12:00:00.000Z",
  checkIns: Array.from({ length: 32 }, (_, i) => ({ date: toDateKey(new Date(2026, 5, 1 + i, 12)), didHabit: i !== 4, howItWent: `day ${i}`, reason: "" })),
}
const next = createProfile({ name: "Sam", habit: "Draw", whyItMatters: "fun", when: "Morning", plant: "flower" })

test("only a fully grown plant that's awake can be harvested", () => {
  assert.equal(canHarvest(growthOn(grown.checkIns, TODAY)), true)
  assert.equal(canHarvest(growthOn(grown.checkIns.slice(0, 30), "2026-06-30")), false)
  assert.equal(canHarvest(growthOn(grown.checkIns, "2026-07-20")), false)
})

test("harvesting keeps the old plant and everything written, and starts the new one fresh", () => {
  const after = harvestAndReplant(grown, next, TODAY)
  assert.equal(after.habit, "Draw")
  assert.deepEqual(after.checkIns, [])
  assert.equal(growthOn(after.checkIns, TODAY).stage, "seed")
  assert.equal(after.greenhouse.length, 1)
  assert.deepEqual(after.greenhouse[0], {
    plant: "herb",
    habit: "Read",
    whyItMatters: "calm",
    when: "Evening",
    plantedAt: grown.onboardedAt,
    harvestedOn: TODAY,
    growthDays: 31,
    reflections: 32,
    checkIns: grown.checkIns,
  })
  // A second harvest joins the first.
  assert.equal(harvestAndReplant(after, next, TODAY).greenhouse.length, 2)
})

test("profiles saved before the greenhouse existed still load", () => {
  const { greenhouse: _, ...old } = grown
  store.set("nurture_user", JSON.stringify(old))
  assert.deepEqual(loadProfile(), { ...old, greenhouse: [] })
  store.set("nurture_user", JSON.stringify({ ...old, greenhouse: "broken" }))
  assert.deepEqual(loadProfile()?.greenhouse, [])
  store.set("nurture_user", "{not json")
  assert.equal(loadProfile(), null)
})

test("the greenhouse survives saving and loading", () => {
  const after = harvestAndReplant(grown, next, TODAY)
  saveProfile(after)
  assert.deepEqual(loadProfile(), after)
})
