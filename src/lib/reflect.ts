// Shared request/response shapes for the AI reflection layer.
// Used by both the client (fetch) and /api/reflect (Vercel serverless), so the
// payload stays one typed structure — easy to move to cloud storage later.
// NOTE: imports here are relative (not "@/") because api/reflect.ts imports
// this file and Vercel's esbuild doesn't resolve the Vite alias.
import type { CheckInRecord } from "./checkins"
import type { UserProfile } from "./profile"
import { detectCrisis } from "./safety"

/** One past check-in, trimmed to what the AI needs. */
export interface ReflectHistoryEntry {
  date: string
  didHabit: boolean
  howItWent: string
  reason: string
}

/** Everything the AI sees for one reflection. */
export interface ReflectRequest {
  name: string
  habit: string
  whyItMatters: string
  when: string
  streak: number
  reflections: number
  today: {
    didHabit: boolean
    howItWent: string
    reason: string
  }
  /** last 10 check-ins, oldest → newest (does not include today) */
  history: ReflectHistoryEntry[]
}

export interface ReflectResponse {
  response: string
  /** the model judged this check-in serious enough to show support options */
  needsSupport: boolean
}

/** What the check-in flow renders: the reply plus where it came from. */
export interface ReflectResult {
  text: string
  needsSupport: boolean
  /** "fallback" replies are canned, so they must not carry the AI label */
  source: "ai" | "fallback"
}

/**
 * Generic lines for when the API is unreachable. Nobody has read the check-in
 * at this point, so these must stay kind and true no matter what it says: no
 * celebrating, and no pretending to have read it.
 */
export const FALLBACK_RESPONSES = [
  "Saved. Thanks for being honest about today.",
  "Today's written down. I'm glad you checked in.",
  "Got it, today's safe in your log. Thanks for being real.",
]

export function pickFallback(): ReflectResult {
  const text = FALLBACK_RESPONSES[Math.floor(Math.random() * FALLBACK_RESPONSES.length)]
  return { text, needsSupport: false, source: "fallback" }
}

/** Crisis language never leaves the device, including what onboarding saved. */
function keepPrivate(text: string): string {
  return detectCrisis(text) ? "" : text
}

/** Assemble the AI context from the saved profile + today's (unsaved) answers. */
export function buildReflectRequest(
  profile: UserProfile,
  today: { didHabit: boolean; howItWent: string; reason: string },
): ReflectRequest {
  const history = profile.checkIns
    .filter((c) => !detectCrisis(c.howItWent, c.reason))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-10)
    .map((c: CheckInRecord) => ({
      date: c.date,
      didHabit: c.didHabit,
      howItWent: c.howItWent,
      reason: c.reason,
    }))

  return {
    name: profile.name,
    habit: keepPrivate(profile.habit),
    whyItMatters: keepPrivate(profile.whyItMatters),
    when: profile.when,
    streak: profile.streak,
    reflections: profile.reflections,
    today: {
      didHabit: today.didHabit,
      howItWent: today.howItWent,
      reason: today.reason,
    },
    history,
  }
}

/**
 * Call /api/reflect. Retries once silently; if both attempts fail, resolves
 * with a warm fallback message. Never throws — the check-in flow must always
 * reach the response card.
 */
export async function fetchReflection(req: ReflectRequest): Promise<ReflectResult> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch("/api/reflect", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(req),
      })
      if (!res.ok) throw new Error(`reflect api ${res.status}`)
      const data = (await res.json()) as Partial<ReflectResponse>
      const text = typeof data.response === "string" ? data.response.trim() : ""
      if (text) return { text, needsSupport: data.needsSupport === true, source: "ai" }
      throw new Error("empty reflect response")
    } catch {
      // first failure: retry silently; second: fall through to fallback
    }
  }
  return pickFallback()
}
