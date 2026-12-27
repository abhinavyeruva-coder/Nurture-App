// A person's plant only lives in one browser, so they can save a copy and bring
// it back. Relative imports only: tests load this file directly.
import { toDateKey, fromDateKey, type CheckInRecord } from "./checkins"
import type { HarvestedPlant, PlantType, UserProfile } from "./profile"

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

const isPlant = (v: unknown): v is PlantType => PLANTS.includes(v as PlantType)
const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0
const isTimestamp = (v: unknown): v is string => isText(v, 40) && !Number.isNaN(Date.parse(v))
// Round-tripping catches dates that look right but don't exist, like Feb 31.
const isDateKey = (v: unknown): v is string => isText(v, 10) && /^\d{4}-\d{2}-\d{2}$/.test(v) && toDateKey(fromDateKey(v)) === v

function readCheckIn(v: unknown): CheckInRecord | null {
  if (!isObject(v)) return null
  const { date, didHabit, howItWent, reason, aiResponse, hour } = v
  if (!isDateKey(date)) return null
  if (typeof didHabit !== "boolean" || !isText(howItWent, 2000) || !isText(reason, 2000)) return null
  if (aiResponse !== undefined && !isText(aiResponse, 5000)) return null
  if (hour !== undefined && !(Number.isInteger(hour) && (hour as number) >= 0 && (hour as number) <= 23)) return null
  return { date, didHabit, howItWent, reason, ...(aiResponse ? { aiResponse } : {}), ...(hour === undefined ? {} : { hour: hour as number }) }
}

/** Every check-in, one per day like the app itself keeps, or null if any is off. */
function readCheckIns(v: unknown): CheckInRecord[] | null {
  if (!Array.isArray(v)) return null
  const records = v.map(readCheckIn)
  if (records.some((c) => c === null)) return null
  return [...new Map((records as CheckInRecord[]).map((c) => [c.date, c])).values()]
}

function readHarvested(v: unknown): HarvestedPlant | null {
  if (!isObject(v)) return null
  const { plant, habit, whyItMatters, when, plantedAt, harvestedOn, growthDays, reflections } = v
  const checkIns = readCheckIns(v.checkIns)
  if (!checkIns || !isPlant(plant) || !isText(habit, 500) || !isText(whyItMatters, 1000) || !isText(when, 50)) return null
  if (!isTimestamp(plantedAt) || !isDateKey(harvestedOn) || !isCount(growthDays) || !isCount(reflections)) return null
  return { plant, habit, whyItMatters, when, plantedAt, harvestedOn, growthDays, reflections, checkIns }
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

  const { name, habit, whyItMatters, when, plant, onboardedAt } = data.profile
  if (!isText(name, 200) || !name.trim() || !isText(habit, 500) || !habit.trim()) return null
  if (!isText(whyItMatters, 1000) || !isText(when, 50) || !isPlant(plant) || !isTimestamp(onboardedAt)) return null

  const checkIns = readCheckIns(data.profile.checkIns)
  // Backups from before the greenhouse existed don't have one.
  const saved = data.profile.greenhouse ?? []
  if (!checkIns || !Array.isArray(saved)) return null
  const greenhouse = saved.map(readHarvested)
  if (greenhouse.some((p) => p === null)) return null

  return { name, habit, whyItMatters, when, plant, onboardedAt, checkIns, greenhouse: greenhouse as HarvestedPlant[] }
}
