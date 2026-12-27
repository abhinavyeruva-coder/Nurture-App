import { useEffect, useState, type ReactNode } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { AiLabel } from "@/components/AiLabel"
import { FocusWords } from "@/components/FocusWords"
import { LeafSpiral } from "@/components/LeafSpiral"
import { PlantVisual } from "@/components/PlantVisual"
import { DROP_GAPS, FALL, Watering } from "@/components/Watering"
import { Button } from "@/components/ui/button"
import type { Growth } from "@/lib/growth"
import { EASE } from "@/lib/motion"
import type { PlantType } from "@/lib/profile"
import type { ReflectResult } from "@/lib/reflect"
import { buzz, playSound, startThinking, stopThinking } from "@/lib/sound"

/** absorb: waiting on the AI · reply: reading it · done: the plant's answer */
export type RitualPhase = "absorb" | "reply" | "done"

interface ReflectionRitualProps {
  phase: RitualPhase
  plantType: PlantType
  /** a Yes waters the plant; a No sends its roots deeper */
  didHabit: boolean
  /** the plant as it was before this check-in, shown until the last phase */
  before: Growth
  growth: Growth
  wokeUp: boolean
  reply: ReflectResult | null
  title: string
  subtitle: string
  /** something under the confirmation, e.g. sharing a milestone. Arrives once the plant has changed */
  extra?: ReactNode
  onContinue: () => void
  onExit: () => void
}

/** One spring for everything the plant does here, so it feels like one object. */
const PLANT_SPRING = { type: "spring", stiffness: 70, damping: 17 } as const

/**
 * Everything after "Finish check-in", on one open canvas. The same plant stays
 * on screen throughout: leaves circle it while the AI thinks, it rises to make
 * room for the reply, then settles back to show what changed.
 */
export function ReflectionRitual({ phase, plantType, didHabit, before, growth, wokeUp, reply, title, subtitle, extra, onContinue, onExit }: ReflectionRitualProps) {
  const reduce = useReducedMotion() ?? false
  const done = phase === "done"

  // The plant glides back first. Then the water lands, or the light reaches the
  // roots, and only then does anything change: cause before effect.
  const [changed, setChanged] = useState(false)
  useEffect(() => {
    if (!done) return
    const t = setTimeout(() => setChanged(true), reduce ? 0 : (didHabit ? ARRIVE + FALL + 0.15 : ARRIVE) * 1000)
    return () => clearTimeout(t)
  }, [done, didHabit, reduce])
  const newPlant = growth.stage !== before.stage || wokeUp

  // A breeze for as long as the leaves circle, settling into a chord as the reply opens.
  useEffect(() => {
    if (phase === "absorb") {
      startThinking()
      return () => stopThinking()
    }
    if (phase === "reply") playSound("reveal")
  }, [phase])

  // Heard as they're seen: each drop as it lands, then the chime as the new plant comes up.
  useEffect(() => {
    if (!done || !didHabit) return
    const t = setTimeout(
      () => {
        // a new stage has its own music, so the water leaves room for it
        playSound("water", { drops: reduce ? [0] : DROP_GAPS, plain: newPlant })
        buzz(10)
      },
      reduce ? 0 : (ARRIVE + FALL) * 1000,
    )
    return () => clearTimeout(t)
  }, [done, didHabit, newPlant, reduce])
  useEffect(() => {
    if (!changed || !newPlant) return
    const t = setTimeout(() => {
      playSound("bloom")
      buzz([10, 70, 16])
    }, 350)
    return () => clearTimeout(t)
  }, [changed, newPlant])
  // A No gets something just as warm: two low notes coming home while the light goes down the roots.
  useEffect(() => {
    if (changed && !didHabit) playSound("roots")
  }, [changed, didHabit])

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
          {/* always drawn at 256px and scaled down, so everything around the plant shrinks with it */}
          <div className={"absolute left-1/2 top-1/2 size-64 -translate-1/2 [perspective:560px] " + (phase === "reply" ? "scale-[0.375] tall:scale-[0.4375]" : "")}>
            <div className="space-3d relative h-full w-full">
              <PlantVisual
                type={plantType}
                growth={changed ? growth : before}
                animateIn={changed && newPlant}
                glowRoots={changed && !didHabit}
                perk={changed && didHabit && !newPlant}
                alive
                reducedMotion={reduce}
                className="relative h-full w-full"
              />
              <AnimatePresence>
                {phase === "absorb" && <LeafSpiral key="leaves" type={plantType} young={before.stage === "seed"} reduce={reduce} />}
              </AnimatePresence>
              {done && didHabit && !reduce && <Watering start={ARRIVE} />}
            </div>
          </div>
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
              {extra && (
                <motion.div
                  initial={false}
                  animate={changed ? { opacity: 1, transform: "translateY(0px)" } : { opacity: 0, transform: reduce ? "translateY(0px)" : "translateY(8px)" }}
                  transition={{ duration: 0.5, delay: reduce ? 0 : 0.45, ease: EASE }}
                  inert={!changed}
                >
                  {extra}
                </motion.div>
              )}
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
            <Button
              size="cta"
              onClick={done ? onExit : onContinue}
            >
              {done ? "Back to Home" : "Continue"}
            </Button>
          </motion.div>
        )}
      </div>
    </motion.div>
  )
}

/** Seconds for the plant to be back in the middle of the screen. */
const ARRIVE = 0.6

/** The reply, set like a handwritten note: no box, just words coming into focus. */
function Note({ reply, reduce }: { reply: ReflectResult; reduce: boolean }) {
  const long = reply.text.trim().split(/\s+/).length > 45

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
        <FocusWords text={reply.text} reduce={reduce} />
      </p>
    </div>
  )
}
