// Shared request/response shapes for the AI reflection layer.
// Used by both the client (fetch) and /api/reflect (Vercel serverless), so the
// payload stays one typed structure — easy to move to cloud storage later.
// NOTE: imports here are relative (not "@/") because api/reflect.ts imports
// this file and Vercel's esbuild doesn't resolve the Vite alias.
import { daysBetween, toDateKey, type CheckInRecord } from "./checkins"
import { growthOn } from "./growth"
import type { UserProfile } from "./profile"
import { detectCrisis } from "./safety"

/** Journey days when the AI brings back the user's original why. */
const MILESTONES = [60, 30, 14] as const
export type Milestone = (typeof MILESTONES)[number]

/** Shortest answer we ask for, so there's something real to reply to. */
export const MIN_ANSWER_LENGTH = 15

/**
 * Whether an answer is long enough to continue. Crisis language always is:
 * nobody should have to write more to reach help.
 */
export function isEnough(answer: string): boolean {
  return answer.trim().replace(/\s+/g, " ").length >= MIN_ANSWER_LENGTH || detectCrisis(answer)
}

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
  /** 1 on the day they onboarded */
  journeyDay: number
  /** set once per milestone: the AI brings back their original why */
  milestone: Milestone | null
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
  /** only "ai" replies were written by the AI, so only they carry its label */
  source: "ai" | "fallback" | "offline"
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

/** Said plainly, so nobody waits for a reply that isn't coming. Same rules as the fallbacks. */
export const OFFLINE_RESPONSE = "You're offline, so there's no reply today. What you wrote is saved right here."

function isOffline(): boolean {
  return navigator.onLine === false
}

function noReply(): ReflectResult {
  return isOffline() ? { text: OFFLINE_RESPONSE, needsSupport: false, source: "offline" } : pickFallback()
}

/** Crisis language never leaves the device, including what onboarding saved. */
function keepPrivate(text: string): string {
  return detectCrisis(text) ? "" : text
}

/** What day of the journey `dateKey` is, counting onboarding day as 1. */
export function journeyDayOn(profile: Pick<UserProfile, "onboardedAt">, dateKey: string): number {
  return Math.max(1, daysBetween(toDateKey(new Date(profile.onboardedAt)), dateKey) + 1)
}

/**
 * The milestone to mark today, if any: the latest one reached that no earlier
 * AI reply has covered. So a missed day 14 is marked on the next check-in, and
 * a reply that never arrived doesn't use the milestone up.
 */
function milestoneFor(profile: UserProfile, todayKey: string): Milestone | null {
  const reached = MILESTONES.find((m) => journeyDayOn(profile, todayKey) >= m)
  if (!reached) return null
  const covered = profile.checkIns.some(
    (c) => c.date !== todayKey && c.aiResponse && journeyDayOn(profile, c.date) >= reached,
  )
  return covered ? null : reached
}

/** Assemble the AI context from the saved profile + today's (unsaved) answers. */
export function buildReflectRequest(
  profile: UserProfile,
  today: { didHabit: boolean; howItWent: string; reason: string },
  todayKey: string,
): ReflectRequest {
  const past = profile.checkIns.filter((c) => c.date !== todayKey)
  const { streak, reflections } = growthOn(past, todayKey)
  const history = past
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
    streak,
    reflections,
    journeyDay: journeyDayOn(profile, todayKey),
    milestone: milestoneFor(profile, todayKey),
    today: {
      didHabit: today.didHabit,
      howItWent: today.howItWent,
      reason: today.reason,
    },
    history,
  }
}

// Slightly longer than the server's own limit, so its answer wins.
const TIMEOUT_MS = 9000

/**
 * Call /api/reflect. Never throws: if there's no reply it resolves with a
 * fallback line, because the check-in must always reach the next screen.
 * Only quick failures are retried. After a timeout or a rate limit, a second
 * try would just keep someone waiting.
 */
export async function fetchReflection(req: ReflectRequest): Promise<ReflectResult> {
  if (isOffline()) return noReply()
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
    try {
      const res = await fetch("/api/reflect", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(req),
        signal: controller.signal,
      })
      if (res.ok) {
        const data = (await res.json()) as Partial<ReflectResponse>
        const text = typeof data.response === "string" ? data.response.trim() : ""
        const needsSupport = data.needsSupport === true
        if (text || needsSupport) return { text, needsSupport, source: "ai" }
      } else if (res.status < 500) {
        break
      }
    } catch {
      if (controller.signal.aborted) break
    } finally {
      clearTimeout(timer)
    }
  }
  return noReply()
}
