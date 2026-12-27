import type { CSSProperties } from "react"
import { motion } from "motion/react"
import { LeafGlyph } from "@/components/PlantArt"
import type { PlantType } from "@/lib/profile"

const COUNT = 10
/** Seconds for one trip around the plant. */
const ORBIT = 5.4
/** Degrees between one leaf and the next, so together they trace a spiral. */
const STEP = 62

/** Bottom to top: the spiral climbs and narrows. Lengths are px, for a 256px plant. */
const LEAVES = Array.from({ length: COUNT }, (_, i) => {
  const t = i / (COUNT - 1)
  return {
    y: 50 - t * 176,
    radius: 116 - t * 50,
    height: 42 - t * 12,
    /** a full circle's worth of head start, in seconds */
    lead: ((i * STEP) % 360) / 360,
    twirl: 2.9 + ((i * 5) % 4) * 0.42,
  }
})

/** Starts in the pot, and ends back inside the plant. */
const pose = (turn: number, y: number, scale: number) =>
  `rotateY(${turn}deg) translateY(${y.toFixed(1)}px) scale3d(${scale}, ${scale}, ${scale})`

/** Specks of light: where each starts and drifts to, in px from the middle of the plant. */
const MOTES = [
  [-64, 62, -96, -70], [38, 70, 74, -96], [-18, 58, -52, -138], [82, 40, 108, -44],
  [-96, 20, -118, -104], [12, 66, 30, -164], [58, 54, 34, -76],
].map(([x0, y0, x1, y1], i) => ({ x0, y0, x1, y1, time: 2.8 + ((i * 3) % 5) * 0.5, delay: 0.2 + i * 0.17 }))

/**
 * Leaves circling the plant while the AI thinks. They turn in real 3D space, so
 * the browser passes them behind and in front of the plant by itself. The parent
 * needs `perspective`, and the plant has to sit beside this in a `space-3d` box.
 *
 * Only `transform` and `opacity` move, and nothing between the leaves and that
 * box may have `opacity`, `filter` or `overflow`: any of them flattens the 3D.
 */
export function LeafSpiral({ type, young, reduce }: { type: PlantType; young: boolean; reduce: boolean }) {
  if (reduce) {
    return (
      <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} aria-hidden>
        {LEAVES.map(({ y, radius, height }, i) => (
          <span
            key={i}
            className="absolute left-1/2 top-1/2"
            style={{ transform: `translate(-50%, -50%) translate(${(i % 2 ? 1 : -1) * radius}px, ${y}px) rotate(${(i % 2 ? 1 : -1) * 38}deg)` }}
          >
            <LeafGlyph type={type} young={young} height={height} />
          </span>
        ))}
      </motion.div>
    )
  }

  return (
    <motion.div className="space-3d absolute inset-0" initial="pot" animate="around" exit="home" aria-hidden>
      {/* seen from slightly above, so the circles read as rings */}
      <div className="space-3d absolute left-1/2 top-1/2" style={{ transform: "rotateX(-13deg)" }}>
        {LEAVES.map(({ y, radius, height, lead, twirl }, i) => (
          <motion.div
            key={i}
            className="space-3d absolute"
            variants={{
              pot: { transform: pose(-230, 66, 0.08) },
              around: { transform: pose(0, y, 1), transition: { duration: 1.25, delay: i * 0.03, ease: [0.22, 1, 0.36, 1] } },
              home: { transform: pose(200, 6, 0.05), transition: { duration: 0.7, delay: (COUNT - 1 - i) * 0.022, ease: [0.5, 0, 0.25, 1] } },
            }}
          >
            <div className="space-3d leaf-orbit absolute" style={{ animationDuration: `${ORBIT}s`, animationDelay: `${-lead * ORBIT}s` }}>
              <div className="space-3d absolute" style={{ transform: `translateX(${radius}px)` }}>
                <span
                  className="leaf-twirl absolute -translate-x-1/2 -translate-y-1/2"
                  style={{ animationDuration: `${twirl}s, ${ORBIT}s`, animationDelay: `${-lead * twirl}s, ${-lead * ORBIT}s` }}
                >
                  <LeafGlyph type={type} young={young} height={height} />
                </span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
      {MOTES.map(({ x0, y0, x1, y1, time, delay }, i) => (
        <span
          key={i}
          className="mote-light mote-drift absolute left-1/2 top-1/2 size-1.5 rounded-full"
          style={{ "--from": `${x0}px, ${y0}px`, "--to": `${x1}px, ${y1}px`, animationDuration: `${time}s`, animationDelay: `${delay}s` } as CSSProperties}
        />
      ))}
    </motion.div>
  )
}
