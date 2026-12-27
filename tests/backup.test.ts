import assert from "node:assert/strict"
import { test } from "node:test"
import { createBackup, readBackup } from "../src/lib/backup.ts"
import type { UserProfile } from "../src/lib/profile.ts"

const profile: UserProfile = {
  name: "Sam",
  habit: "Read 20 minutes",
  whyItMatters: "to slow my brain down",
  when: "Evening",
  plant: "herb",
  onboardedAt: "2026-06-01T12:00:00.000Z",
  checkIns: [
    { date: "2026-06-01", didHabit: true, howItWent: "calm “ish” 🌱", reason: "tea", aiResponse: "Nice.", hour: 21 },
    { date: "2026-06-02", didHabit: false, howItWent: "too tired", reason: "" },
  ],
  greenhouse: [
    {
      plant: "flower",
      habit: "Draw",
      whyItMatters: "fun",
      when: "Morning",
      plantedAt: "2026-04-01T12:00:00.000Z",
      harvestedOn: "2026-05-31",
      growthDays: 40,
      reflections: 44,
      checkIns: [{ date: "2026-04-02", didHabit: true, howItWent: "good", reason: "pens" }],
    },
  ],
}

/** The backup with one part of the profile changed. */
function altered(change: Record<string, unknown>): string {
  const data = JSON.parse(createBackup(profile))
  Object.assign(data.profile, change)
  return JSON.stringify(data)
}

test("a backup restores exactly what was saved", () => {
  assert.deepEqual(readBackup(createBackup(profile)), profile)
})

test("things that aren't a Nurture backup are refused", () => {
  for (const text of ["", "hello", "null", "[]", "{}", JSON.stringify(profile), JSON.stringify({ app: "nurture", version: 2, profile })]) {
    assert.equal(readBackup(text), null, text)
  }
})

test("a damaged profile is refused rather than half restored", () => {
  assert.equal(readBackup(altered({ plant: "cactus" })), null)
  assert.equal(readBackup(altered({ name: "  " })), null)
  assert.equal(readBackup(altered({ onboardedAt: "yesterday" })), null)
  assert.equal(readBackup(altered({ checkIns: "lots" })), null)
  assert.equal(readBackup(altered({ checkIns: [...profile.checkIns, { date: "2026-02-31", didHabit: true, howItWent: "", reason: "" }] })), null)
  assert.equal(readBackup(altered({ checkIns: [{ date: "2026-06-01", didHabit: "yes", howItWent: "", reason: "" }] })), null)
})

test("unknown fields are dropped and repeated days are merged", () => {
  const restored = readBackup(altered({ admin: true, checkIns: [profile.checkIns[1], profile.checkIns[1]] }))
  assert.equal(restored?.checkIns.length, 1)
  assert.equal("admin" in restored!, false)
})

test("backups from before the greenhouse restore with an empty one", () => {
  const data = JSON.parse(createBackup(profile))
  delete data.profile.greenhouse
  assert.deepEqual(readBackup(JSON.stringify(data)), { ...profile, greenhouse: [] })
})

test("a damaged greenhouse or hour is refused too", () => {
  const [plant] = profile.greenhouse
  for (const change of [
    { greenhouse: "none" },
    { greenhouse: [{ ...plant, growthDays: -1 }] },
    { greenhouse: [{ ...plant, harvestedOn: "soon" }] },
    { greenhouse: [{ ...plant, checkIns: null }] },
    { checkIns: [{ ...profile.checkIns[0], hour: 24 }] },
  ]) {
    assert.equal(readBackup(altered(change)), null, JSON.stringify(change).slice(0, 60))
  }
})
