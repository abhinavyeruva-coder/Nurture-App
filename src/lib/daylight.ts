// The light behind the plant on Home follows the time where the person is.
// Always light and warm-to-green, so words stay readable over it, and never blue.

export type Light = "morning" | "midday" | "evening" | "night"

export function lightAt(hour: number): Light {
  if (hour >= 5 && hour < 11) return "morning"
  if (hour >= 11 && hour < 16) return "midday"
  if (hour >= 16 && hour < 21) return "evening"
  return "night"
}

/** The middle of the halo and halfway out, for the `halo` class. */
export const HALO: Record<Light, { core: string; edge: string }> = {
  // low golden sun
  morning: { core: "oklch(0.91 0.095 84 / 0.82)", edge: "oklch(0.92 0.075 82 / 0.34)" },
  // high, pale and clear
  midday: { core: "oklch(0.95 0.07 93 / 0.85)", edge: "oklch(0.945 0.055 95 / 0.36)" },
  // rich amber
  evening: { core: "oklch(0.86 0.12 73 / 0.8)", edge: "oklch(0.89 0.09 69 / 0.36)" },
  // moonlight on leaves
  night: { core: "oklch(0.88 0.04 128 / 0.85)", edge: "oklch(0.9 0.03 124 / 0.42)" },
}
