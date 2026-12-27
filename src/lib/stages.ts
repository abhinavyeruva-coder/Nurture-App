import type { GrowthStage } from "./growth"

/** Each stage's display name, the growth day it begins, and where the next starts. */
export const STAGE_META: Record<GrowthStage, { label: string; start: number; next?: { label: string; at: number } }> = {
  seed: { label: "Seed", start: 1, next: { label: "Sprout", at: 4 } },
  sprout: { label: "Sprout", start: 4, next: { label: "Sapling", at: 8 } },
  sapling: { label: "Sapling", start: 8, next: { label: "Budding", at: 15 } },
  budding: { label: "Budding", start: 15, next: { label: "Flowering", at: 31 } },
  flowering: { label: "Flowering", start: 31 },
}

/** Said once, on the check-in that reaches the stage. */
export const STAGE_ARRIVAL: Record<GrowthStage, string> = {
  seed: "Your seed is settling in.",
  sprout: "Look. It's sprouted.",
  sapling: "It's a sapling now.",
  budding: "It's starting to bud.",
  flowering: "It's in full flower.",
}
