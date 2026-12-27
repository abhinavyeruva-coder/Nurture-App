import { useEffect, useState, type CSSProperties } from "react"
import { motion, useReducedMotion } from "motion/react"
import { TinyLeaf } from "@/components/TinyLeaf"

/** What the bar showed last, so coming back from a check-in moves it on by that day. */
let lastShown = 0

interface StageProgressProps {
  /** 0 to 100 */
  value: number
  label: string
  /** the plant is dormant, so its sprout droops */
  resting: boolean
}

/** Progress to the next stage, with a sprout riding the end of the bar. */
export function StageProgress({ value, label, resting }: StageProgressProps) {
  const reduce = useReducedMotion() ?? false
  // a new stage starts over, so it fills from the beginning
  const [shown, setShown] = useState(() => (reduce ? value : lastShown <= value ? lastShown : 0))
  const [moved, setMoved] = useState(false)
  // Set after mounting rather than with `initial`, which App turns off for the first screen.
  useEffect(() => {
    lastShown = value
    if (shown === value) return
    setShown(value)
    setMoved(true)
  }, [value, shown])

  const at = (percent: number) => `translateX(${percent - 100}%)`
  const slide = (percent: number) => ({
    initial: false as const,
    animate: { transform: at(percent) },
    transition: reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 46, damping: 13.5, delay: 0.35 },
  })

  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className="relative h-1.5">
      <div className="absolute inset-0 overflow-hidden rounded-full bg-primary/10">
        <motion.div {...slide(shown)} className="h-full rounded-full bg-primary" />
      </div>
      {/* never quite at zero, so it always stands on the bar */}
      <motion.div {...slide(Math.max(shown, 4))} className="pointer-events-none absolute inset-0" aria-hidden>
        <span className={"absolute bottom-1 right-[3px] block origin-bottom " + (resting ? "opacity-70 saturate-[0.35]" : "")}>
          {/* leans back as it's carried along, then swings to a stop */}
          <motion.span
            className="block origin-bottom"
            initial={false}
            animate={{ transform: moved && !reduce ? [-2, -20, -13, 15, -8, 4, 0].map((d) => `rotate(${d}deg)`) : "rotate(0deg)" }}
            transition={{ duration: 2.1, delay: 0.35, times: [0, 0.14, 0.32, 0.52, 0.7, 0.86, 1], ease: "easeInOut" }}
          >
            <span className="breeze block origin-bottom" style={{ "--sway": "5deg", animationDuration: "7s" } as CSSProperties}>
              <Sprout resting={resting} />
            </span>
          </motion.span>
        </span>
      </motion.div>
    </div>
  )
}

/** Two seed leaves on a short stem. The stem's foot is at the bottom middle. */
function Sprout({ resting }: { resting: boolean }) {
  const lean = resting ? 118 : 56
  return (
    <span className="relative block h-3.5 w-0">
      <span className="absolute -left-px bottom-0 h-2 w-0.5 rounded-full bg-[oklch(0.55_0.12_146)]" />
      <span className="absolute bottom-[7px] left-0 origin-bottom" style={{ transform: `translateX(-50%) rotate(${-lean}deg)` }}>
        <TinyLeaf size={10} tone="deep" />
      </span>
      <span className="absolute bottom-[7px] left-0 origin-bottom" style={{ transform: `translateX(-50%) rotate(${lean - 6}deg)` }}>
        <TinyLeaf size={11} />
      </span>
    </span>
  )
}
