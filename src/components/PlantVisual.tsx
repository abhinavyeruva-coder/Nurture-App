import { useEffect, useRef } from "react"
import { AnimatePresence, motion, useAnimationControls } from "motion/react"
import { LivingPlant } from "@/components/LivingPlant"
import { cn } from "@/lib/utils"
import {
  PlantDefs,
  GroundShadow,
  PremiumPot,
  Roots,
  SunBloom,
  PlantStageBody,
  PLANT_GLOW,
  PLANT_GLOW_BASE,
} from "@/components/PlantArt"
import type { Growth } from "@/lib/growth"
import type { PlantType } from "@/lib/profile"

interface PlantVisualProps {
  /** which plant the user chose during onboarding */
  type: PlantType
  /** stage sets the size; reflections set leaf color and roots; dormant wilts it */
  growth: Pick<Growth, "stage" | "reflections" | "dormant">
  /** springs the plant in and pulses the glow (onboarding reveal, new stage, waking up) */
  animateIn?: boolean
  /** sends warm light down the roots as they grow. Needs `alive` */
  glowRoots?: boolean
  /** when it turns true, the plant springs up as if it just had a drink. Needs `alive` */
  perk?: boolean
  /** full leaf color whatever the reflections, for plants that aren't the user's own */
  vivid?: boolean
  /** moves in the wind. "tap" also lets people touch it */
  alive?: boolean | "tap"
  /** skip all entrance/pulse animation (prefers-reduced-motion) */
  reducedMotion?: boolean
  className?: string
}

const glowPulse = {
  opacity: [PLANT_GLOW_BASE, PLANT_GLOW_BASE * 1.25, PLANT_GLOW_BASE],
  transition: { duration: 1, times: [0, 0.5, 1], ease: "easeOut" as const },
}

/** Plain-words version of the picture, for screen readers. */
function describe(type: PlantType, { stage, reflections, dormant }: PlantVisualProps["growth"]): string {
  const plant = stage === "seed" ? "seed" : `${type === "sapling" ? "tree" : type}, ${stage} stage`
  const roots = reflections >= 15 ? "deep roots" : reflections >= 3 ? "growing roots" : reflections >= 1 ? "a first root" : "no roots yet"
  return `Your ${plant}${dormant ? ", resting," : ""} with ${roots}`
}

/** The user's own plant: soft shadows, warm sun glow, and a pot you can see into. */
export function PlantVisual({ type, growth, animateIn = false, glowRoots = false, perk = false, vivid = false, alive = false, reducedMotion = false, className }: PlantVisualProps) {
  const { stage, reflections, dormant } = growth
  const glow = useAnimationControls()
  const pulsed = useRef(false)
  const animate = animateIn && !reducedMotion
  const living = alive !== false && !reducedMotion

  useEffect(() => {
    if (animate && !pulsed.current) {
      pulsed.current = true
      glow.start(glowPulse)
    }
  }, [animate, glow])

  const glowOpacity = dormant ? PLANT_GLOW_BASE * 0.5 : PLANT_GLOW_BASE

  return (
    <div className={cn("relative flex items-end justify-center", className)}>
      {animate && !dormant && stage !== "seed" && <SunBloom key={stage} delay={0.9} />}
      <svg viewBox="0 0 64 66" className="relative h-full w-full overflow-visible" role="img" aria-label={describe(type, growth)}>
        <PlantDefs reflections={vivid ? 15 : reflections} dormant={dormant} />
        <motion.ellipse {...PLANT_GLOW} fill="url(#pl-sun)" initial={{ opacity: glowOpacity }} animate={glow} />
        <GroundShadow />
        <PremiumPot reflections={reflections} bare={living} />
        {/* swap only the plant when it changes; pot + glow stay put */}
        {!living && (
          <AnimatePresence mode="wait" initial={false}>
            <motion.g
              key={`${stage}-${dormant}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.3 }}
            >
              <PlantStageBody type={type} stage={stage} dormant={dormant} animate={animate} />
            </motion.g>
          </AnimatePresence>
        )}
      </svg>
      {living && (
        <>
          {/* on their own, so growing them doesn't redraw the pot and its shadow */}
          <svg viewBox="0 0 64 66" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
            <Roots reflections={reflections} moving glow={glowRoots} />
          </svg>
          <LivingPlant type={type} growth={growth} animateIn={animate} tappable={alive === "tap"} perk={perk} />
        </>
      )}
    </div>
  )
}
