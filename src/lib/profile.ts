// Relative import (not "@/") — this file is in api/reflect.ts's import chain,
// and Vercel's function bundler doesn't resolve the Vite alias.
import type { CheckInRecord } from "./checkins"

export type PlantType = "succulent" | "flower" | "herb" | "sapling"

/** A fully grown plant, kept in the greenhouse with everything they wrote. */
export interface HarvestedPlant {
  plant: PlantType
  habit: string
  whyItMatters: string
  when: string
  /** when it was planted (ISO) */
  plantedAt: string
  /** local calendar day it was harvested, `YYYY-MM-DD` */
  harvestedOn: string
  growthDays: number
  reflections: number
  checkIns: CheckInRecord[]
}

/** Persisted user profile — the single source of truth, stored in localStorage. */
export interface UserProfile {
  name: string
  habit: string
  whyItMatters: string
  when: string
  plant: PlantType
  onboardedAt: string
  /** everything about the plant is worked out from these — see growth.ts */
  checkIns: CheckInRecord[]
  /** finished plants, oldest first */
  greenhouse: HarvestedPlant[]
}

/** The times of day someone can pick for their habit. */
export const WHEN_OPTIONS = ["Morning", "Afternoon", "Evening", "Anytime"]

/** What can be edited later without touching the plant. */
export type ProfileDetails = Pick<UserProfile, "name" | "habit" | "whyItMatters" | "when">

/** The fields collected during onboarding (before defaults are filled in). */
export interface OnboardingData {
  name: string
  habit: string
  whyItMatters: string
  when: string
  plant: PlantType
}

const STORAGE_KEY = "nurture_user"

/** Read the saved profile, or null if there's none / it's malformed. */
export function loadProfile(): UserProfile | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const p = JSON.parse(raw) as UserProfile
    // Minimal shape check — a valid onboarded user always has a name + habit.
    if (!p || typeof p.name !== "string" || typeof p.habit !== "string") return null
    if (!Array.isArray(p.checkIns)) p.checkIns = []
    // Profiles saved before the greenhouse existed don't have one.
    if (!Array.isArray(p.greenhouse)) p.greenhouse = []
    return p
  } catch {
    return null
  }
}

/** Persist the profile. Swallows write failures (e.g. private mode / quota). */
export function saveProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile))
  } catch {
    // ignore — app still works in-memory for the session
  }
}

/** Build a fresh profile from onboarding answers with no check-ins yet. */
export function createProfile(data: OnboardingData): UserProfile {
  return {
    name: data.name.trim(),
    habit: data.habit.trim(),
    whyItMatters: data.whyItMatters.trim(),
    when: data.when,
    plant: data.plant,
    onboardedAt: new Date().toISOString(),
    checkIns: [],
    greenhouse: [],
  }
}
