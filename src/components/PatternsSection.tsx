import type { ReactNode } from "react"
import { CalendarHeart, Clock, Sprout, Sun } from "lucide-react"
import type { CheckInRecord } from "@/lib/checkins"
import { ROOT_LEVELS } from "@/lib/growth"
import { findPatterns, untilPatterns, type Patterns } from "@/lib/patterns"
import { detectCrisis } from "@/lib/safety"

const WEEKDAYS = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"]
const ROOT_NAMES = ["No roots yet", "A first root", "Spreading roots", "Settled roots", "Deep roots"]

const days = (n: number) => `${n}\u00a0day${n === 1 ? "" : "s"}`

interface PatternsSectionProps {
  checkIns: CheckInRecord[]
  /** the time of day they picked */
  when: string
  why: string
}

/** What the check-ins add up to, in a few plain sentences. */
export function PatternsSection({ checkIns, when, why }: PatternsSectionProps) {
  const patterns = findPatterns(checkIns)
  const left = untilPatterns(checkIns)

  return (
    <section className="mt-10" aria-labelledby="patterns-title">
      <h2 id="patterns-title" className="heading text-2xl text-foreground">
        Patterns
      </h2>
      {patterns ? (
        <div className="mt-3 divide-y divide-hairline rounded-3xl bg-card px-5 shadow-raised">
          <Row icon={<CalendarHeart />} label="Consistency">
            {consistency(patterns)}
          </Row>
          {patterns.strongestDay && (
            <Row icon={<Sun />} label="Strongest day">
              {patterns.strongestDay === "steady"
                ? "Every day looks alike. You're steady across the week."
                : `${patterns.strongestDay.map((d) => WEEKDAYS[d]).join(" and ")} are when you show up most.`}
            </Row>
          )}
          {patterns.dayPart && (
            <Row icon={<Clock />} label="Time of day">
              {timing(patterns.dayPart, when)}
            </Row>
          )}
          <Row icon={<Sprout />} label="Root vitality">
            {ROOT_NAMES[patterns.roots.level]}.{" "}
            {patterns.roots.next === null
              ? "They've gone as deep as they go."
              : `${patterns.roots.next} more reflection${patterns.roots.next === 1 ? "" : "s"} until ${ROOT_NAMES[patterns.roots.level + 1].toLowerCase()}.`}
            <span className="mt-2.5 flex gap-1" aria-hidden>
              {ROOT_LEVELS.map((n, i) => (
                <span key={n} className={"h-1 flex-1 rounded-full " + (i < patterns.roots.level ? "bg-primary" : "bg-primary/12")} />
              ))}
            </span>
          </Row>
        </div>
      ) : (
        <p className="mt-3 rounded-3xl bg-well px-5 py-5 text-[0.95rem] leading-relaxed text-muted-foreground shadow-well">
          {left} more reflection{left === 1 ? "" : "s"} to unlock your patterns.
        </p>
      )}

      {/* never quote back words that worried us */}
      {why.trim() && !detectCrisis(why) && (
        <figure className="mt-8 px-3 text-center">
          <figcaption className="eyebrow">Why you started</figcaption>
          <blockquote className="heading mt-2 select-text text-xl leading-snug italic text-foreground/85">“{why.trim()}”</blockquote>
        </figure>
      )}
    </section>
  )
}

function consistency({ showedUp, honest }: Patterns): string {
  if (showedUp === 0) return `You've been honest about ${days(honest)}. That's where every root starts.`
  if (honest === 0) return `You've shown up ${days(showedUp)}.`
  return `You've shown up ${days(showedUp)}, and been honest about ${honest} more. Both feed the plant.`
}

function timing(part: string, when: string): string {
  const usual = `${part}s are when you usually check in`
  if (part === when) return `${usual}, just like you planned.`
  if (["Morning", "Afternoon", "Evening"].includes(when)) return `${usual}. You'd planned on ${when.toLowerCase()}s, but whatever works is the right time.`
  return `${usual}.`
}

function Row({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3.5 py-4">
      <span className="mt-0.5 text-primary [&_svg]:size-[1.125rem]" aria-hidden>
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="eyebrow font-sans">{label}</h3>
        <p className="mt-1 text-[0.95rem] leading-relaxed tabular-nums text-foreground/90">{children}</p>
      </div>
    </div>
  )
}
