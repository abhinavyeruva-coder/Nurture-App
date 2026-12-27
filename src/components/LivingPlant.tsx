import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react"
import { AnimatePresence, animate as play, motion } from "motion/react"
import { PlantLayerProvider, PlantStageBody, SoilPuff, type PlantLayer } from "@/components/PlantArt"
import type { Growth, GrowthStage } from "@/lib/growth"
import type { PlantType } from "@/lib/profile"
import { buzz, playSound } from "@/lib/sound"

/** Percent down the picture: the soil line, and where the leaves hang from. */
const SOIL = 72
const MID = 49

/** How each layer moves on top of the whole plant's sway. Degrees and seconds. */
interface Wind {
  layer: PlantLayer
  pivot: number
  sway: number
  time: number
}

function windFor(type: PlantType, stage: GrowthStage): Wind[] {
  if (stage === "seed") return [{ layer: "stem", pivot: SOIL, sway: 0, time: 9 }]
  if (type === "succulent") {
    // a rosette is stiff and low, so it opens and closes more than it leans
    return [
      { layer: "left", pivot: 70, sway: -0.9, time: 10.4 },
      { layer: "right", pivot: 70, sway: 0.8, time: 8.6 },
      { layer: "head", pivot: 52, sway: 1.6, time: 7.8 },
    ]
  }
  return [
    { layer: "stem", pivot: SOIL, sway: 0, time: 9 },
    { layer: "left", pivot: MID, sway: 1.5, time: 7.4 },
    { layer: "right", pivot: MID, sway: -1.4, time: 8.7 },
    { layer: "head", pivot: type === "sapling" ? 45 : type === "herb" ? 34 : 24, sway: type === "sapling" ? 1.1 : 2.2, time: 7.9 },
  ]
}

/** Percent down the picture where pollen comes from: the top of the plant. */
const CROWN: Record<GrowthStage, number> = { seed: 65, sprout: 54, sapling: 44, budding: 27, flowering: 20 }

const turn = (deg: number, stretch = 1) => `rotate(${deg.toFixed(2)}deg) scaleY(${stretch})`
const STILL = turn(0)

interface LivingPlantProps {
  type: PlantType
  growth: Pick<Growth, "stage" | "reflections" | "dormant">
  animateIn: boolean
  /** lets people tap it */
  tappable: boolean
  /** when it turns true, the plant springs up */
  perk: boolean
}

/**
 * The plant itself, moving in the wind and answering a tap. Drawn as stacked
 * pictures (see PlantLayer), each with its own rhythm, over the pot in PlantVisual.
 */
export function LivingPlant({ type, growth: { stage, reflections, dormant }, animateIn, tappable, perk }: LivingPlantProps) {
  // The old plant is still leaving while the new one arrives, so each only clears its own.
  const body = useRef<HTMLDivElement | null>(null)
  const layers = useRef(new Map<PlantLayer, HTMLDivElement>())
  const [bursts, setBursts] = useState<{ id: number; side: number }[]>([])
  const nextId = useRef(0)
  const wind = windFor(type, stage)
  const calm = dormant ? 0.3 : 1

  // Dips under the water, then stretches up with its leaves lifted. One still asleep only stirs.
  useEffect(() => {
    if (!perk || !body.current) return
    const reach = dormant ? 0.3 : 1
    const spring = (el: HTMLElement | null | undefined, lift: number, stretch: number, delay = 0) =>
      el &&
      play(
        el,
        { transform: [null, turn(-lift * 0.45 * reach, 1 - stretch * 0.8 * reach), turn(lift * reach, 1 + stretch * reach), turn(-lift * 0.3 * reach, 1 - stretch * 0.3 * reach), turn(lift * 0.12 * reach, 1 + stretch * 0.1 * reach), STILL] },
        { duration: 1.5, delay, times: [0, 0.12, 0.36, 0.58, 0.78, 1], ease: "easeInOut" },
      )
    spring(body.current, 0, 0.11)
    spring(layers.current.get("left"), 9, 0, 0.04)
    spring(layers.current.get("right"), type === "succulent" ? 0 : -9, type === "succulent" ? 0.05 : 0, 0.07)
    spring(layers.current.get("head"), 5, 0.05, 0.1)
  }, [perk, dormant, type])

  /** Swings away from the finger and settles. Starts from wherever it is, so quick taps never jump. */
  const rustle = (e: MouseEvent<HTMLButtonElement>) => {
    // a seed sounds the same for everyone, so Day 4 stays a surprise
    playSound("plant", { species: stage === "seed" ? undefined : type, depth: Math.min(reflections, 15) / 15, resting: dormant })
    buzz(8)
    const box = e.currentTarget.getBoundingClientRect()
    // a keyboard press has no position, so it swings right
    const side = e.detail > 0 && e.clientX > box.left + box.width / 2 ? -1 : 1
    const reach = dormant ? 0.28 : 1
    const duration = dormant ? 1.9 : 1.25
    const swing = (el: HTMLElement | null | undefined, deg: number, delay: number, squash = 0) => {
      if (!el) return
      const d = deg * side * reach
      play(
        el,
        { transform: [null, turn(d, 1 - squash), turn(d * -0.62, 1 + squash * 0.7), turn(d * 0.36), turn(d * -0.16), STILL] },
        { duration, delay, times: [0, 0.13, 0.34, 0.56, 0.78, 1], ease: "easeInOut" },
      )
    }
    swing(body.current, stage === "seed" ? 13 : 3.4, 0, 0.03)
    swing(layers.current.get("left"), 5.5, 0.03)
    swing(layers.current.get("right"), type === "succulent" ? -4 : 6.5, 0.05)
    swing(layers.current.get("head"), 7, 0.07)
    if (!dormant) setBursts((b) => [...b.slice(-2), { id: nextId.current++, side }])
  }

  const picture = (layer: PlantLayer) => (
    <svg viewBox="0 0 64 66" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
      <PlantLayerProvider value={layer}>
        <PlantStageBody type={type} stage={stage} dormant={dormant} animate={animateIn} />
      </PlantLayerProvider>
    </svg>
  )

  return (
    <>
      <AnimatePresence initial={false}>
        <motion.div
          key={`${stage}-${dormant}`}
          className="absolute inset-0"
          style={{ transformOrigin: `50% ${SOIL}%` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: animateIn ? 0.1 : 0.4 } }}
          // sinks back a little as the next one pushes up through it
          exit={{ opacity: 0, transform: ["scale(1, 1)", "scale(0.9, 0.72)"], transition: { duration: 0.5, ease: "easeOut" } }}
        >
          <div
            ref={(el) => {
              if (el) body.current = el
              return () => {
                if (body.current === el) body.current = null
              }
            }}
            className="absolute inset-0" style={{ transform: STILL, transformOrigin: `50% ${SOIL}%` }}>
            <div className={"absolute inset-0 " + (stage === "seed" ? "" : "breeze")} style={{ "--sway": `${2.1 * calm}deg`, animationDuration: dormant ? "15s" : "11s", transformOrigin: `50% ${SOIL}%` } as CSSProperties}>
              {wind.map(({ layer, pivot, sway, time }) => (
                <div
                  key={layer}
                  ref={(el) => {
                    if (el) layers.current.set(layer, el)
                    return () => {
                      if (layers.current.get(layer) === el) layers.current.delete(layer)
                    }
                  }}
                  className="absolute inset-0"
                  style={{ transform: STILL, transformOrigin: `50% ${pivot}%` }}
                >
                  <div
                    className={"absolute inset-0 " + (sway ? "breeze" : "")}
                    style={{ "--sway": `${sway * calm}deg`, animationDuration: `${dormant ? time * 1.6 : time}s`, animationDelay: `${-time * 0.37}s`, transformOrigin: `50% ${pivot}%` } as CSSProperties}
                  >
                    {picture(layer)}
                  </div>
                </div>
              ))}
            </div>
          </div>
          {picture("ground")}
          {animateIn && stage !== "seed" && (
            <svg viewBox="0 0 64 66" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
              <SoilPuff delay={0.05} />
            </svg>
          )}
        </motion.div>
      </AnimatePresence>

      {tappable && (
        <>
          {bursts.map(({ id, side }) => (
            <Pollen key={id} top={type === "succulent" && stage !== "seed" ? 56 : CROWN[stage]} side={side} onDone={() => setBursts((b) => b.filter((x) => x.id !== id))} />
          ))}
          {/* no press effect of its own: the plant is the feedback */}
          <button
            type="button"
            data-tap="none"
            aria-label={dormant ? "Nudge your resting plant" : "Say hello to your plant"}
            onClick={rustle}
            className="absolute inset-x-[10%] inset-y-0 rounded-[2.5rem] outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </>
      )}
    </>
  )
}

/** Where each speck floats to, in px, for a plant that swings right. */
const SPECKS = [
  [-78, -26, 7], [-52, -62, 5], [-14, -80, 7], [34, -70, 5], [70, -44, 8], [92, -8, 5], [-88, 14, 4],
]
/** The slowest one, which ends the burst. */
const LAST = 5
const at = (x: number, y: number, scale: number) => `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${scale})`

/** A few golden specks shaken loose. */
function Pollen({ top, side, onDone }: { top: number; side: number; onDone: () => void }) {
  return (
    <div className="pointer-events-none absolute left-1/2" style={{ top: `${top}%` }} aria-hidden>
      {SPECKS.map(([x, y, size], i) => (
        <motion.span
          key={i}
          className="mote-light absolute rounded-full"
          style={{ width: size, height: size, opacity: 0 }}
          animate={{
            opacity: [0, 1, 0.9, 0],
            transform: [at(x * 0.3 * side, y * 0.3, 0.3), at(x * 0.72 * side, y * 0.94, 1), at(x * 0.94 * side, y, 0.9), at(x * 1.12 * side, y + 26, 0.5)],
          }}
          transition={{ duration: 1.35 + (i % 3) * 0.2, delay: 0.05 + i * 0.022, times: [0, 0.28, 0.55, 1], ease: "easeOut" }}
          onAnimationComplete={i === LAST ? onDone : undefined}
        />
      ))}
    </div>
  )
}
