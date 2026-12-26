import { useEffect } from "react"
import { motion, useReducedMotion } from "motion/react"
import { Check, ChevronRight, Droplet, Flame, Leaf, Moon, ShieldCheck, Sprout } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { PlantVisual } from "@/components/PlantVisual"
import { PrivacySheet } from "@/components/PrivacySheet"
import { REVIVE_DAYS, type Growth, type GrowthStage } from "@/lib/growth"
import type { PlantType } from "@/lib/profile"

export interface HomeScreenProps {
  userName?: string
  goalName: string
  plantType: PlantType
  growth: Growth
  /** 1 on the day they onboarded */
  journeyDay: number
  checkedInToday: boolean
  onCheckIn: () => void
  onViewLog: () => void
  /** play the one-time onboarding → home reveal (plant grows, UI staggers in) */
  intro?: boolean
  /** called once the reveal finishes, so it doesn't replay */
  onIntroComplete?: () => void
}

/** Each stage's display name, the growth day it begins, and where the next starts. */
const STAGE_META: Record<GrowthStage, { label: string; start: number; next?: { label: string; at: number } }> = {
  seed: { label: "Seed", start: 1, next: { label: "Sprout", at: 4 } },
  sprout: { label: "Sprout", start: 4, next: { label: "Sapling", at: 8 } },
  sapling: { label: "Sapling", start: 8, next: { label: "Budding", at: 15 } },
  budding: { label: "Budding", start: 15, next: { label: "Flowering", at: 31 } },
  flowering: { label: "Flowering", start: 31 },
}

const days = (n: number) => `${n} day${n === 1 ? "" : "s"}`

/** e.g. "Sapling — 6 days until Budding"; just "Flowering" at the final stage. */
function stageLabel({ stage, growthDays, dormant }: Growth, journeyDay: number): string {
  const { label, next } = STAGE_META[stage]
  if (dormant) return `${label} — resting`
  if (growthDays === 0) return `Seed — Day ${journeyDay} of your journey`
  return next ? `${label} — ${days(next.at - growthDays)} until ${next.label}` : label
}

/** Progress (0–100) toward the next stage, or toward waking up while dormant. */
function progressPercent({ stage, growthDays, streak, dormant }: Growth): number {
  if (dormant) return Math.round((streak / REVIVE_DAYS) * 100)
  const { start, next } = STAGE_META[stage]
  if (!next) return 100
  return Math.round(Math.max(0, ((growthDays - start) / (next.at - start)) * 100))
}

/** A kind heads-up after missed days. Never blames, and says what to do next. */
function missedDayNotice({ dormant, grace, streak }: Growth): string | null {
  if (grace) return "You missed yesterday, and that's okay. Check in today and your streak stays safe."
  if (!dormant) return null
  return streak > 0
    ? "Your plant is starting to stir. Show up one more day in a row and it wakes up."
    : "Your plant is resting, and its roots are still strong. Show up 2 days in a row to wake it up."
}

export function HomeScreen({
  userName = "Avery",
  goalName,
  plantType,
  growth,
  journeyDay,
  checkedInToday,
  onCheckIn,
  onViewLog,
  intro = false,
  onIntroComplete,
}: HomeScreenProps) {
  const { streak, longestStreak, reflections } = growth
  const progress = progressPercent(growth)
  const notice = missedDayNotice(growth)

  const reduce = useReducedMotion() ?? false
  const revealing = intro && !reduce

  // End the one-time reveal after it plays (or immediately when reduced).
  useEffect(() => {
    if (!intro) return
    const t = setTimeout(() => onIntroComplete?.(), reduce ? 250 : 2600)
    return () => clearTimeout(t)
  }, [intro, reduce, onIntroComplete])

  // Staggered spring-in for each section during the reveal; a no-op otherwise.
  // `overshoot` gives the plant card a gentle settle (slight overshoot).
  const reveal = (delay: number, overshoot = false) =>
    revealing
      ? {
          initial: overshoot ? { opacity: 0, scale: 0.9, y: 8 } : { opacity: 0, y: 14 },
          animate: overshoot ? { opacity: 1, scale: 1, y: 0 } : { opacity: 1, y: 0 },
          transition: {
            type: "spring" as const,
            stiffness: overshoot ? 70 : 90,
            damping: overshoot ? 12 : 15,
            delay,
          },
        }
      : {}

  return (
    <div className="flex min-h-app w-full flex-col px-5 pt-[max(env(safe-area-inset-top),28px)]">
        {/* header */}
        <motion.header className="flex items-center justify-between" {...reveal(0.5)}>
          <div>
            <p className="text-sm text-muted-foreground">Welcome back,</p>
            <h1 className="font-heading text-2xl font-medium text-foreground">{userName}</h1>
          </div>
          <PrivacySheet>
            <button
              type="button"
              aria-label="Privacy and data"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary text-primary press"
            >
              <ShieldCheck className="h-5 w-5" />
            </button>
          </PrivacySheet>
        </motion.header>

        {notice && (
          <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-[var(--accent)]/15 px-4 py-3 text-sm leading-relaxed text-[oklch(0.36_0.07_60)]">
            <Moon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <p>{notice}</p>
          </div>
        )}

        {/* growth card — the anchor of the reveal, appears first */}
        <motion.div {...reveal(0.15, true)}>
        <Card className="mt-6 overflow-hidden border-none bg-card shadow-sm ring-1 ring-foreground/[0.06]">
          <CardContent className="flex flex-col items-center px-6 pb-2 pt-4">
            <div className="flex w-full items-center justify-between gap-2">
              <Badge variant="secondary" className="min-w-0 max-w-[55%] shrink justify-start rounded-full px-3 py-1 text-[0.7rem] font-medium tracking-wide text-secondary-foreground">
                <span className="truncate">{goalName}</span>
              </Badge>
              <Badge
                variant="outline"
                className="shrink-0 whitespace-nowrap rounded-full border-none bg-transparent px-0 text-[0.7rem] font-medium text-muted-foreground"
              >
                {stageLabel(growth, journeyDay)}
              </Badge>
            </div>

            <div className="aspect-square h-[clamp(9.5rem,26.5dvh,14rem)]">
              <PlantVisual
                type={plantType}
                growth={growth}
                animateIn={revealing}
                reducedMotion={reduce}
                className="h-full w-full"
              />
            </div>

            <div className="mb-1 flex w-full items-center gap-3">
              <Sprout className="h-4 w-4 shrink-0 text-[var(--sprout)]" />
              <Progress value={progress} className="h-1.5" />
              <span className="w-9 shrink-0 text-right text-xs font-medium text-muted-foreground">
                {progress}%
              </span>
            </div>
            <p className="pb-1 pt-1 text-center text-sm text-muted-foreground">
              Showing up grows it. Reflecting roots it.
            </p>
          </CardContent>
        </Card>
        </motion.div>

        {/* streak + reflection stats */}
        <motion.div className="mt-4 grid grid-cols-3 gap-3" {...reveal(0.8)}>
          <Card className="border-none bg-card shadow-sm ring-1 ring-foreground/[0.06]">
            <CardContent className="flex flex-col gap-1 px-3 py-1">
              <div className="flex items-center gap-1 text-muted-foreground">
                <Flame className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <span className="text-[0.7rem] font-medium">Streak</span>
              </div>
              <p className="font-heading text-2xl font-medium text-foreground">
                {streak} <span className="text-xs font-sans font-normal text-muted-foreground">{streak === 1 ? "day" : "days"}</span>
              </p>
            </CardContent>
          </Card>
          <Card className="border-none bg-card shadow-sm ring-1 ring-foreground/[0.06]">
            <CardContent className="flex flex-col gap-1 px-3 py-1">
              <div className="flex items-center gap-1 text-muted-foreground">
                <Droplet className="h-4 w-4 shrink-0 text-[var(--sprout)]" />
                <span className="text-[0.7rem] font-medium">Reflections</span>
              </div>
              <p className="font-heading text-2xl font-medium text-foreground">
                {reflections}
              </p>
            </CardContent>
          </Card>
          <Card className="border-none bg-card shadow-sm ring-1 ring-foreground/[0.06]">
            <CardContent className="flex flex-col gap-1 px-3 py-1">
              <div className="flex items-center gap-1 text-muted-foreground">
                <Leaf className="h-4 w-4 shrink-0 text-primary" />
                <span className="text-[0.7rem] font-medium">Longest</span>
              </div>
              <p className="font-heading text-2xl font-medium text-foreground">
                {longestStreak} <span className="text-xs font-sans font-normal text-muted-foreground">{longestStreak === 1 ? "day" : "days"}</span>
              </p>
            </CardContent>
          </Card>
        </motion.div>

        {/* spacer pushes CTA + log link down on tall screens */}
        <div className="flex-1" />

        <motion.button
          type="button"
          onClick={onViewLog}
          className="press mt-6 flex min-h-12 items-center justify-between rounded-2xl bg-secondary/60 px-4 text-sm font-medium text-secondary-foreground hover:bg-secondary"
          {...reveal(1.1)}
        >
          View growth log & streak history
          <ChevronRight className="h-4 w-4" />
        </motion.button>

        {/* stays on screen when a short phone (or Safari's toolbars) makes Home scroll */}
        <motion.div
          className="sticky bottom-0 z-10 -mx-5 bg-gradient-to-t from-background from-75% to-transparent px-5 pb-[max(env(safe-area-inset-bottom),20px)] pt-3 tall:pb-10"
          {...reveal(1.3)}
        >
          <Button
            size="cta"
            onClick={onCheckIn}
            disabled={checkedInToday}
            className="disabled:opacity-100 disabled:bg-secondary disabled:text-secondary-foreground"
          >
            {checkedInToday ? (
              <>
                Checked in <Check className="size-5" aria-hidden />
              </>
            ) : (
              "Check in for today"
            )}
          </Button>
        </motion.div>
    </div>
  )
}
