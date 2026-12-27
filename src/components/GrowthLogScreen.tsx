import { useMemo, useState } from "react"
import { motion, useReducedMotion } from "motion/react"
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react"
import { AiLabel } from "@/components/AiLabel"
import { BottomSheet } from "@/components/BottomSheet"
import { PatternsSection } from "@/components/PatternsSection"
import type { Growth } from "@/lib/growth"
import { EASE } from "@/lib/motion"
import type { PlantType } from "@/lib/profile"
import {
  type CheckInRecord,
  toDateKey,
  fromDateKey,
} from "@/lib/checkins"

interface GrowthLogScreenProps {
  goalName: string
  when: string
  why: string
  entries: CheckInRecord[]
  plant: PlantType
  /** the plant as of `today` */
  growth: Growth
  journeyDay: number
  /** a greenhouse plant, looked back on */
  finished?: boolean
  /** today's date key; for a greenhouse plant, the day it was harvested */
  today: string
  onBack: () => void
}

// Filled for Yes, outlined for No, so the two don't rely on red and green alone.
const YES_TILE = "bg-[oklch(0.62_0.13_142/0.24)] text-[oklch(0.30_0.06_150)]"
const NO_TILE = "border-[1.5px] border-[oklch(0.60_0.12_45/0.5)] bg-[oklch(0.60_0.12_45/0.07)] text-[oklch(0.46_0.11_45)]"

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"]

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]

function formatLongDate(key: string): string {
  return fromDateKey(key).toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  })
}

export function GrowthLogScreen({ goalName, when, why, entries, plant, growth, journeyDay, finished = false, today, onBack }: GrowthLogScreenProps) {
  // First day of the month currently in view; starts on the month containing today.
  const [viewMonth, setViewMonth] = useState(() => {
    const now = fromDateKey(today)
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  // Which way the last month change went; 0 until there's been one.
  const [turned, setTurned] = useState(0)
  const reduce = useReducedMotion() ?? false
  const [selectedKey, setSelectedKey] = useState<string | null>(null)

  const byDate = useMemo(() => {
    const map = new Map<string, CheckInRecord>()
    for (const e of entries) map.set(e.date, e)
    return map
  }, [entries])

  const year = viewMonth.getFullYear()
  const month = viewMonth.getMonth()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const leadingBlanks = new Date(year, month, 1).getDay() // 0 = Sunday

  // Monthly tally for the summary line under the header.
  const { showedUp, reflected } = useMemo(() => {
    let s = 0
    let r = 0
    for (let d = 1; d <= daysInMonth; d++) {
      const rec = byDate.get(toDateKey(new Date(year, month, d)))
      if (!rec) continue
      if (rec.didHabit) s++
      else r++
    }
    return { showedUp: s, reflected: r }
  }, [byDate, year, month, daysInMonth])

  const cells: (number | null)[] = [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]

  const changeMonth = (by: 1 | -1) => {
    setTurned(by)
    setViewMonth(new Date(year, month + by, 1))
  }
  // Days arrive in one quick wave when the log opens, with the gaps closing up as it goes.
  const marked = [...Array(daysInMonth).keys()].map((d) => toDateKey(new Date(year, month, d + 1))).filter((k) => byDate.has(k))
  const waveDelay = (key: string) => {
    const t = marked.indexOf(key) / Math.max(marked.length - 1, 1)
    return `${Math.round(90 + 200 * Math.sqrt(t))}ms`
  }

  const selected = selectedKey ? byDate.get(selectedKey) : undefined

  return (
    <div className="relative flex min-h-app w-full flex-col px-5 pb-10 pt-[max(env(safe-area-inset-top),28px)]">
      {/* header */}
      <header className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Back"
          data-tap="back"
          onClick={onBack}
          className="press -ml-2 flex size-11 shrink-0 items-center justify-center rounded-full text-foreground/70 hover:bg-secondary"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="heading text-[1.75rem] leading-tight text-foreground">Your Growth</h1>
          <p className="eyebrow mt-0.5 truncate">{goalName}</p>
        </div>
      </header>

      {/* month nav */}
      <div className="mt-7 flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous month"
          data-tap="flick"
          data-step={3}
          onClick={() => changeMonth(-1)}
          className="press flex size-11 items-center justify-center rounded-full text-foreground/60 hover:bg-secondary"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="text-center">
          <p className="heading text-xl tabular-nums text-foreground">
            {MONTH_NAMES[month]} {year}
          </p>
        </div>
        <button
          type="button"
          aria-label="Next month"
          data-tap="flick"
          data-step={5}
          onClick={() => changeMonth(1)}
          className="press flex size-11 items-center justify-center rounded-full text-foreground/60 hover:bg-secondary"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* calendar */}
      <div className="mt-3 rounded-3xl bg-card px-2 pb-2.5 pt-4 shadow-raised">
        <div className="grid grid-cols-7">
          {WEEKDAYS.map((d, i) => (
            <div
              key={i}
              className="eyebrow pb-1.5 text-center"
            >
              {d}
            </div>
          ))}
        </div>
        <motion.div
          key={`${year}-${month}`}
          className="grid grid-cols-7"
          initial={turned ? { opacity: 0, transform: `translateX(${reduce ? 0 : turned * 22}px)` } : false}
          animate={{ opacity: 1, transform: "translateX(0px)" }}
          transition={{ duration: 0.28, ease: EASE }}
        >
          {cells.map((day, i) => {
            if (day === null) return <div key={`b${i}`} aria-hidden />

            const key = toDateKey(new Date(year, month, day))
            const rec = byDate.get(key)
            const isToday = key === today

            // The tile is inset so the whole 44px+ cell can be tapped.
            const tile =
              "absolute inset-[3px] flex items-center justify-center rounded-xl text-sm tabular-nums" +
              (isToday ? " font-semibold ring-[1.5px] ring-primary/50" : "")

            if (!rec) {
              // Empty day — neutral, not tappable.
              return (
                <div key={key} className="relative aspect-square">
                  <span className={tile + (key > today ? " text-muted-foreground/85" : isToday ? " text-foreground" : " text-muted-foreground")}>{day}</span>
                </div>
              )
            }

            return (
              <button
                key={key}
                type="button"
                data-tap="flick"
                onClick={() => setSelectedKey(key)}
                aria-label={`${formatLongDate(key)}, ${rec.didHabit ? "showed up" : "reflected"}`}
                className="press relative aspect-square rounded-xl"
              >
                <span
                  className={`${tile} font-medium ${rec.didHabit ? YES_TILE : NO_TILE} ${turned ? "" : "arrive"}`}
                  style={turned ? undefined : { animationDelay: waveDelay(key) }}
                >
                  {day}
                </span>
              </button>
            )
          })}
        </motion.div>
      </div>

      {/* legend */}
      <div className="mt-5 flex items-center justify-center gap-6 text-xs text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--sprout)]" />
          Showed up
        </span>
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-[var(--clay)]" />
          Reflected
        </span>
      </div>

      {/* monthly summary */}
      <p className="mx-auto mt-5 max-w-[18rem] text-balance text-center text-[0.95rem] leading-relaxed tabular-nums text-muted-foreground">
        This month you showed up{" "}
        <span className="font-semibold text-foreground">{showedUp}{"\u00a0"}day{showedUp === 1 ? "" : "s"}</span>
        {reflected > 0 && (
          <>
            {" "}and reflected on{" "}
            <span className="font-semibold text-foreground">{reflected}{"\u00a0"}day{reflected === 1 ? "" : "s"}</span>
          </>
        )}
        .
      </p>

      <PatternsSection checkIns={entries} when={when} why={why} plant={plant} growth={growth} journeyDay={journeyDay} finished={finished} />

      <BottomSheet
        open={selected !== undefined}
        onOpenChange={(open) => !open && setSelectedKey(null)}
        title={selected ? formatLongDate(selected.date) : ""}
        closeLabel="Back to log"
        badge={
          selected && (
            <span
              className={
                "shrink-0 rounded-full px-3 py-1 text-xs font-medium " +
                (selected.didHabit
                  ? "bg-[oklch(0.62_0.13_142/0.18)] text-[oklch(0.30_0.06_150)]"
                  : "bg-[oklch(0.60_0.12_45/0.16)] text-[oklch(0.46_0.11_45)]")
              }
            >
              {selected.didHabit ? "Showed up" : "Reflected"}
            </span>
          )
        }
      >
        {selected && (
          <div className="divide-y divide-hairline *:py-5 *:first:pt-0 *:last:pb-0">
            <Answer question={selected.didHabit ? "How did it feel?" : "What got in the way?"} text={selected.howItWent} />
            {selected.reason && (
              <Answer
                question={selected.didHabit ? "What helped you show up?" : "What would make tomorrow different?"}
                text={selected.reason}
              />
            )}
            {selected.aiResponse && <Answer question="From your plant's corner" text={selected.aiResponse} ai />}
          </div>
        )}
      </BottomSheet>
    </div>
  )
}

function Answer({ question, text, ai = false }: { question: string; text: string; ai?: boolean }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <p className="eyebrow">{question}</p>
        {ai && <AiLabel />}
      </div>
      <p className={"mt-1.5 leading-relaxed text-foreground/90 " + (ai ? "heading text-lg tracking-[-0.01em] text-pretty" : "text-[0.95rem]")}>{text}</p>
    </div>
  )
}
