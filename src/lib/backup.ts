// A person's plant only lives in one browser, so they can save a copy and bring
// it back. Relative imports only: tests load this file directly.
import { toDateKey, fromDateKey, type CheckInRecord } from "./checkins"
import type { PlantType, UserProfile } from "./profile"

const APP = "nurture"
const VERSION = 1
/** Far more than years of daily check-ins; anything bigger isn't one of ours. */
export const MAX_BACKUP_BYTES = 5_000_000
const PLANTS: PlantType[] = ["succulent", "flower", "herb", "sapling"]

export function createBackup(profile: UserProfile): string {
  return JSON.stringify({ app: APP, version: VERSION, savedAt: new Date().toISOString(), profile }, null, 2)
}

const isText = (v: unknown, max: number): v is string => typeof v === "string" && v.length <= max
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v)

function readCheckIn(v: unknown): CheckInRecord | null {
  if (!isObject(v)) return null
  const { date, didHabit, howItWent, reason, aiResponse } = v
  // Round-tripping catches dates that look right but don't exist, like Feb 31.
  if (!isText(date, 10) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || toDateKey(fromDateKey(date)) !== date) return null
  if (typeof didHabit !== "boolean" || !isText(howItWent, 2000) || !isText(reason, 2000)) return null
  if (aiResponse !== undefined && !isText(aiResponse, 5000)) return null
  return { date, didHabit, howItWent, reason, ...(aiResponse ? { aiResponse } : {}) }
}

/**
 * Reads a backup back into a profile, or returns null if anything about it is
 * off. All or nothing: half a history would quietly change someone's plant.
 */
export function readBackup(text: string): UserProfile | null {
  if (text.length > MAX_BACKUP_BYTES) return null
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return null
  }
  if (!isObject(data) || data.app !== APP || data.version !== VERSION || !isObject(data.profile)) return null

  const { name, habit, whyItMatters, when, plant, onboardedAt, checkIns } = data.profile
  if (!isText(name, 200) || !name.trim() || !isText(habit, 500) || !habit.trim()) return null
  if (!isText(whyItMatters, 1000) || !isText(when, 50)) return null
  if (!PLANTS.includes(plant as PlantType)) return null
  if (!isText(onboardedAt, 40) || Number.isNaN(Date.parse(onboardedAt)) || !Array.isArray(checkIns)) return null

  const records = checkIns.map(readCheckIn)
  if (records.some((c) => c === null)) return null
  // One check-in per day, like the app itself keeps.
  const byDate = new Map((records as CheckInRecord[]).map((c) => [c.date, c]))

  return { name, habit, whyItMatters, when, plant: plant as PlantType, onboardedAt, checkIns: [...byDate.values()] }
}
