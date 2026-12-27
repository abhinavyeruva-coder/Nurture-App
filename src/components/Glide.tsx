import { useLayoutEffect, useRef, useState } from "react"
import { motion, useReducedMotion } from "motion/react"
import { TinyLeaf } from "@/components/TinyLeaf"
import { cn } from "@/lib/utils"

interface Travel {
  /** which way it's going, as a unit vector */
  x: number
  y: number
  /** the choice it's landing on, in px */
  width: number
  height: number
}

/** Where each highlight last sat. Only used when the next one appears in the same moment. */
const left = new Map<string, { x: number; y: number; at: number }>()

/**
 * The highlight behind whichever choice is picked. Render it inside the picked
 * one only: it glides there from the last, because they share an `id`, with a
 * few leaves carried along on its trailing edge.
 *
 * So it passes over the other choices but under their words, the group needs
 * `isolate`, the picked one `z-10`, and every label `relative z-20`. The
 * choices must share an offset parent, which is how it knows where it came from.
 */
export function Glide({ id, className, leaf = 20 }: { id: string; className: string; leaf?: number }) {
  const reduce = useReducedMotion() ?? false
  const box = useRef<HTMLSpanElement>(null)
  const [travel, setTravel] = useState<Travel | null>(null)

  useLayoutEffect(() => {
    const choice = box.current?.parentElement
    if (!choice) return
    const { offsetLeft: x, offsetTop: y, offsetWidth: width, offsetHeight: height } = choice
    const from = left.get(id)
    if (from && performance.now() - from.at < 80) {
      const far = Math.hypot(x - from.x, y - from.y)
      if (far > 0) setTravel({ x: (x - from.x) / far, y: (y - from.y) / far, width, height })
    }
    return () => void left.set(id, { x, y, at: performance.now() })
  }, [id])

  return (
    <motion.span
      ref={box}
      layoutId={id}
      initial={false}
      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 29 }}
      className="pointer-events-none absolute inset-0"
      aria-hidden
    >
      {/* before the highlight, so they tuck in behind it */}
      {travel && !reduce && <Leaves travel={travel} size={leaf} />}
      <span className={cn("absolute inset-0", className)} />
    </motion.span>
  )
}

/** Around the middle of the trailing edge (degrees), how long to wait (s), and the size. */
const LEAVES = [
  { turn: -27, delay: 0.02, size: 0.86, tone: "deep" },
  { turn: 3, delay: 0, size: 1.1, tone: "young" },
  { turn: 30, delay: 0.05, size: 0.74, tone: "young" },
] as const

/** Held by the stem, they stream out behind, flutter, then swing in under the highlight as it lands. */
function Leaves({ travel: { x, y, width, height }, size }: { travel: Travel; size: number }) {
  // Work in a square, so three leaves spread the same way along a short edge or a long one.
  const back = Math.atan2(-y / height, -x / width)
  const away = (Math.atan2(-x, y) * 180) / Math.PI

  return LEAVES.map((leaf, i) => {
    const a = back + (leaf.turn * Math.PI) / 180
    const reach = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))
    const side = leaf.turn < 0 ? 1 : -1
    // `along` is px in the direction of travel
    const pose = (along: number, lean: number, scale: number) =>
      `translate(-50%, -100%) translate(${(x * along).toFixed(1)}px, ${(y * along).toFixed(1)}px) rotate(${(away + side * lean).toFixed(1)}deg) scale(${scale * leaf.size})`
    return (
      <motion.span
        key={i}
        className="absolute"
        style={{
          left: `${50 + Math.cos(a) * reach * 50}%`,
          top: `${50 + Math.sin(a) * reach * 50}%`,
          transformOrigin: "50% 100%",
        }}
        initial={{ opacity: 0, transform: pose(6, 0, 0.5) }}
        animate={{
          opacity: [0, 1, 1, 1, 0],
          transform: [pose(6, 0, 0.5), pose(2, 24, 1), pose(1, -6, 1.04), pose(2, 20, 0.96), pose(size * 0.9, 48, 0.6)],
        }}
        transition={{ duration: 0.74, delay: leaf.delay, times: [0, 0.16, 0.4, 0.66, 1], ease: "easeInOut" }}
      >
        <TinyLeaf size={size} tone={leaf.tone} />
      </motion.span>
    )
  })
}
