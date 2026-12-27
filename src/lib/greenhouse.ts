// A finished plant moves to the greenhouse and makes room for a new seed.
import type { Growth } from "./growth"
import { growthOn } from "./growth"
import type { HarvestedPlant, UserProfile } from "./profile"

/** Fully grown and awake. A resting plant gets to wake up first. */
export function canHarvest({ stage, dormant }: Pick<Growth, "stage" | "dormant">): boolean {
  return stage === "flowering" && !dormant
}

/**
 * Moves the current plant to the greenhouse and plants `next` in its place, in
 * one step, so nobody is ever left without a plant. Everything they wrote goes
 * with the old plant.
 */
export function harvestAndReplant(profile: UserProfile, next: UserProfile, todayKey: string): UserProfile {
  const { growthDays, reflections } = growthOn(profile.checkIns, todayKey)
  const harvested: HarvestedPlant = {
    plant: profile.plant,
    habit: profile.habit,
    whyItMatters: profile.whyItMatters,
    when: profile.when,
    plantedAt: profile.onboardedAt,
    harvestedOn: todayKey,
    growthDays,
    reflections,
    checkIns: profile.checkIns,
  }
  return { ...next, greenhouse: [...profile.greenhouse, harvested] }
}
