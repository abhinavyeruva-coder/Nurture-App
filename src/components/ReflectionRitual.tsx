import type { ReactNode } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { AiLabel } from "@/components/AiLabel"
import { PlantVisual } from "@/components/PlantVisual"
import { Button } from "@/components/ui/button"
import type { Growth } from "@/lib/growth"
import { EASE } from "@/lib/motion"
import type { PlantType } from "@/lib/profile"
import type { ReflectResult } from "@/lib/reflect"

/** absorb: waiting on the AI · reply: reading it · done: the plant's answer */
export type RitualPhase = "absorb" | "reply" | "done"

interface ReflectionRitualProps {
  phase: RitualPhase
  plantType: PlantType
  /** the plant as it was before this check-in, shown until the last phase */
  before: Growth
  growth: Growth
  wokeUp: boolean
  /** short pieces of what they wrote */
  phrases: string[]
  reply: ReflectResult | null
  title: string
  subtitle: string
  /** a quiet extra under the confirmation, e.g. sharing a new stage */
  extra?: ReactNode
  onContinue: () => void
  onExit: () => void
}

/** One spring for everything the plant does here, so it feels like one object. */
const PLANT_SPRING = { type: "spring", stiffness: 70, damping: 17 } as const

/**
 * Everything after "Finish check-in", on one open canvas. The same plant stays
 * on screen throughout: it takes in their words, rises to make room for the
 * reply, then settles back to show what changed.
 */
export function ReflectionRitual({ phase, plantType, before, growth, wokeUp, phrases, reply, title, subtitle, extra, onContinue, onExit }: ReflectionRitualProps) {
  const reduce = useReducedMotion() ?? false
  const done = phase === "done"

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
      className="flex flex-1 flex-col"
    >
      <p className="sr-only" role="status">
        {phase === "absorb" ? "Taking in what you wrote" : ""}
      </p>

      <div className={"relative flex flex-1 flex-col items-center " + (phase === "reply" ? "pt-3" : "justify-center")}>
        <motion.div
          layoutId="ritual-plant"
          transition={reduce ? { duration: 0 } : PLANT_SPRING}
          className={"relative aspect-square shrink-0 " + (phase === "reply" ? "w-24 tall:w-28" : "w-64")}
        >
          <div className="halo breathe absolute -inset-[34%]" aria-hidden />
          <PlantVisual
            type={plantType}
            growth={done ? growth : before}
            animateIn={done && (growth.stage !== before.stage || wokeUp)}
            growRoots={done}
            reducedMotion={reduce}
            className="relative h-full w-full"
          />
          <AnimatePresence>
            {phase === "absorb" && <DriftingWords key="words" phrases={phrases} reduce={reduce} />}
          </AnimatePresence>
        </motion.div>

        <AnimatePresence mode="popLayout" initial={false}>
          {phase === "reply" && reply && (
            <motion.div
              key="reply"
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              className="flex w-full flex-1 flex-col items-center justify-center pb-8 pt-4"
            >
              <Note reply={reply} reduce={reduce} />
            </motion.div>
          )}
          {done && (
            <motion.div
              key="done"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.35, ease: EASE }}
              className="mt-7 flex flex-col items-center gap-2.5 text-center"
            >
              <h2 className="heading max-w-xs text-[1.75rem] leading-tight text-foreground">{title}</h2>
              <p className="max-w-[17rem] text-base text-balance text-muted-foreground">{subtitle}</p>
              {extra}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* holds the button's place from the start, so nothing shifts when it appears */}
      <div className="h-14">
        {phase !== "absorb" && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5, ease: EASE }}
          >
            <Button size="cta" onClick={done ? onExit : onContinue}>
              {done ? "Back to Home" : "Continue"}
            </Button>
          </motion.div>
        )}
      </div>
    </motion.div>
  )
}

/** The reply, set like a handwritten note: no box, just words coming into focus. */
function Note({ reply, reduce }: { reply: ReflectResult; reduce: boolean }) {
  const words = reply.text.trim().split(/\s+/)
  // Longer replies come in faster, so none takes more than about two seconds.
  const stagger = Math.min(0.05, 1.5 / words.length)
  const long = words.length > 45

  return (
    <div className="w-full max-w-[20.5rem] text-center" aria-live="polite">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.25 }}
        className="flex items-center justify-center gap-2.5"
      >
        <p className="eyebrow">{reply.source === "offline" ? "No connection" : "From your plant's corner"}</p>
        {reply.source === "ai" && <AiLabel />}
      </motion.div>
      <p
        className={
          "heading mt-5 select-text tracking-[-0.012em] text-pretty text-foreground " +
          (long ? "text-[1.1875rem] leading-[1.6]" : "text-[1.4375rem] leading-[1.52]")
        }
      >
        {words.map((word, i) => (
          <span key={i}>
            <motion.span
              className="inline-block"
              initial={reduce ? { opacity: 0 } : { opacity: 0, filter: "blur(4px)", transform: "translateY(6px)" }}
              animate={reduce ? { opacity: 1 } : { opacity: 1, filter: "blur(0px)", transform: "translateY(0px)" }}
              transition={{ duration: reduce ? 0.4 : 0.75, delay: reduce ? 0 : 0.4 + i * stagger, ease: EASE }}
            >
              {word}
            </motion.span>{" "}
          </span>
        ))}
      </p>
    </div>
  )
}

/** Where each phrase floats, in px from the middle of the plant. */
const SPOTS = [
  { x: -74, y: -178 },
  { x: 72, y: -136 },
  { x: -86, y: -92 },
  { x: 98, y: -64 },
  { x: 4, y: -226 },
]
/** The soil, in the same coordinates. */
const SOIL = { x: 0, y: 54 }

/** Seconds: one full round, the gap between phrases, and when a phrase lets go. */
const ROUND = 5.2
const GAP = 0.75
const WORD_TIME = 2.5
const LET_GO = 1.25
const MOTE_TIME = 1.7
const MOTES = 6

const at = (x: number, y: number, scale = 1) => `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${scale})`

/**
 * Their words drift near the plant, then dissolve into motes of light that
 * settle into the soil. Only opacity, blur and `transform` strings are animated,
 * which Motion hands to the browser's compositor, so it stays smooth.
 */
function DriftingWords({ phrases, reduce }: { phrases: string[]; reduce: boolean }) {
  return (
    <motion.div className="absolute left-1/2 top-1/2" exit={{ opacity: 0, transition: { duration: 0.35 } }} aria-hidden>
      {phrases.map((phrase, i) => {
        const { x, y } = SPOTS[i % SPOTS.length]
        const text = "heading absolute whitespace-nowrap text-[1.0625rem] italic text-foreground/75"
        if (reduce) {
          return (
            <motion.span
              key={phrase}
              className={text}
              style={{ transform: at(x, y) }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: i * 0.15 }}
            >
              {phrase}
            </motion.span>
          )
        }
        const start = i * GAP
        return (
          <div key={phrase}>
            <motion.span
              className={text}
              style={{ opacity: 0 }}
              animate={{
                opacity: [0, 1, 1, 0],
                filter: ["blur(5px)", "blur(0px)", "blur(0px)", "blur(6px)"],
                transform: [at(x, y + 10), at(x, y), at(x * 0.97, y + 6), at(x * 0.9, y + 20, 0.96)],
              }}
              transition={{ duration: WORD_TIME, times: [0, 0.2, 0.5, 0.82], delay: start, repeat: Infinity, repeatDelay: ROUND - WORD_TIME, ease: "easeInOut" }}
            >
              {phrase}
            </motion.span>
            {Array.from({ length: MOTES }, (_, m) => {
              // Spread along the phrase, with a little fixed unevenness.
              const from = x + (m / (MOTES - 1) - 0.5) * Math.min(phrase.length * 7.4, 130)
              const jitter = ((i * 7 + m * 13) % 9) - 4
              return (
                <motion.span
                  key={m}
                  className={"absolute size-[5px] rounded-full " + (m % 3 === 2 ? "mote-dew" : "mote-light")}
                  style={{ opacity: 0 }}
                  animate={{
                    opacity: [0, 1, 0.95, 0],
                    transform: [
                      at(from, y + 8 + jitter, 0.4),
                      at(from + jitter * 1.6, y + 16 - jitter, 1.1),
                      at(from * 0.42 + jitter * 2, (y + SOIL.y) / 2 + 12, 1),
                      at(SOIL.x + jitter * 3.4, SOIL.y, 0.5),
                    ],
                  }}
                  transition={{
                    duration: MOTE_TIME,
                    times: [0, 0.24, 0.62, 1],
                    delay: start + LET_GO + m * 0.06,
                    repeat: Infinity,
                    repeatDelay: ROUND - MOTE_TIME,
                    ease: "easeInOut",
                  }}
                />
              )
            })}
          </div>
        )
      })}
    </motion.div>
  )
}
