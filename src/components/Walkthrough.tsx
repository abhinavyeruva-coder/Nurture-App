import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { motion, useReducedMotion } from "motion/react"
import { ArrowLeft, Check, PenLine } from "lucide-react"
import { FocusWords } from "@/components/FocusWords"
import { OneRoot } from "@/components/OneRoot"
import { GroundShadow, PlantDefs, PlantStageBody, PremiumPot } from "@/components/PlantArt"
import { PlantVisual } from "@/components/PlantVisual"
import { StepDots } from "@/components/StepDots"
import { ON_SHELF, SunlitShelf } from "@/components/SunlitShelf"
import { Button } from "@/components/ui/button"
import { playSound } from "@/lib/sound"

interface CardProps {
  /** true from the first time the card is on screen */
  play: boolean
  reduce: boolean
}

const CARDS: { title: string; copy: string; Visual: (props: CardProps) => ReactNode }[] = [
  { title: "One habit, one plant", copy: "Pick one habit. Showing up each day grows your plant.", Visual: Growing },
  {
    title: "Why one habit works",
    copy: "Juggling five leads to burnout. Showing up for one, and reflecting honestly when you slip, builds the daily cue and identity that make it stick.",
    Visual: Comparing,
  },
  { title: "Honesty grows roots", copy: "Missed a day? No shame. Reflecting honestly still deepens your roots.", Visual: Rooting },
  { title: "An AI friend who remembers", copy: "A quiet AI friend checks in with you, spots your patterns, and keeps you honest.", Visual: Remembering },
  { title: "A greenhouse to fill", copy: "At full bloom (Day\u00a031), your plant moves to your sunlit shelf, and you start your next habit.", Visual: Graduating },
]
export const LAST_CARD = CARDS.length - 1

interface WalkthroughProps {
  /** the card to open on, for people coming back to it */
  startAt: number
  onBack: () => void
  onSkip: () => void
  onDone: () => void
}

/**
 * How Nurture works, in five cards. Swiping is the browser's own scroll
 * snapping, so it feels like the rest of the phone. Each picture plays once,
 * the first time it's seen.
 */
export function Walkthrough({ startAt, onBack, onSkip, onDone }: WalkthroughProps) {
  const reduce = useReducedMotion() ?? false
  const [index, setIndex] = useState(startAt)
  const [seen, setSeen] = useState(startAt)
  const track = useRef<HTMLDivElement>(null)
  // Where a button is taking us. The dots go straight there instead of following the scroll.
  const heading = useRef<number | null>(null)

  const show = (i: number) => {
    if (i !== index) playSound("card", { step: i, way: i > index ? 1 : -1 })
    setIndex(i)
    setSeen((s) => Math.max(s, i))
  }
  const go = (i: number) => {
    const el = track.current
    if (!el) return
    heading.current = i
    show(i)
    el.scrollTo({ left: i * el.clientWidth, behavior: reduce ? "auto" : "smooth" })
  }
  const follow = () => {
    const el = track.current
    if (!el || el.clientWidth === 0) return
    const at = Math.min(LAST_CARD, Math.max(0, Math.round(el.scrollLeft / el.clientWidth)))
    if (heading.current === null) show(at)
    else if (at === heading.current) heading.current = null
  }

  useLayoutEffect(() => {
    const el = track.current
    if (el) el.scrollLeft = startAt * el.clientWidth
  }, [startAt])

  return (
    <div className="flex flex-1 flex-col">
      <div className="relative z-10 flex h-11 items-center">
        <div className="flex flex-1">
          <button
            type="button"
            aria-label="Back"
            data-tap={index === 0 ? undefined : "none"}
            onClick={() => (index === 0 ? onBack() : go(index - 1))}
            className="press -ml-2 flex size-11 items-center justify-center rounded-full text-foreground/70 hover:bg-secondary"
          >
            <ArrowLeft className="size-5" />
          </button>
        </div>
        <StepDots count={CARDS.length} current={index} />
        <div className="flex flex-1 justify-end">
          <button type="button" onClick={onSkip} className="press mr-7 min-h-11 rounded-full px-3 text-sm font-medium text-muted-foreground">
            Skip
          </button>
        </div>
      </div>
      <p className="sr-only" role="status">{`${index + 1} of ${CARDS.length}: ${CARDS[index].title}`}</p>

      {/* runs up behind the header, so the light behind a plant fades out instead of being cut off */}
      <div
        ref={track}
        onScroll={follow}
        onPointerDown={() => (heading.current = null)}
        role="group"
        aria-label="How Nurture works"
        tabIndex={0}
        className="-mx-5 -mt-18 flex flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        {CARDS.map(({ title, copy, Visual }, i) => (
          <section key={title} className="flex w-full shrink-0 snap-center snap-always flex-col items-center justify-center px-5 pt-18 text-center">
            {/* the same height on every card, so the words don't move between them */}
            <div className="flex h-[clamp(15rem,calc(var(--app-height,100dvh)*0.42),24rem)] w-full flex-col items-center justify-end">
              <Visual play={i <= seen} reduce={reduce} />
            </div>
            <div className="mt-6 min-h-38 tall:mt-8">
              <h2 className="heading text-[1.75rem] leading-tight text-foreground">{title}</h2>
              <p className="mx-auto mt-3 max-w-[19rem] text-base leading-relaxed text-balance text-muted-foreground">{copy}</p>
            </div>
          </section>
        ))}
      </div>

      {/* turning a card has a sound of its own */}
      <Button size="cta" data-tap={index === LAST_CARD ? undefined : "none"} data-step={index} onClick={() => (index === LAST_CARD ? onDone() : go(index + 1))}>
        {index === LAST_CARD ? "Set up my plant" : "Next"}
      </Button>
    </div>
  )
}

/** True `ms` after `play` is, or right away with reduced motion. */
function useAfter(play: boolean, ms: number, reduce: boolean): boolean {
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (!play || reduce) return
    const t = setTimeout(() => setDone(true), ms)
    return () => clearTimeout(t)
  }, [play, ms, reduce])
  return done || reduce
}

type Day = "yes" | "no"

/** A week of check-ins, marked like the Growth Log. `at` is when each day lands, in ms. */
function Week({ days, at, play }: { days: Day[]; at: number[]; play: boolean }) {
  return (
    <div className="mt-6 flex gap-1.5" aria-hidden>
      {days.map((day, i) => (
        <span key={i} className="relative size-8 rounded-xl bg-well shadow-well">
          {play && (
            <span
              className={
                "arrive absolute inset-0 flex items-center justify-center rounded-xl " +
                (day === "yes"
                  ? "bg-[oklch(0.86_0.06_140)] text-[oklch(0.30_0.06_150)]"
                  : "border-[1.5px] border-[oklch(0.60_0.12_45/0.6)] bg-[oklch(0.95_0.025_60)] text-[oklch(0.46_0.11_45)]")
              }
              style={{ animationDelay: `${at[i]}ms` }}
            >
              {day === "yes" ? <Check className="size-4" /> : <PenLine className="size-3.5" />}
            </span>
          )}
        </span>
      ))}
    </div>
  )
}

/** The plant and its light, a little closer than on Home so the pot reads clearly. */
function Close({ children }: { children: ReactNode }) {
  return (
    <div className="relative aspect-square h-[clamp(10rem,calc(var(--app-height,100dvh)*0.32),17rem)]">
      <div className="halo breathe absolute -inset-[16%]" aria-hidden />
      <div className="absolute inset-0 origin-bottom scale-[1.28]">{children}</div>
    </div>
  )
}

/** Days land one by one, and the fourth brings the plant up, as it does in the app. */
function Growing({ play, reduce }: CardProps) {
  const up = useAfter(play, 1250, reduce)
  return (
    <>
      <Close>
        <PlantVisual type="flower" growth={{ stage: up ? "sprout" : "seed", reflections: 0, dormant: false }} animateIn={up} vivid alive reducedMotion={reduce} className="h-full w-full" />
      </Close>
      <Week play={play} days={["yes", "yes", "yes", "yes", "yes", "yes", "yes"]} at={[300, 530, 760, 990, 1500, 1720, 1940]} />
    </>
  )
}

/** Everyone's first instinct is to fix five things at once. Shown honestly: it wears you out. */
function Comparing({ play, reduce }: CardProps) {
  const grown = useAfter(play, 1250, reduce)
  return (
    <div className="w-[min(100%,20.5rem,calc(var(--app-height,100dvh)*0.48))]">
      <div className="overflow-hidden rounded-3xl bg-card shadow-raised">
        <OneRoot up={play} grown={grown} reduce={reduce} />
      </div>
      <div className="mt-3 grid grid-cols-2 text-sm">
        <p className="text-muted-foreground">Five at once</p>
        <p className="font-semibold text-foreground">One, for 31 days</p>
      </div>
    </div>
  )
}

/** The same plant a day on: a missed day lands, and its roots light up and reach down. */
function Rooting({ play, reduce }: CardProps) {
  const deeper = useAfter(play, 900, reduce)
  return (
    <>
      <Close>
        <PlantVisual type="flower" growth={{ stage: "sprout", reflections: deeper ? 11 : 3, dormant: false }} glowRoots={deeper && !reduce} vivid alive reducedMotion={reduce} className="h-full w-full" />
      </Close>
      <Week play={play} days={["yes", "yes", "yes", "yes", "no", "yes", "yes"]} at={[0, 0, 0, 0, 560, 2300, 2520]} />
    </>
  )
}

/** Made up, and labelled that way: the "AI" tag is only for words the AI really wrote. */
const SAMPLE = {
  wrote: "Too tired after practice again.",
  reply: "That's three Tuesdays practice has worn you out. What if Tuesdays were just one page?",
}

/** A reply like the ones after a check-in. */
function Remembering({ play, reduce }: CardProps) {
  return (
    <div className="relative my-auto w-full max-w-[20rem]">
      <div className="halo absolute -inset-x-[12%] -inset-y-[30%]" aria-hidden />
      <figure className="relative rounded-3xl bg-card px-6 pb-7 pt-5 shadow-raised">
        <figcaption className="flex items-center justify-between">
          <span className="eyebrow">From your plant's corner</span>
          <span className="text-xs text-muted-foreground">Example</span>
        </figcaption>
        <p className="mt-4 rounded-2xl bg-well px-4 py-2.5 text-left text-sm leading-relaxed text-muted-foreground shadow-well">
          <span className="sr-only">You wrote: </span>
          {SAMPLE.wrote}
        </p>
        <p className="heading mt-5 text-left text-[1.375rem] leading-[1.42] tracking-[-0.012em] text-pretty text-foreground">
          <FocusWords text={SAMPLE.reply} reduce={reduce} play={play} delay={0.55} />
        </p>
      </figure>
    </div>
  )
}

/** A finished plant is set down on the shelf, and gets the label it'll have there. */
function Graduating({ play, reduce }: CardProps) {
  const settled = useAfter(play, 1150, reduce)
  const lifted = reduce ? { opacity: 0 } : { opacity: 0, transform: "translate(-38%, -20%) rotate(-7deg)" }
  const placed = reduce ? { opacity: 1 } : { opacity: 1, transform: "translate(0%, 0%) rotate(0deg)" }
  return (
    <>
      <SunlitShelf className="w-[min(100%,calc(var(--app-height,100dvh)*0.355))]">
        <motion.div
          className={ON_SHELF + " origin-bottom"}
          initial={lifted}
          animate={play ? placed : lifted}
          transition={{ type: "spring", stiffness: 58, damping: 12.5, delay: reduce ? 0 : 0.4, opacity: { duration: 0.35, delay: reduce ? 0 : 0.4 } }}
        >
          <svg viewBox="0 0 64 66" className="block w-full overflow-visible" aria-hidden>
            <PlantDefs reflections={15} />
            <GroundShadow />
            <PremiumPot reflections={15} />
            <PlantStageBody type="flower" stage="flowering" animate={false} />
          </svg>
        </motion.div>
      </SunlitShelf>
      <div className={"transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none " + (settled ? "" : "translate-y-1.5 opacity-0")}>
        <p className="heading text-base leading-tight text-foreground">Read before bed</p>
        <p className="mt-0.5 text-[0.8125rem] tabular-nums text-muted-foreground">31 days</p>
      </div>
    </>
  )
}
