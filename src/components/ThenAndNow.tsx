import { useRef, type ReactNode } from "react"
import { useInView, useReducedMotion } from "motion/react"
import { GroundShadow, PlantDefs, PremiumPot, SeedStage } from "@/components/PlantArt"
import { PlantVisual } from "@/components/PlantVisual"
import type { Growth } from "@/lib/growth"
import type { PlantType } from "@/lib/profile"
import { STAGE_META } from "@/lib/stages"

interface ThenAndNowProps {
  plant: PlantType
  growth: Growth
  journeyDay: number
  /** what they wrote on day one, or null when it shouldn't be shown */
  why: string | null
  /** a greenhouse plant, so "now" is the day it was harvested */
  finished: boolean
}

const count = (n: number, unit: string) => `${n}\u00a0${unit}${n === 1 ? "" : "s"}`

/** The seed they planted beside the plant it became, over the reason they gave. */
export function ThenAndNow({ plant, growth, journeyDay, why, finished }: ThenAndNowProps) {
  const reduce = useReducedMotion() ?? false
  const card = useRef<HTMLElement>(null)
  // Both sides start as the seed. The right one grows into theirs once it's on screen.
  const seen = useInView(card, { once: true, amount: 0.6 })
  const grown = seen || reduce

  return (
    <section ref={card} className="mt-4 rounded-3xl bg-card px-5 pb-6 pt-5 shadow-raised" aria-labelledby="then-now-title">
      <h3 id="then-now-title" className="heading text-center text-xl text-foreground">
        Then vs. Now
      </h3>
      <div className="mt-2 grid grid-cols-2 divide-x divide-hairline text-center">
        <Side when="Day 1" label="Seed" detail="Just an idea">
          {/* gradients are shared by the whole page, so this one uses the grown plant's colors */}
          <svg viewBox="0 0 64 66" className="h-full w-full overflow-visible" role="img" aria-label="The seed you planted">
            <PlantDefs reflections={growth.reflections} dormant={growth.dormant} />
            <GroundShadow />
            <PremiumPot reflections={0} />
            <SeedStage animate={false} />
          </svg>
        </Side>
        <Side
          when={finished ? `Harvested, day ${journeyDay}` : `Today, day ${journeyDay}`}
          label={growth.dormant ? `${STAGE_META[growth.stage].label}, resting` : STAGE_META[growth.stage].label}
          detail={count(growth.growthDays, "day") + " shown up"}
        >
          <div className="halo absolute -inset-[8%]" aria-hidden />
          <PlantVisual
            type={plant}
            growth={grown ? growth : { stage: "seed", reflections: 0, dormant: false }}
            animateIn={seen && !growth.dormant}
            alive
            reducedMotion={reduce}
            className="relative h-full w-full"
          />
        </Side>
      </div>
      {why && (
        <figure className="mt-6 border-t border-hairline pt-5 text-center">
          <figcaption className="eyebrow">Why you started</figcaption>
          <blockquote className="heading mt-2 select-text text-xl leading-snug italic text-foreground/85">“{why}”</blockquote>
        </figure>
      )}
    </section>
  )
}

function Side({ when, label, detail, children }: { when: string; label: string; detail: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-1">
      <div className="relative aspect-square w-full max-w-32">{children}</div>
      <p className="eyebrow mt-4 tabular-nums">{when}</p>
      <p className="heading mt-1 text-lg leading-tight text-foreground">{label}</p>
      <p className="mt-1 text-[0.8125rem] tabular-nums text-muted-foreground">{detail}</p>
    </div>
  )
}
