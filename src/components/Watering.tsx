import { motion } from "motion/react"

/** Seconds a drop is in the air. */
export const FALL = 0.62

/** Where each drop lands, in px from the middle of a 256px plant, and when it sets off. */
const DROPS = [
  { x: 30, y: 58, size: 16, delay: 0 },
  { x: -26, y: 61, size: 14, delay: 0.13 },
  { x: 10, y: 63, size: 17, delay: 0.22 },
  { x: -40, y: 57, size: 13, delay: 0.37 },
  { x: 42, y: 60, size: 15, delay: 0.47 },
]

/** When each drop lands, in seconds after the first. */
export const DROP_GAPS = DROPS.map((d) => d.delay)

/** Points along one arc: tossed a little upward, then pulled down faster and faster. */
const STEPS = 10
function arc(toX: number, toY: number) {
  const fromX = toX + 74
  const fromY = -128
  const lift = -70
  const gravity = toY - fromY - lift
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = i / STEPS
    const x = fromX + (toX - fromX) * t
    const y = fromY + lift * t + gravity * t * t
    // the point of the drop trails behind it
    const lean = (Math.atan2(lift + 2 * gravity * t, toX - fromX) * 180) / Math.PI - 90
    return `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${lean.toFixed(1)}deg) scale(${(0.7 + 0.3 * Math.min(t * 3, 1)).toFixed(2)})`
  })
}

/**
 * A handful of drops arcing into the pot, with a ripple where each one lands
 * and the soil warming as it soaks in. Expects a 256px plant as its parent.
 * `start` is how many seconds to wait first.
 */
export function Watering({ start }: { start: number }) {
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2" aria-hidden>
      {/* the soil drinking it in */}
      <motion.span
        className="absolute h-10 w-40 rounded-[50%] bg-[radial-gradient(closest-side,oklch(0.9_0.1_88/0.8),oklch(0.84_0.1_92/0.3)_55%,transparent)]"
        initial={{ opacity: 0, transform: "translate(-50%, -50%) translateY(59px) scale(0.5)" }}
        animate={{ opacity: [0, 1, 0], transform: ["translate(-50%, -50%) translateY(59px) scale(0.5)", "translate(-50%, -50%) translateY(59px) scale(1)", "translate(-50%, -50%) translateY(59px) scale(1.12)"] }}
        transition={{ duration: 1.7, delay: start + FALL, times: [0, 0.35, 1], ease: "easeOut" }}
      />
      {DROPS.map(({ x, y, size, delay: gap }, i) => {
        const delay = start + gap
        return (
          <span key={i}>
            <motion.span
              className="absolute"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 1, 0], transform: arc(x, y) }}
              transition={{ duration: FALL, delay, ease: "linear", opacity: { duration: FALL, delay, times: [0, 0.12, 0.97, 1] } }}
            >
              <Drop size={size} />
            </motion.span>
            <Ripple x={x} y={y} delay={delay + FALL} />
            {[-1, 1].map((side) => (
              <motion.span
                key={side}
                className="absolute size-1 rounded-full bg-[oklch(0.9_0.06_160)]"
                initial={{ opacity: 0 }}
                animate={{
                  opacity: [0, 1, 0],
                  transform: [
                    `translate(-50%, -50%) translate(${x}px, ${y}px) scale(0.6)`,
                    `translate(-50%, -50%) translate(${x + side * (6 + i)}px, ${y - 13 - ((i * 3) % 5)}px) scale(1)`,
                    `translate(-50%, -50%) translate(${x + side * (11 + i)}px, ${y - 1}px) scale(0.6)`,
                  ],
                }}
                transition={{ duration: 0.42, delay: delay + FALL, ease: ["easeOut", "easeIn"] }}
              />
            ))}
          </span>
        )
      })}
    </div>
  )
}

function Ripple({ x, y, delay }: { x: number; y: number; delay: number }) {
  const at = (scale: number) => `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${scale})`
  return (
    <motion.span
      className="absolute h-3 w-12 rounded-[50%] border-[1.5px] border-[oklch(0.88_0.07_150)]"
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 0.9, 0], transform: [at(0.1), at(0.45), at(1)] }}
      transition={{ duration: 0.75, delay, times: [0, 0.2, 1], ease: "easeOut" }}
    />
  )
}

/** Clear water picking up the greens and gold around it, so never blue. */
function Drop({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 12 17" width={size} height={(size * 17) / 12} className="block overflow-visible">
      <defs>
        <radialGradient id="drop-fill" cx="38%" cy="62%" r="62%">
          <stop offset="0%" stopColor="oklch(0.97 0.025 150)" />
          <stop offset="55%" stopColor="oklch(0.84 0.07 160)" />
          <stop offset="100%" stopColor="oklch(0.6 0.09 162)" />
        </radialGradient>
      </defs>
      <path d="M6 0.4 C6.8 4 11.4 7.4 11.4 11.2 A5.4 5.4 0 0 1 0.6 11.2 C0.6 7.4 5.2 4 6 0.4 Z" fill="url(#drop-fill)" />
      <path d="M3 10.6 A3.2 3.2 0 0 0 4.6 13.8" stroke="oklch(0.99 0.01 100)" strokeWidth="1.3" strokeLinecap="round" fill="none" />
      <circle cx="7.9" cy="8.4" r="0.8" fill="oklch(0.99 0.01 100)" opacity="0.85" />
    </svg>
  )
}
