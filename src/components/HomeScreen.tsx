import { Suspense, lazy, useEffect, useState, type CSSProperties } from "react"
import { motion, useReducedMotion } from "motion/react"
import { Check, ChevronRight, Droplet, Flame, Leaf, Moon, Settings, Share, type LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { GreenhouseIcon } from "@/components/GreenhouseIcon"
import { PlantVisual } from "@/components/PlantVisual"
import type { SettingsProps } from "@/components/SettingsSheet"
import { ShareButton } from "@/components/ShareButton"
import { StageProgress } from "@/components/StageProgress"
import { HALO } from "@/lib/daylight"
import { REVIVE_DAYS, type Growth } from "@/lib/growth"
import { canHarvest } from "@/lib/greenhouse"
import type { PlantType } from "@/lib/profile"
import { STAGE_META } from "@/lib/stages"
import { useDaylight } from "@/lib/useDaylight"

const SettingsSheet = lazy(() => import("@/components/SettingsSheet"))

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
  onViewGreenhouse: () => void
  onHarvest: () => void
  settings: SettingsProps
  /** play the one-time onboarding → home reveal (plant grows, UI staggers in) */
  intro?: boolean
  /** called once the reveal finishes, so it doesn't replay */
  onIntroComplete?: () => void
}

const HEADER_BUTTON = "press flex size-11 shrink-0 items-center justify-center rounded-full bg-card text-primary shadow-raised"

const days = (n: number) => `${n} day${n === 1 ? "" : "s"}`

/** The number under the progress bar: what's left, e.g. "6 days until Budding". */
function stageDetail({ stage, growthDays, dormant }: Growth, journeyDay: number): string {
  const { next } = STAGE_META[stage]
  if (dormant) return "Resting"
  if (growthDays === 0) return `Day ${journeyDay} of your journey`
  return next ? `${days(next.at - growthDays)} until ${next.label}` : "Fully grown"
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
  onViewGreenhouse,
  onHarvest,
  settings,
  intro = false,
  onIntroComplete,
}: HomeScreenProps) {
  const { streak, longestStreak, reflections } = growth
  const progress = progressPercent(growth)
  const notice = missedDayNotice(growth)
  const sun = HALO[useDaylight()]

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
        <motion.header className="flex items-center justify-between gap-4" {...reveal(0.5)}>
          <div className="min-w-0">
            <p className="eyebrow">Welcome back</p>
            <h1 className="heading truncate text-[1.75rem] leading-tight text-foreground">{userName}</h1>
          </div>
          <div className="flex shrink-0 gap-2">
            {/* not on day one, when there's nothing to show yet, or while it's resting */}
            {growth.growthDays > 0 && !growth.dormant && (
              <ShareButton plantType={plantType} growth={growth} habit={goalName} label="Share your plant" className={HEADER_BUTTON}>
                <Share className="size-[1.125rem]" />
              </ShareButton>
            )}
            <button type="button" aria-label="Greenhouse" data-tap="open" data-step={4} onClick={onViewGreenhouse} className={HEADER_BUTTON}>
              <GreenhouseIcon className="size-[1.1875rem]" />
            </button>
            <SettingsButton {...settings} />
          </div>
        </motion.header>

        {notice && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-accent/12 px-4 py-3 text-sm leading-relaxed text-[oklch(0.36_0.07_60)] shadow-[0_0_0_1px_var(--hairline)]">
            <Moon className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p>{notice}</p>
          </div>
        )}

        {/* the plant stands on the page itself, with nothing boxed around it */}
        <motion.section className="flex flex-1 flex-col items-center justify-center py-4" {...reveal(0.15, true)}>
          <div className={"relative aspect-square " + (notice ? "h-[clamp(9rem,calc(var(--app-height,100dvh)*0.27),16rem)]" : "h-[clamp(10rem,calc(var(--app-height,100dvh)*0.33),19rem)]")}>
            <div className={"halo breathe absolute -inset-[16%] " + (growth.dormant ? "saturate-50" : "")} style={{ "--halo-core": sun.core, "--halo-edge": sun.edge } as CSSProperties} aria-hidden />
            <PlantVisual
              type={plantType}
              growth={growth}
              animateIn={revealing}
              alive="tap"
              reducedMotion={reduce}
              className="relative h-full w-full"
            />
          </div>

          <p className="eyebrow mt-5 max-w-[18rem] truncate">{goalName}</p>
          <h2 className="heading mt-1 text-[1.75rem] leading-tight text-foreground">{STAGE_META[growth.stage].label}</h2>

          {canHarvest(growth) ? (
            <>
              <p className="mt-1 text-sm text-muted-foreground">Fully grown, after {growth.growthDays} days of showing up</p>
              <button
                type="button"
                data-tap="open"
                data-step={4}
                onClick={onHarvest}
                className="press mt-3 flex min-h-11 items-center gap-2 rounded-full bg-card px-5 text-sm font-semibold text-primary shadow-raised"
              >
                <GreenhouseIcon className="size-4" />
                Move to your greenhouse
              </button>
            </>
          ) : (
            <div className="mt-6 w-full max-w-[15rem]">
              <StageProgress value={progress} label={growth.dormant ? "Progress to waking up" : "Progress to the next stage"} resting={growth.dormant} />
              <div className="mt-2 flex justify-between gap-3 text-[0.8125rem] font-medium tabular-nums text-muted-foreground">
                <span>{stageDetail(growth, journeyDay)}</span>
                <span>{progress}%</span>
              </div>
            </div>
          )}
        </motion.section>

        {/* everything else lives on one quiet surface */}
        <motion.section className="rounded-3xl bg-card shadow-raised" aria-label="Your progress" {...reveal(0.8)}>
          <p className="px-4 pt-4 text-center text-sm text-muted-foreground">Showing up grows it. Reflecting roots it.</p>
          <dl className="grid grid-cols-3 divide-x divide-hairline py-3.5">
            <Stat icon={Flame} color="text-accent" label="Streak" value={streak} unit="day" />
            <Stat icon={Droplet} color="text-sprout" label="Reflections" value={reflections} />
            <Stat icon={Leaf} color="text-primary" label="Longest" value={longestStreak} unit="day" />
          </dl>
          <button
            type="button"
            data-tap="open"
            onClick={onViewLog}
            className="press flex min-h-12 w-full items-center justify-between rounded-b-3xl border-t border-hairline px-5 text-sm font-medium text-foreground hover:bg-well/60"
          >
            View growth log
            <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
          </button>
        </motion.section>

        {/* stays on screen when a short phone (or Safari's toolbars) makes Home scroll */}
        <motion.div
          className="sticky bottom-0 z-10 -mx-5 bg-gradient-to-t from-background from-75% to-transparent px-5 pb-[max(env(safe-area-inset-bottom),20px)] pt-4 tall:pb-10"
          {...reveal(1.3)}
        >
          <Button
            size="cta"
            data-step={0}
            onClick={onCheckIn}
            disabled={checkedInToday}
            className="disabled:bg-well disabled:text-secondary-foreground disabled:opacity-100 disabled:shadow-well"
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

function SettingsButton(props: SettingsProps) {
  const [open, setOpen] = useState(false)
  const [used, setUsed] = useState(false)
  return (
    <>
      <button
        type="button"
        aria-label="Settings"
        aria-haspopup="dialog"
        onClick={() => {
          setUsed(true)
          setOpen(true)
        }}
        className={HEADER_BUTTON}
      >
        <Settings className="size-[1.125rem]" />
      </button>
      {used && (
        <Suspense>
          <SettingsSheet {...props} open={open} onOpenChange={setOpen} />
        </Suspense>
      )}
    </>
  )
}

/** One number, with its unit read out properly by screen readers. */
function Stat({ icon: Icon, color, label, value, unit }: { icon: LucideIcon; color: string; label: string; value: number; unit?: string }) {
  return (
    <div className="flex flex-col-reverse items-center gap-0.5 px-1 text-center">
      <dt className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
        <Icon className={"size-3.5 shrink-0 " + color} aria-hidden />
        {label}
      </dt>
      <dd className="heading text-[1.75rem] leading-tight tabular-nums text-foreground">
        {value}
        {unit && <span className="ml-1 font-sans text-xs font-normal tracking-normal text-muted-foreground">{value === 1 ? unit : unit + "s"}</span>}
      </dd>
    </div>
  )
}
