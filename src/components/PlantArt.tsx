import { createContext, useContext, type ReactNode } from "react"
import { motion } from "motion/react"
import { rootLengths, type GrowthStage } from "@/lib/growth"
import type { PlantType } from "@/lib/profile"

// ===========================================================================
// Premium plant illustration system. Every species shares the same pot, soil,
// sun glow, grounding shadow, and soft drop-shadow filters — only the plant on
// top changes. Each plant has 5 stages that spring in part-by-part. Shared
// viewBox `0 0 64 66`.
//
// Two things sit on top of species + stage:
//  - reflections deepen the leaf greens (PlantDefs) and grow roots (PremiumPot)
//  - `dormant` mutes the colors and lets the plant droop. Roots never change.
// ===========================================================================

/** Scales and turns an SVG part from its bottom middle. Motion ignores `transformOrigin` on SVG parts and uses the center. */
const FROM_BASE = { originX: 0.5, originY: 1 }
/** A stem takes its time coming up, and the leaves start opening before it's done. */
const RISE = { type: "spring" as const, stiffness: 42, damping: 13 }
const PACE = 0.72
/** Looser than SPRING, so leaves overshoot a little as they open. */
const UNFURL = { type: "spring" as const, stiffness: 95, damping: 9.5 }
const SPRING = { type: "spring" as const, stiffness: 80, damping: 14 }

/** Sun-glow geometry + resting opacity, shared so Home + picker match. */
export const PLANT_GLOW = { cx: 32, cy: 25, rx: 26, ry: 27 }
export const PLANT_GLOW_BASE = 0.32

// --- leaf shapes (base at 0,0, tip pointing up) ----------------------------
const LEAF_TEARDROP = "M0 0 C -3.6 -2.4 -4.1 -7.6 0 -11.2 C 4.1 -7.6 3.6 -2.4 0 0 Z"
const HL_TEARDROP = "M-0.4 -2 C -2.2 -4 -2.5 -7 -0.7 -9.4"
const LEAF_FLESHY = "M0 0 C -3.5 -3.5 -3.1 -8.6 0 -11.8 C 3.1 -8.6 3.5 -3.5 0 0 Z"
const HL_FLESHY = "M0 -2.2 C -1.3 -4.8 -1.3 -7.8 0 -10"
const LEAF_OVAL = "M0 0 C -4.3 -2.6 -4.3 -7.6 0 -10.8 C 4.3 -7.6 4.3 -2.6 0 0 Z"
const LEAF_COT = "M0 0 C -3 -1 -3.4 -4.6 0 -5.8 C 3.4 -4.6 3 -1 0 0 Z"
const LEAF_TREE = "M0 0 C -2.9 -1.6 -3.1 -5.6 0 -7.9 C 3.1 -5.6 2.9 -1.6 0 0 Z"

/** Whether the plant is resting; read by the parts that droop. */
const Dormant = createContext(false)

/**
 * Which slice of the plant to draw. A living plant is a few stacked pictures,
 * one per layer, because moving a whole picture costs a phone almost nothing
 * while moving a leaf inside one redraws everything. `null` draws it all at once.
 * `ground` is what never sways: soil heaped around the seed or stem, and fallen leaves.
 */
export type PlantLayer = "stem" | "left" | "right" | "head" | "ground"
const Layer = createContext<PlantLayer | null>(null)
export const PlantLayerProvider = Layer.Provider

function useDrawn(layer: PlantLayer): boolean {
  const only = useContext(Layer)
  return only === null || only === layer
}
function On({ layer, children }: { layer: PlantLayer; children: ReactNode }) {
  return useDrawn(layer) ? children : null
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const oklch = (l: number, c: number, h: number) => `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${h.toFixed(1)})`

/** Reflections needed for the deepest leaf color. */
const FULL_COLOR_AT = 15

/** All gradients + soft-shadow filters for every plant scene. */
export function PlantDefs({ reflections, dormant = false }: { reflections: number; dormant?: boolean }) {
  const t = Math.min(reflections / FULL_COLOR_AT, 1)
  // Leaves start pale and deepen with reflections; dormant ones turn to straw.
  const leaf = (l: number, c: number, h: number) =>
    dormant ? oklch(l * 0.97, c * 0.42, lerp(h, 88, 0.7)) : oklch(l + lerp(0.07, 0, t), c * lerp(0.55, 1.05, t), h)
  const bloom = (l: number, c: number, h: number) => (dormant ? oklch(l * 0.93, c * 0.4, h) : oklch(l, c, h))

  return (
    <defs>
      {/* shared scene */}
      <radialGradient id="pl-sun" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="oklch(0.93 0.06 80)" stopOpacity="1" />
        <stop offset="100%" stopColor="oklch(0.93 0.06 80)" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="pl-ground" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="oklch(0.30 0.04 60)" stopOpacity="0.30" />
        <stop offset="65%" stopColor="oklch(0.30 0.04 60)" stopOpacity="0.12" />
        <stop offset="100%" stopColor="oklch(0.30 0.04 60)" stopOpacity="0" />
      </radialGradient>
      {/* the pot turns away from the light, which comes from the upper left */}
      <linearGradient id="pl-pot" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="oklch(0.53 0.095 46)" />
        <stop offset="24%" stopColor="oklch(0.66 0.105 50)" />
        <stop offset="58%" stopColor="oklch(0.55 0.1 46)" />
        <stop offset="100%" stopColor="oklch(0.38 0.075 40)" />
      </linearGradient>
      <linearGradient id="pl-pot-shade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="oklch(0.28 0.055 38)" stopOpacity="0.62" />
        <stop offset="24%" stopColor="oklch(0.3 0.06 38)" stopOpacity="0.1" />
        <stop offset="60%" stopColor="oklch(0.3 0.06 38)" stopOpacity="0" />
        <stop offset="100%" stopColor="oklch(0.28 0.055 38)" stopOpacity="0.42" />
      </linearGradient>
      <linearGradient id="pl-lip" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="oklch(0.59 0.098 47)" />
        <stop offset="26%" stopColor="oklch(0.73 0.1 54)" />
        <stop offset="60%" stopColor="oklch(0.62 0.102 48)" />
        <stop offset="100%" stopColor="oklch(0.45 0.085 42)" />
      </linearGradient>
      <linearGradient id="pl-lip-top" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="oklch(0.7 0.095 52)" />
        <stop offset="30%" stopColor="oklch(0.79 0.085 60)" />
        <stop offset="100%" stopColor="oklch(0.57 0.095 47)" />
      </linearGradient>
      <linearGradient id="pl-inside" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="oklch(0.34 0.06 42)" />
        <stop offset="100%" stopColor="oklch(0.22 0.035 44)" />
      </linearGradient>
      {/* the thickness of the clay where the front is cut away */}
      <linearGradient id="pl-cut" x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0%" stopColor="oklch(0.33 0.065 40)" />
        <stop offset="55%" stopColor="oklch(0.56 0.095 47)" />
        <stop offset="100%" stopColor="oklch(0.76 0.09 57)" />
      </linearGradient>
      <radialGradient id="pl-soil" cx="42%" cy="30%" r="72%">
        <stop offset="0%" stopColor="oklch(0.42 0.05 56)" />
        <stop offset="100%" stopColor="oklch(0.27 0.036 48)" />
      </radialGradient>
      <linearGradient id="pl-earth" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="oklch(0.21 0.03 46)" />
        <stop offset="35%" stopColor="oklch(0.29 0.038 50)" />
        <stop offset="100%" stopColor="oklch(0.3 0.04 50)" />
      </linearGradient>
      <radialGradient id="pl-ember" cx="50%" cy="40%" r="50%">
        <stop offset="0%" stopColor="oklch(0.72 0.14 62)" stopOpacity="0.62" />
        <stop offset="100%" stopColor="oklch(0.62 0.13 52)" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="pl-seed" cx="34%" cy="40%" r="74%">
        <stop offset="0%" stopColor="oklch(0.8 0.085 74)" />
        <stop offset="45%" stopColor="oklch(0.65 0.095 62)" />
        <stop offset="100%" stopColor="oklch(0.42 0.075 48)" />
      </radialGradient>
      {/* flower */}
      <linearGradient id="fl-leaf" x1="0.15" y1="0" x2="0.85" y2="1">
        <stop offset="0%" stopColor={leaf(0.72, 0.15, 142)} />
        <stop offset="100%" stopColor={leaf(0.55, 0.14, 148)} />
      </linearGradient>
      <linearGradient id="fl-leaf-young" x1="0.15" y1="0" x2="0.85" y2="1">
        <stop offset="0%" stopColor={leaf(0.79, 0.15, 138)} />
        <stop offset="100%" stopColor={leaf(0.65, 0.15, 142)} />
      </linearGradient>
      <linearGradient id="fl-stem" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor={leaf(0.50, 0.13, 150)} />
        <stop offset="50%" stopColor={leaf(0.63, 0.14, 145)} />
        <stop offset="100%" stopColor={leaf(0.50, 0.13, 150)} />
      </linearGradient>
      <radialGradient id="fl-petal" cx="50%" cy="32%" r="70%">
        <stop offset="0%" stopColor={bloom(0.85, 0.12, 74)} />
        <stop offset="100%" stopColor={bloom(0.72, 0.15, 55)} />
      </radialGradient>
      <radialGradient id="fl-petal-back" cx="50%" cy="32%" r="70%">
        <stop offset="0%" stopColor={bloom(0.75, 0.13, 64)} />
        <stop offset="100%" stopColor={bloom(0.64, 0.14, 52)} />
      </radialGradient>
      <radialGradient id="fl-center" cx="50%" cy="38%" r="60%">
        <stop offset="0%" stopColor={bloom(0.58, 0.11, 68)} />
        <stop offset="100%" stopColor={bloom(0.42, 0.09, 62)} />
      </radialGradient>
      <linearGradient id="fl-bud" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={bloom(0.79, 0.13, 66)} />
        <stop offset="55%" stopColor={bloom(0.60, 0.13, 120)} />
        <stop offset="100%" stopColor={bloom(0.52, 0.13, 148)} />
      </linearGradient>
      {/* succulent — cooler sage, two depth layers + reddish-tipped outer leaves */}
      <linearGradient id="succ-leaf" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stopColor={leaf(0.74, 0.07, 158)} />
        <stop offset="100%" stopColor={leaf(0.56, 0.08, 162)} />
      </linearGradient>
      <linearGradient id="succ-leaf-back" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stopColor={leaf(0.66, 0.07, 160)} />
        <stop offset="100%" stopColor={leaf(0.50, 0.08, 163)} />
      </linearGradient>
      <linearGradient id="succ-tip" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={bloom(0.62, 0.13, 33)} />
        <stop offset="42%" stopColor={bloom(0.62, 0.09, 70)} />
        <stop offset="100%" stopColor={bloom(0.56, 0.08, 162)} />
      </linearGradient>
      <radialGradient id="succ-star" cx="50%" cy="38%" r="62%">
        <stop offset="0%" stopColor="oklch(0.97 0.012 95)" />
        <stop offset="100%" stopColor="oklch(0.89 0.02 95)" />
      </radialGradient>
      {/* herb — muted basil green (restrained chroma), darker + textured later */}
      <linearGradient id="herb-leaf" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stopColor={leaf(0.70, 0.11, 140)} />
        <stop offset="100%" stopColor={leaf(0.52, 0.11, 148)} />
      </linearGradient>
      <linearGradient id="herb-leaf-deep" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stopColor={leaf(0.60, 0.11, 144)} />
        <stop offset="100%" stopColor={leaf(0.44, 0.11, 150)} />
      </linearGradient>
      <linearGradient id="herb-stem" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor={leaf(0.46, 0.10, 150)} />
        <stop offset="50%" stopColor={leaf(0.58, 0.11, 144)} />
        <stop offset="100%" stopColor={leaf(0.46, 0.10, 150)} />
      </linearGradient>
      {/* tree — woody trunk + layered canopy */}
      <linearGradient id="tree-leaf" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stopColor={leaf(0.66, 0.14, 146)} />
        <stop offset="100%" stopColor={leaf(0.48, 0.12, 151)} />
      </linearGradient>
      <linearGradient id="tree-leaf-deep" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stopColor={leaf(0.58, 0.13, 148)} />
        <stop offset="100%" stopColor={leaf(0.42, 0.11, 152)} />
      </linearGradient>
      <linearGradient id="tree-trunk" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="oklch(0.36 0.05 56)" />
        <stop offset="50%" stopColor="oklch(0.48 0.055 60)" />
        <stop offset="100%" stopColor="oklch(0.36 0.05 56)" />
      </linearGradient>
      <radialGradient id="tree-blossom" cx="50%" cy="40%" r="60%">
        <stop offset="0%" stopColor="oklch(0.88 0.06 16)" />
        <stop offset="100%" stopColor="oklch(0.80 0.08 18)" />
      </radialGradient>
      {/* soft shadows (shared) */}
      <filter id="pl-shadow-pot" x="-30%" y="-20%" width="160%" height="160%">
        <feDropShadow dx="0" dy="0.8" stdDeviation="0.9" floodColor="#3a2e22" floodOpacity="0.25" />
      </filter>
      <filter id="pl-shadow-leaf" x="-50%" y="-50%" width="200%" height="200%">
        <feDropShadow dx="0" dy="0.5" stdDeviation="0.5" floodColor="#1c3526" floodOpacity="0.18" />
      </filter>
    </defs>
  )
}

/** Soft horizontal grounding shadow under the pot. */
export function GroundShadow() {
  return <ellipse cx="32" cy="64.4" rx="19" ry="2.4" fill="url(#pl-ground)" />
}

/** Every root at full length, from the soil line down. `rootLengths` says how much of each shows. */
const ROOTS = [
  "M32 53.2 C32.6 55.7 31.4 58.5 32 61.7",
  "M31.7 53.5 C30.6 55.4 28.6 56.9 27.3 61.0",
  "M32.3 53.5 C33.5 55.4 35.4 56.7 36.8 60.8",
  "M31.5 53.4 C29.2 54.2 25.8 54.7 23.6 58.2",
  "M32.5 53.4 C34.8 54.2 38.2 54.5 40.4 57.9",
  "M29.4 56.7 C28 57.4 26.2 57.8 25.2 60.0",
  "M34.8 56.5 C36.2 57.2 38 57.7 38.9 59.8",
  "M32 57.4 C31 58.5 30 59.5 29.7 61.2",
  "M32 57.4 C33 58.5 34 59.5 34.4 61.2",
]
const ROOT_COLOR = "oklch(0.82 0.055 82)"

/**
 * What reflecting grows. With `moving`, the roots reach further when
 * `reflections` goes up, and `glow` sends warm light down them first.
 */
export function Roots({ reflections, moving = false, glow = false }: { reflections: number; moving?: boolean; glow?: boolean }) {
  const lengths = rootLengths(reflections)
  const width = lerp(0.6, 0.9, Math.min(Math.max(reflections - 1, 0) / 14, 1))
  if (!moving) {
    return (
      <g stroke={ROOT_COLOR} strokeWidth={width} strokeLinecap="round" fill="none">
        {ROOTS.map((d, i) => lengths[i] > 0 && <path key={d} d={d} {...(lengths[i] < 1 && { pathLength: 1, strokeDasharray: `${lengths[i]} 1` })} />)}
      </g>
    )
  }
  // the main roots light up first, then the ones that fork off them
  const wait = (i: number) => (i < 5 ? i * 0.07 : 0.55 + (i - 5) * 0.06)
  return (
    <g strokeLinecap="round" fill="none">
      {glow && (
        <motion.ellipse cx="32" cy="57" rx="10.5" ry="5.4" fill="url(#pl-ember)" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.8, 0] }} transition={{ duration: 3, times: [0, 0.35, 0.65, 1], ease: "easeInOut" }} />
      )}
      {ROOTS.map((d, i) => (
        <motion.path
          key={d}
          d={d}
          stroke={ROOT_COLOR}
          strokeWidth={width}
          initial={false}
          // without the wider gap, a root that hasn't started shows a dot at its far end
          animate={{ pathSpacing: 2, pathLength: lengths[i], opacity: lengths[i] > 0 ? 1 : 0 }}
          transition={{ duration: 1.2, delay: (glow ? 0.7 : 0.2) + wait(i) * 0.5, ease: [0.3, 0, 0.2, 1], opacity: { duration: 0.2, delay: glow ? 0.7 : 0.2 } }}
        />
      ))}
      {glow &&
        ROOTS.map(
          (d, i) =>
            lengths[i] > 0 && (
              <g key={d} stroke="oklch(0.8 0.15 72)">
                {[
                  [2.3, 0.3],
                  [0.85, 1],
                ].map(([w, strength]) => (
                  <motion.path
                    key={w}
                    d={d}
                    strokeWidth={w}
                    initial={{ pathLength: 0, pathSpacing: 2, opacity: 0 }}
                    animate={{ pathLength: lengths[i], opacity: [0, strength, strength, 0] }}
                    transition={{
                      pathLength: { duration: 1.5, delay: wait(i), ease: [0.3, 0, 0.2, 1] },
                      opacity: { duration: 2.6, delay: wait(i), times: [0, 0.08, 0.6, 1] },
                    }}
                  />
                ))}
              </g>
            ),
        )}
    </g>
  )
}

const BODY = "M17.3 49 C16.8 53.5 18.5 58.5 20.3 61.9 Q21.5 64.2 24 64.3 Q32 64.8 40 64.3 Q42.5 64.2 43.7 61.9 C45.5 58.5 47.2 53.5 46.7 49 Z"
/** The front of the pot that's cut away. Its edges run parallel to the rim, the sides and the foot. */
const WINDOW =
  "M21.7 52.1 Q32 54.3 42.3 52.1 C43.8 51.8 44.7 52.6 44.5 54 C44 56.9 42.8 59.2 41.5 61.1 Q40.6 62.4 39 62.5 Q32 62.9 25 62.5 Q23.4 62.4 22.5 61.1 C21.2 59.2 20 56.9 19.5 54 C19.3 52.6 20.2 51.8 21.7 52.1 Z"
/** The earth sits a little up and left inside it, so the clay's lit edge shows below and to the right. */
const SET_IN = "translate(31.8 57.15) scale(0.94 0.9) translate(-32 -57.3)"

/** Dots at each [x, y], as one path: a round-capped line with no length. */
const dots = (at: [number, number][]) => at.map(([x, y]) => `M${x} ${y}h.01`).join("")
const CLAY_PITS = dots([[18.7, 53.6], [19.6, 57.4], [21.3, 60.9], [45.3, 54.4], [44.3, 58.2], [42.7, 61.7], [28.5, 63.5], [36.8, 63.4], [18.4, 55.8], [23.6, 63.2]])
const CLAY_FLECKS = dots([[19.3, 55.2], [20.4, 59.3], [45.6, 52.8], [43.6, 60], [33, 63.6], [22, 62.3], [25.9, 63.6]])
const PEBBLES = dots([[23.9, 61], [27.2, 61.7], [30.4, 61.2], [34.1, 61.6], [37.3, 61], [39.9, 61.3]])
const GRIT = dots([[22.4, 55.2], [25.3, 57.1], [28.1, 55.4], [36.4, 55.3], [39.3, 57], [41.8, 55], [24.4, 59.3], [34.5, 58.9], [40, 59.2], [30.2, 58.3]])
const CRUMBLE_DARK = dots([[21.8, 48], [24.7, 48.7], [28.4, 48.9], [36.6, 48.8], [41.3, 48.2], [39.2, 47.3], [25.8, 47.2]])
const CRUMBLE_LIGHT = dots([[23.3, 47.5], [26.9, 48.2], [29.4, 46.6], [35.3, 46.7], [38.1, 48.2], [42.7, 47.7]])

/**
 * A thrown terracotta pot: a rolled rim, sides that turn away from the light,
 * and a front cut away to show the earth and the roots. `bare` leaves the
 * roots out, for when they're drawn on top.
 */
export function PremiumPot({ reflections, bare = false }: { reflections: number; bare?: boolean }) {
  return (
    <g strokeLinecap="round">
      <g filter="url(#pl-shadow-pot)">
        <path d={BODY} fill="url(#pl-pot)" />
      </g>
      <path d={BODY} fill="url(#pl-pot-shade)" />
      {/* rings left by the potter's fingers, then pits and flecks in the clay */}
      <path d="M17.9 54.8 Q18.4 55.1 19 55.300M19 58.6 Q19.7 58.9 20.5 59.100M45 55.3 Q45.6 55.1 46.1 54.800M43.5 59.1 Q44.3 58.9 45 58.600M22.6 63.2 Q32 64.2 41.4 63.2" stroke="oklch(0.36 0.07 40)" strokeWidth="0.22" opacity="0.5" fill="none" />
      <path d={CLAY_PITS} stroke="oklch(0.38 0.07 40)" strokeWidth="0.36" opacity="0.5" />
      <path d={CLAY_FLECKS} stroke="oklch(0.86 0.06 66)" strokeWidth="0.3" opacity="0.5" />

      <path d={WINDOW} fill="url(#pl-cut)" />
      <g transform={SET_IN}>
        <path d={WINDOW} fill="url(#pl-earth)" />
        {/* looser, warmer earth further down, then stones for drainage */}
        <path d="M20.4 57 C23 56 25.8 57.9 29 57.1 S35.5 56.2 38 57.2 S42 56.9 43.5 56.7 C43 58.5 42.3 59.9 41.5 61.1 Q40.6 62.4 39 62.5 Q32 62.9 25 62.5 Q23.4 62.4 22.5 61.1 C21.6 59.8 20.9 58.5 20.4 57 Z" fill="oklch(0.36 0.047 54)" />
        <path d={GRIT} stroke="oklch(0.5 0.05 62)" strokeWidth="0.42" opacity="0.6" />
        <path d={PEBBLES} stroke="oklch(0.47 0.04 62)" strokeWidth="1.5" />
        <path d={PEBBLES} stroke="oklch(0.62 0.04 70)" strokeWidth="0.6" transform="translate(-0.25 -0.3)" opacity="0.7" />
      </g>
      {!bare && <Roots reflections={reflections} />}

      {/* rim: the rounded band, light along its shoulder, the flat top, then down inside */}
      <path d="M14.5 47.1 C14 48.9 14.6 50 16 50.4 Q23 52.2 32 52.2 Q41 52.2 48 50.4 C49.4 50 50 48.9 49.5 47.1 Z" fill="url(#pl-lip)" />
      <path d="M15.7 50.1 Q23 52 32 52 Q41 52 48.3 50.1" stroke="oklch(0.36 0.07 40)" strokeWidth="0.45" opacity="0.55" fill="none" />
      <ellipse cx="32" cy="47.1" rx="17.55" ry="2.95" fill="url(#pl-lip-top)" />
      <path d="M15.6 48.4 C18.6 50 24 50.8 31 50.9 C24 51.3 18 50.6 15.6 48.4 Z" fill="oklch(0.92 0.045 74)" opacity="0.7" />
      <ellipse cx="32" cy="47.2" rx="15.1" ry="2.25" fill="url(#pl-inside)" />
      <path d="M17.7 47.9 C21 46.9 26 46 32 45.8 C38 46 43 46.9 46.3 47.9 C43.5 49 38.5 49.45 32 49.45 C25.5 49.45 20.5 49 17.7 47.9 Z" fill="url(#pl-soil)" />
      <path d={CRUMBLE_DARK} stroke="oklch(0.22 0.03 46)" strokeWidth="0.75" opacity="0.7" />
      <path d={CRUMBLE_LIGHT} stroke="oklch(0.52 0.055 60)" strokeWidth="0.6" opacity="0.7" />
    </g>
  )
}

/** Bits of soil thrown up around the stem: [how far sideways, how high, size]. */
const CRUMBS = [
  [-7.5, 4.2, 0.62], [-4.6, 7, 0.8], [-2.2, 4.6, 0.5], [2.4, 6.2, 0.6], [5, 7.4, 0.75], [8, 3.8, 0.55],
]

/** Soil giving way as something lands in it or pushes up through it. */
export function SoilPuff({ delay }: { delay: number }) {
  return (
    <g fill="oklch(0.4 0.05 56)">
      {CRUMBS.map(([x, y, r], i) => (
        <motion.circle
          key={i}
          cx="32"
          cy="47"
          r={r}
          initial={{ x: x * 0.25, y: 0, opacity: 0 }}
          animate={{ x: [x * 0.25, x * 0.7, x], y: [0, -y, 0.6], opacity: [0, 1, 1, 0] }}
          transition={{
            duration: 0.5 + y * 0.025,
            delay: delay + (i % 3) * 0.03,
            x: { duration: 0.5 + y * 0.025, delay: delay + (i % 3) * 0.03, ease: "linear" },
            // up slowing down, down speeding up
            y: { duration: 0.5 + y * 0.025, delay: delay + (i % 3) * 0.03, ease: ["easeOut", "easeIn"] },
            opacity: { duration: 0.5 + y * 0.025, delay: delay + (i % 3) * 0.03, times: [0, 0.08, 0.92, 1] },
          }}
        />
      ))}
    </g>
  )
}

/** One slow bloom of sunlight behind the plant, for the moments that matter. */
export function SunBloom({ delay }: { delay: number }) {
  return (
    <motion.div
      className="halo pointer-events-none absolute -inset-[30%]"
      initial={{ opacity: 0, transform: "scale(0.35)" }}
      animate={{ opacity: [0, 1, 0.75, 0], transform: ["scale(0.35)", "scale(0.95)", "scale(1.12)", "scale(1.35)"] }}
      transition={{ duration: 2.4, delay, times: [0, 0.3, 0.6, 1], ease: "easeOut" }}
      aria-hidden
    />
  )
}

// --- shared plant-part helpers (static render + spring entrance) -------------

function Stem({ d, width, gradId = "fl-stem", animate }: { d: string; width: number; gradId?: string; animate: boolean }) {
  if (!useDrawn("stem")) return null
  if (!animate) {
    return <path d={d} stroke={`url(#${gradId})`} strokeWidth={width} strokeLinecap="round" fill="none" />
  }
  return (
    <motion.path
      d={d}
      stroke={`url(#${gradId})`}
      strokeWidth={width}
      strokeLinecap="round"
      fill="none"
      initial={{ pathLength: 0, opacity: 0 }}
      animate={{ pathLength: 1, opacity: 1 }}
      transition={{ pathLength: RISE, opacity: { duration: 0.2 } }}
    />
  )
}

interface LeafProps {
  x: number
  y: number
  rot: number
  scale: number
  path?: string
  gradId?: string
  hl?: string
  hlColor?: string
  /** degrees a dormant leaf falls outward from where it normally points */
  droop?: number
  /** by default, the side it points to */
  layer?: PlantLayer
  animate: boolean
  delay: number
}

function Leaf({ x, y, rot, scale, path = LEAF_TEARDROP, gradId = "fl-leaf", hl, hlColor = "oklch(0.86 0.10 134)", droop = 64, layer = rot < 0 ? "left" : "right", animate, delay }: LeafProps) {
  const dormant = useContext(Dormant)
  if (!useDrawn(layer)) return null
  const content = (
    <>
      <g filter="url(#pl-shadow-leaf)">
        <path d={path} fill={`url(#${gradId})`} />
      </g>
      {hl && !dormant && <path d={hl} stroke={hlColor} strokeWidth="0.6" strokeLinecap="round" fill="none" opacity="0.5" />}
    </>
  )
  if (dormant) {
    // Falls away from the stem and curls in a little.
    const fallen = (rot < 0 ? -1 : 1) * (Math.abs(rot) + droop)
    return <g transform={`translate(${x} ${y}) rotate(${fallen}) scale(${scale * 0.78} ${scale * 0.94})`}>{content}</g>
  }
  if (!animate) {
    return <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`}>{content}</g>
  }
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <motion.g
        style={FROM_BASE}
        // folded up against the stem, then opens out past where it rests and back
        initial={{ scaleX: scale * 0.25, scaleY: scale * 0.3, rotate: rot * -0.7, opacity: 0 }}
        animate={{ scaleX: scale, scaleY: scale, rotate: 0, opacity: 1 }}
        transition={{ ...UNFURL, delay: delay * PACE, opacity: { duration: 0.18, delay: delay * PACE } }}
      >
        {content}
      </motion.g>
    </g>
  )
}

/** Generic spring-in group for an "accent" (bloom, bud, canopy, starflower). */
function Pop({ children, centered = false, animate, delay }: { children: ReactNode; centered?: boolean; animate: boolean; delay: number }) {
  if (!useDrawn("head")) return null
  if (!animate) return <g>{children}</g>
  return (
    <motion.g
      style={centered ? undefined : FROM_BASE}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ ...SPRING, delay: delay * PACE, opacity: { duration: 0.3, delay: delay * PACE } }}
    >
      {children}
    </motion.g>
  )
}

// ===========================================================================
// Shared SEED stage — a plump teardrop seed nestled in the soil, just starting
// to split at the tip. The same for every plant, and never any green in it.
// ===========================================================================

/** Middle at 0,0, tip up. */
const SEED = "M0.5 -5.1 C1.3 -3.5 3.5 -1.7 3.5 1.1 C3.5 3.3 2 4.6 0 4.6 C-2 4.6 -3.5 3.3 -3.5 1.1 C-3.5 -1.5 -1.2 -3.1 0.5 -5.1 Z"

/** Seconds before the seed falls, once the screen has settled. */
const DROP_DELAY = 0.35
/** Seconds until it hits the soil. */
export const SEED_LANDS = DROP_DELAY + 0.48

/** `drop` plays the planting: the seed falls in from above, then soil closes over it. */
export function SeedStage({ animate, drop = false }: { animate: boolean; drop?: boolean }) {
  const seed = (
    <g transform="translate(32 44.1) rotate(-13)">
      <path d={SEED} fill="url(#pl-seed)" />
      <g fill="none" strokeLinecap="round">
        {/* ridges running down from the tip */}
        <path d="M0.7 -2.7 C1.7 -1.1 2.1 0.8 1.7 3.300M-0.3 -2.6 C-0.7 -0.9 -0.7 1 -0.3 3.500M-1.3 -1.9 C-2.2 -0.5 -2.4 1.1 -2 2.7" stroke="oklch(0.38 0.07 46)" strokeWidth="0.26" opacity="0.55" />
        <path d="M-1.9 -1.1 C-2.7 0 -2.9 1 -2.7 2" stroke="oklch(0.95 0.045 84)" strokeWidth="0.6" opacity="0.75" />
      </g>
      {/* the split, pale inside */}
      <path d="M0.5 -5.1 C1.1 -4.1 1.05 -2.9 0.3 -1.7 C-0.2 -2.7 -0.25 -3.8 0.5 -5.1 Z" fill="oklch(0.94 0.045 88)" />
      <path d="M0.5 -5.1 C1.1 -4.1 1.05 -2.9 0.3 -1.7" stroke="oklch(0.36 0.07 46)" strokeWidth="0.24" fill="none" />
    </g>
  )
  return (
    <>
      <On layer="stem">
        {/* its shadow falls behind it, away from the light, and never over it */}
        <motion.ellipse
          cx="35.3" cy="47" rx="4.3" ry="0.9" fill="oklch(0.17 0.025 46)"
          initial={drop && animate ? { opacity: 0 } : false}
          animate={{ opacity: 0.5 }}
          transition={{ duration: 0.25, delay: DROP_DELAY + 0.4 }}
        />
        {animate ? (
          <motion.g
            style={FROM_BASE}
            initial={{ y: drop ? -44 : -5, rotate: drop ? -50 : 0, opacity: 0 }}
            // falls, squashes on landing, hops once and settles
            animate={drop ? { y: [-44, 0, 0, -3.4, 0], rotate: [-50, 8, 8, -4, 0], scaleY: [1.06, 1, 0.78, 1.05, 1], scaleX: [0.96, 1, 1.16, 0.98, 1], opacity: 1 } : { y: 0, opacity: 1 }}
            transition={
              drop
                ? { duration: 1.05, delay: DROP_DELAY, times: [0, 0.46, 0.55, 0.76, 1], ease: ["easeIn", "easeOut", "easeOut", "easeIn"], opacity: { duration: 0.2, delay: DROP_DELAY } }
                : SPRING
            }
          >
            {seed}
          </motion.g>
        ) : (
          seed
        )}
      </On>
      <On layer="ground">
        {/* soil heaped against the front of it */}
        {drop && animate && <SoilPuff delay={SEED_LANDS} />}
        <motion.g
          style={FROM_BASE}
          initial={drop && animate ? { scaleY: 0, opacity: 0 } : false}
          animate={{ scaleY: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 130, damping: 11, delay: DROP_DELAY + 0.95, opacity: { duration: 0.15, delay: DROP_DELAY + 0.95 } }}
        >
          <path d="M25.2 48.3 C26.5 47 28.2 46.3 29.6 46.5 C31 46.9 33 47 34.4 46.6 C36 46.3 37.5 47.1 38.8 48.3 C35.5 49.2 28.5 49.2 25.2 48.3 Z" fill="url(#pl-soil)" />
          <path d="M28.3 47.200h.01M35.8 47.300h.01M31.7 47.700h.01" stroke="oklch(0.54 0.055 60)" strokeWidth="0.7" strokeLinecap="round" opacity="0.75" />
          <path d="M29.9 48h.01M34 47.900h.01M26.9 48h.01" stroke="oklch(0.22 0.03 46)" strokeWidth="0.75" strokeLinecap="round" opacity="0.7" />
        </motion.g>
      </On>
    </>
  )
}

// ===========================================================================
// FLOWER
// ===========================================================================

function FlowerLeaves({ animate, scaleTop }: { animate: boolean; scaleTop: number }) {
  return (
    <>
      <Leaf x={31.6} y={41} rot={-52} scale={1} hl={HL_TEARDROP} animate={animate} delay={0.5} />
      <Leaf x={32.4} y={41} rot={50} scale={1} hl={HL_TEARDROP} animate={animate} delay={0.6} />
      <Leaf x={31.7} y={31} rot={-46} scale={0.9} hl={HL_TEARDROP} animate={animate} delay={0.74} />
      <Leaf x={32.3} y={31} rot={48} scale={0.9} hl={HL_TEARDROP} animate={animate} delay={0.84} />
      <Leaf x={31.9} y={22} rot={-40} scale={scaleTop} hl={HL_TEARDROP} animate={animate} delay={0.98} />
      <Leaf x={32.1} y={22} rot={42} scale={scaleTop} hl={HL_TEARDROP} animate={animate} delay={1.08} />
    </>
  )
}

function Bloom({ animate, delay }: { animate: boolean; delay: number }) {
  const cx = 32
  const cy = 10.5
  return (
    <Pop centered animate={animate} delay={delay}>
      <g filter="url(#pl-shadow-leaf)">
        {[36, 108, 180, 252, 324].map((a) => (
          <ellipse key={`b${a}`} cx={cx} cy={cy - 5.8} rx="3.5" ry="5.7" fill="url(#fl-petal-back)" transform={`rotate(${a} ${cx} ${cy})`} />
        ))}
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={`f${a}`} cx={cx} cy={cy - 5.3} rx="3.1" ry="5.2" fill="url(#fl-petal)" transform={`rotate(${a} ${cx} ${cy})`} />
        ))}
      </g>
      <circle cx={cx} cy={cy} r="2.7" fill="url(#fl-center)" />
    </Pop>
  )
}

/** Dormant bud or bloom: the stem bends over near the top and the head hangs. */
function HangingFlower({ children }: { children: ReactNode }) {
  return (
    <>
      <Stem d="M32 47.5 C30.6 38 31 25 33.2 18.5 C34.8 13.8 39.4 13.8 40.4 18.4" width={2.2} animate={false} />
      <FlowerLeaves animate={false} scaleTop={0.7} />
      <On layer="head">
        <g transform="translate(40.8 18.4) rotate(168) scale(0.8)">{children}</g>
      </On>
    </>
  )
}

function FlowerStage({ stage, animate }: { stage: GrowthStage; animate: boolean }) {
  const dormant = useContext(Dormant)
  if (dormant && (stage === "budding" || stage === "flowering")) {
    return (
      <HangingFlower>
        {/* petals fold shut around the center while it rests */}
        {stage === "flowering" ? (
          <g filter="url(#pl-shadow-leaf)">
            {[-34, 34, -17, 17, 0].map((a, i) => (
              <ellipse key={a} cx="0" cy="-5.6" rx="2.7" ry="5.6" fill={i < 2 ? "url(#fl-petal-back)" : "url(#fl-petal)"} transform={`rotate(${a})`} />
            ))}
          </g>
        ) : (
          <path d="M0 -9 C-3.2 -7.4 -3.2 -1.6 0 0 C3.2 -1.6 3.2 -7.4 0 -9 Z" fill="url(#fl-bud)" />
        )}
        <path d="M-2.6 -1.8 Q0 1.6 2.6 -1.8" stroke="url(#fl-leaf)" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      </HangingFlower>
    )
  }
  switch (stage) {
    case "sprout":
      return (
        <>
          <Stem d="M32 47.5 C31.3 44 32.7 40.5 32 37" width={1.3} animate={animate} />
          <Leaf x={32} y={37.5} rot={-62} scale={0.5} path={LEAF_COT} gradId="fl-leaf-young" animate={animate} delay={0.55} />
          <Leaf x={32} y={37.5} rot={62} scale={0.5} path={LEAF_COT} gradId="fl-leaf-young" animate={animate} delay={0.68} />
        </>
      )
    case "sapling":
      return (
        <>
          <Stem d="M32 47.5 C30.8 41 33.2 33 32 28" width={2} animate={animate} />
          <Leaf x={31.6} y={42} rot={-52} scale={0.7} hl={HL_TEARDROP} animate={animate} delay={0.5} />
          <Leaf x={32.4} y={42} rot={50} scale={0.7} hl={HL_TEARDROP} animate={animate} delay={0.6} />
          <Leaf x={31.7} y={36} rot={-46} scale={0.66} hl={HL_TEARDROP} animate={animate} delay={0.72} />
          <Leaf x={32.3} y={36} rot={54} scale={0.66} hl={HL_TEARDROP} animate={animate} delay={0.82} />
          <Leaf x={31.9} y={30.5} rot={-40} scale={0.6} hl={HL_TEARDROP} animate={animate} delay={0.94} />
          <Leaf x={32.1} y={30.5} rot={42} scale={0.6} hl={HL_TEARDROP} animate={animate} delay={1.04} />
        </>
      )
    case "budding":
      return (
        <>
          <Stem d="M32 47.5 C30.6 39 33.4 24 32 14" width={2.4} animate={animate} />
          <FlowerLeaves animate={animate} scaleTop={0.74} />
          <Pop animate={animate} delay={1.2}>
            <path d="M30.6 15 C29.2 13 30 10.5 32 11" stroke="oklch(0.5 0.13 150)" strokeWidth="1.4" strokeLinecap="round" fill="none" />
            <path d="M33.4 15 C34.8 13 34 10.5 32 11" stroke="oklch(0.5 0.13 150)" strokeWidth="1.4" strokeLinecap="round" fill="none" />
            <g filter="url(#pl-shadow-leaf)">
              <path d="M32 7.4 C28.8 9 28.8 14.6 32 16 C35.2 14.6 35.2 9 32 7.4 Z" fill="url(#fl-bud)" />
            </g>
          </Pop>
        </>
      )
    case "flowering":
      return (
        <>
          <Stem d="M32 47.5 C30.5 38 33.5 22 32 11" width={2.6} animate={animate} />
          <FlowerLeaves animate={animate} scaleTop={0.76} />
          <Bloom animate={animate} delay={1.2} />
        </>
      )
    default:
      return null
  }
}

// ===========================================================================
// SUCCULENT — low rosette, no stem, cooler sage, reddish tips + starflower
// ===========================================================================

interface RosetteLeaf {
  rot: number
  scale: number
  back?: boolean
  tip?: boolean
}

function Rosette({ cy, leaves, animate, baseDelay = 0.5 }: { cy: number; leaves: RosetteLeaf[]; animate: boolean; baseDelay?: number }) {
  // back layer first for depth, then front
  const ordered = [...leaves].sort((a, b) => Number(b.back) - Number(a.back))
  return (
    <>
      {ordered.map((l, i) => (
        <Leaf
          key={i}
          x={32}
          y={cy}
          rot={l.rot}
          scale={l.scale}
          path={LEAF_FLESHY}
          gradId={l.tip ? "succ-tip" : l.back ? "succ-leaf-back" : "succ-leaf"}
          hl={l.back ? undefined : HL_FLESHY}
          hlColor="oklch(0.88 0.05 158)"
          // a rosette sits on the soil, so it flattens and spills over the rim
          droop={l.rot === 0 ? 0 : Math.min(36, 106 - Math.abs(l.rot))}
          // the outer ring sits behind the inner one, whichever way it points
          layer={l.back ? "left" : "right"}
          animate={animate}
          delay={baseDelay + i * 0.09}
        />
      ))}
    </>
  )
}

function Starflower({ animate, delay }: { animate: boolean; delay: number }) {
  const cx = 32
  const cy = 31
  if (useContext(Dormant)) return null
  return (
    <Pop centered animate={animate} delay={delay}>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse key={a} cx={cx} cy={cy - 2.3} rx="1.2" ry="2.4" fill="url(#succ-star)" transform={`rotate(${a} ${cx} ${cy})`} />
      ))}
      <circle cx={cx} cy={cy} r="1.2" fill="oklch(0.85 0.10 95)" />
    </Pop>
  )
}

function SucculentStage({ stage, animate }: { stage: GrowthStage; animate: boolean }) {
  switch (stage) {
    case "sprout":
      return <Rosette cy={46} leaves={[{ rot: -32, scale: 0.42 }, { rot: 0, scale: 0.46 }, { rot: 32, scale: 0.42 }]} animate={animate} />
    case "sapling":
      return (
        <Rosette
          cy={46}
          leaves={[
            { rot: -72, scale: 0.56, back: true },
            { rot: 72, scale: 0.56, back: true },
            { rot: -40, scale: 0.64 },
            { rot: 0, scale: 0.7 },
            { rot: 40, scale: 0.64 },
          ]}
          animate={animate}
        />
      )
    case "budding":
      return (
        <Rosette
          cy={46}
          leaves={[
            { rot: -84, scale: 0.6, back: true },
            { rot: -56, scale: 0.66, back: true },
            { rot: 56, scale: 0.66, back: true },
            { rot: 84, scale: 0.6, back: true },
            { rot: -42, scale: 0.74 },
            { rot: -16, scale: 0.8 },
            { rot: 16, scale: 0.8 },
            { rot: 42, scale: 0.74 },
            { rot: 0, scale: 0.84 },
          ]}
          animate={animate}
        />
      )
    case "flowering":
      return (
        <>
          <Rosette
            cy={46}
            leaves={[
              { rot: -88, scale: 0.62, back: true, tip: true },
              { rot: -62, scale: 0.68, back: true, tip: true },
              { rot: 62, scale: 0.68, back: true, tip: true },
              { rot: 88, scale: 0.62, back: true, tip: true },
              { rot: -46, scale: 0.78 },
              { rot: -22, scale: 0.86 },
              { rot: 0, scale: 0.9 },
              { rot: 22, scale: 0.86 },
              { rot: 46, scale: 0.78 },
              { rot: -34, scale: 0.7 },
              { rot: 34, scale: 0.7 },
            ]}
            animate={animate}
          />
          <Starflower animate={animate} delay={1.15} />
        </>
      )
    default:
      return null
  }
}

// ===========================================================================
// HERB — upright, branching basil; muted greens, oval veined leaves
// ===========================================================================

function herbLeaf(x: number, y: number, rot: number, scale: number, deep: boolean, animate: boolean, delay: number) {
  return (
    <Leaf
      key={`${x}-${y}-${rot}`}
      x={x}
      y={y}
      rot={rot}
      scale={scale}
      path={LEAF_OVAL}
      gradId={deep ? "herb-leaf-deep" : "herb-leaf"}
      hl="M0 -1.4 L0 -9.2"
      hlColor="oklch(0.8 0.07 138)"
      animate={animate}
      delay={delay}
    />
  )
}

function whiteBuds(cx: number, cy: number) {
  return (
    <g>
      <circle cx={cx} cy={cy} r="1" fill="oklch(0.95 0.012 110)" />
      <circle cx={cx - 1.6} cy={cy + 1} r="0.8" fill="oklch(0.93 0.012 110)" />
      <circle cx={cx + 1.6} cy={cy + 1} r="0.8" fill="oklch(0.93 0.012 110)" />
      <circle cx={cx} cy={cy + 2.1} r="0.7" fill="oklch(0.91 0.012 110)" />
    </g>
  )
}

function HerbStage({ stage, animate }: { stage: GrowthStage; animate: boolean }) {
  const dormant = useContext(Dormant)
  switch (stage) {
    case "sprout":
      return (
        <>
          <Stem d="M32 47.5 C31.4 44 32.6 41 32 38" width={1.3} gradId="herb-stem" animate={animate} />
          <Leaf x={32} y={38.5} rot={-58} scale={0.62} path={LEAF_COT} gradId="herb-leaf" animate={animate} delay={0.55} />
          <Leaf x={32} y={38.5} rot={58} scale={0.62} path={LEAF_COT} gradId="herb-leaf" animate={animate} delay={0.68} />
        </>
      )
    case "sapling":
      return (
        <>
          <Stem d="M32 47.5 C31 41 33 33 32 29" width={1.7} gradId="herb-stem" animate={animate} />
          {herbLeaf(31.4, 42, -54, 0.62, false, animate, 0.5)}
          {herbLeaf(32.6, 42, 52, 0.62, false, animate, 0.6)}
          {herbLeaf(31.6, 35, -48, 0.58, false, animate, 0.72)}
          {herbLeaf(32.4, 35, 52, 0.58, false, animate, 0.82)}
          {herbLeaf(32, 30, 0, 0.5, false, animate, 0.94)}
        </>
      )
    case "budding":
      return (
        <>
          <Stem d="M32 47.5 C31.4 42 32.4 30 32 24" width={2} gradId="herb-stem" animate={animate} />
          <Stem d="M32 38 C29 35 26.5 31 26 27" width={1.5} gradId="herb-stem" animate={animate} />
          <Stem d="M32 38 C35 35 37.5 31 38 27" width={1.5} gradId="herb-stem" animate={animate} />
          {herbLeaf(26, 26.5, -40, 0.6, false, animate, 0.6)}
          {herbLeaf(38, 26.5, 40, 0.6, false, animate, 0.7)}
          {herbLeaf(31.4, 33, -50, 0.66, false, animate, 0.82)}
          {herbLeaf(32.6, 33, 50, 0.66, false, animate, 0.92)}
          {herbLeaf(32, 24, 0, 0.66, false, animate, 1.04)}
        </>
      )
    case "flowering":
      return (
        <>
          <Stem d="M32 47.5 C31.4 42 32.4 28 32 22" width={2.2} gradId="herb-stem" animate={animate} />
          <Stem d="M32 36 C28 33 24.5 28 24 23" width={1.7} gradId="herb-stem" animate={animate} />
          <Stem d="M32 36 C36 33 39.5 28 40 23" width={1.7} gradId="herb-stem" animate={animate} />
          {herbLeaf(24, 22.5, -42, 0.74, true, animate, 0.55)}
          {herbLeaf(40, 22.5, 42, 0.74, true, animate, 0.65)}
          {herbLeaf(31.2, 32, -52, 0.8, true, animate, 0.78)}
          {herbLeaf(32.8, 32, 52, 0.8, true, animate, 0.88)}
          {herbLeaf(30.8, 24, -44, 0.72, true, animate, 1.0)}
          {herbLeaf(33.2, 24, 44, 0.72, true, animate, 1.1)}
          {!dormant && (
            <Pop animate={animate} delay={1.2}>
              {whiteBuds(24, 18)}
              {whiteBuds(40, 18)}
              {whiteBuds(32, 18)}
            </Pop>
          )}
        </>
      )
    default:
      return null
  }
}

// ===========================================================================
// TREE (sapling) — woody trunk, canopy of overlapping gradient blobs, blossoms
// ===========================================================================

function Trunk({ d, width, animate }: { d: string; width: number; animate: boolean }) {
  return <Stem d={d} width={width} gradId="tree-trunk" animate={animate} />
}

function Canopy({ cx, cy, animate, delay, blossoms }: { cx: number; cy: number; animate: boolean; delay: number; blossoms?: boolean }) {
  if (useContext(Dormant)) {
    // Thinned out: a few leaves still hanging from bare branches.
    return (
      <>
        {[
          [-6.5, 4, -40], [-5, 7.5, -20], [-1.5, 4.5, -30], [0.5, 5.5, 40], [2, 3.5, 20], [5, 7.5, 24], [6.5, 4, 44], [-3.5, 10, -48], [3.6, 10, 46],
        ].map(([dx, dy, rot]) => (
          <Leaf key={`${dx}`} x={cx + dx} y={cy + dy} rot={rot} scale={0.72} path={LEAF_TREE} gradId={dx < 0 ? "tree-leaf" : "tree-leaf-deep"} droop={100} animate={false} delay={0} />
        ))}
      </>
    )
  }
  const blobs = [
    { dx: 0, dy: 1, r: 9, deep: true },
    { dx: -6.5, dy: 2.5, r: 6, deep: true },
    { dx: 6.5, dy: 2.5, r: 6, deep: true },
    { dx: -3.5, dy: -4, r: 6.5, deep: false },
    { dx: 3.5, dy: -4, r: 6.5, deep: false },
    { dx: 0, dy: -1, r: 7, deep: false },
  ]
  return (
    <Pop animate={animate} delay={delay}>
      <g filter="url(#pl-shadow-leaf)">
        {blobs.map((b, i) => (
          <circle key={i} cx={cx + b.dx} cy={cy + b.dy} r={b.r} fill={b.deep ? "url(#tree-leaf-deep)" : "url(#tree-leaf)"} />
        ))}
      </g>
      {/* highlight arcs */}
      <path d={`M${cx - 5} ${cy - 4} Q${cx - 1} ${cy - 7} ${cx + 3} ${cy - 5.5}`} stroke="oklch(0.78 0.1 140)" strokeWidth="0.8" strokeLinecap="round" fill="none" opacity="0.5" />
      {blossoms && (
        <g>
          {[
            [cx - 5, cy - 1],
            [cx + 4, cy - 3],
            [cx - 1, cy + 4],
            [cx + 6, cy + 2],
            [cx + 1, cy - 6],
          ].map(([bx, by], i) => (
            <circle key={i} cx={bx} cy={by} r="1.2" fill="url(#tree-blossom)" />
          ))}
        </g>
      )}
    </Pop>
  )
}

function TreeStage({ stage, animate }: { stage: GrowthStage; animate: boolean }) {
  switch (stage) {
    case "sprout":
      // sturdier, straighter woody stem with a browner base + a single oval leaf
      return (
        <>
          <On layer="stem">
            <ellipse cx="32" cy="46.5" rx="2.6" ry="1.3" fill="oklch(0.4 0.05 58)" />
          </On>
          <Trunk d="M32 47 L31.7 39" width={2.4} animate={animate} />
          <Leaf x={31.7} y={39.5} rot={28} scale={0.62} path={LEAF_OVAL} gradId="tree-leaf" hl="M0 -1.4 L0 -8.6" hlColor="oklch(0.78 0.1 142)" animate={animate} delay={0.55} />
        </>
      )
    case "sapling":
      return (
        <>
          <Trunk d="M32 47 C31.6 40 32.2 34 32 30" width={2.6} animate={animate} />
          <Leaf x={31.6} y={41} rot={-46} scale={0.56} path={LEAF_TREE} animate={animate} delay={0.5} />
          <Leaf x={32.4} y={41} rot={46} scale={0.56} path={LEAF_TREE} animate={animate} delay={0.6} />
          <Leaf x={31.7} y={35} rot={-40} scale={0.54} path={LEAF_TREE} animate={animate} delay={0.72} />
          <Leaf x={32.3} y={35} rot={42} scale={0.54} path={LEAF_TREE} animate={animate} delay={0.82} />
          <Leaf x={32} y={30} rot={0} scale={0.5} path={LEAF_TREE} animate={animate} delay={0.94} />
        </>
      )
    case "budding":
      return (
        <>
          <Trunk d="M32 47 C31.7 40 32.3 32 32 27" width={3} animate={animate} />
          <Trunk d="M32 33 C29 31 27 28 26.5 25" width={2} animate={animate} />
          <Trunk d="M32 33 C35 31 37 28 37.5 25" width={2} animate={animate} />
          <Canopy cx={32} cy={22} animate={animate} delay={0.7} />
        </>
      )
    case "flowering":
      return (
        <>
          <Trunk d="M32 47 C31.7 40 32.3 31 32 26" width={3.2} animate={animate} />
          <Trunk d="M32 32 C28.5 30 26 27 25.5 24" width={2.1} animate={animate} />
          <Trunk d="M32 32 C35.5 30 38 27 38.5 24" width={2.1} animate={animate} />
          <Canopy cx={32} cy={20} animate={animate} delay={0.7} blossoms />
        </>
      )
    default:
      return null
  }
}

// ===========================================================================
// Routing
// ===========================================================================

/** Renders the right plant body for a type + stage (seed is shared). */
export function PlantStageBody({ type, stage, dormant = false, animate }: { type: PlantType; stage: GrowthStage; dormant?: boolean; animate: boolean }) {
  if (stage === "seed") return <SeedStage animate={animate && !dormant} />
  if (dormant) {
    return (
      <Dormant.Provider value>
        <g transform="rotate(4 32 47.5)">
          <SpeciesBody type={type} stage={stage} animate={false} />
        </g>
        {/* a couple of leaves on the ground beside the pot */}
        <On layer="ground">
          {type !== "succulent" && <Collar />}
          <g fill={`url(#${FALLEN_LEAF[type]})`}>
            <path d={LEAF_TREE} transform="translate(9.5 64.6) rotate(82) scale(0.62)" />
            <path d={LEAF_TREE} transform="translate(54 64.4) rotate(-74) scale(0.52)" />
          </g>
        </On>
      </Dormant.Provider>
    )
  }
  return (
    <>
      <SpeciesBody type={type} stage={stage} animate={animate} />
      <On layer="ground">{type !== "succulent" && <Collar />}</On>
    </>
  )
}

/** Soil gathered around the foot of a stem, so it grows out of the pot instead of standing on it. */
function Collar() {
  return (
    <g strokeLinecap="round">
      <path d="M27.4 48.7 C28.2 47.6 29.6 47.1 30.8 47.3 C31.6 47.5 32.6 47.5 33.4 47.2 C34.7 47 36 47.7 36.8 48.7 C34.2 49.3 30 49.3 27.4 48.7 Z" fill="url(#pl-soil)" />
      <path d="M29.6 48h.01M34.7 47.9h.01" stroke="oklch(0.54 0.055 60)" strokeWidth="0.6" opacity="0.75" />
      <path d="M31.2 48.4h.01M33.2 48.5h.01" stroke="oklch(0.22 0.03 46)" strokeWidth="0.65" opacity="0.7" />
    </g>
  )
}

const FALLEN_LEAF: Record<PlantType, string> = {
  flower: "fl-leaf",
  succulent: "succ-leaf-back",
  herb: "herb-leaf",
  sapling: "tree-leaf",
}

function SpeciesBody({ type, stage, animate }: { type: PlantType; stage: GrowthStage; animate: boolean }) {
  switch (type) {
    case "flower":
      return <FlowerStage stage={stage} animate={animate} />
    case "succulent":
      return <SucculentStage stage={stage} animate={animate} />
    case "herb":
      return <HerbStage stage={stage} animate={animate} />
    case "sapling":
      return <TreeStage stage={stage} animate={animate} />
  }
}

/** A loose leaf from each species. `young` is the same for all, so a seed doesn't give away what it will be. */
const LOOSE_LEAF: Record<PlantType | "young", { path: string; gradId: string; vein: string; veinColor: string }> = {
  flower: { path: LEAF_TEARDROP, gradId: "fl-leaf", vein: "M0 -1.2 L0 -9", veinColor: "oklch(0.86 0.10 134)" },
  succulent: { path: LEAF_FLESHY, gradId: "succ-leaf", vein: HL_FLESHY, veinColor: "oklch(0.88 0.05 158)" },
  herb: { path: LEAF_OVAL, gradId: "herb-leaf", vein: "M0 -1.4 L0 -9.2", veinColor: "oklch(0.8 0.07 138)" },
  sapling: { path: LEAF_TREE, gradId: "tree-leaf", vein: "M0 -1 L0 -6.6", veinColor: "oklch(0.78 0.1 142)" },
  young: { path: LEAF_COT, gradId: "fl-leaf-young", vein: "M0 -0.8 L0 -4.4", veinColor: "oklch(0.9 0.08 134)" },
}

/** One leaf on its own, `height` px tall. Takes its color from the plant on screen. */
export function LeafGlyph({ type, young, height }: { type: PlantType; young: boolean; height: number }) {
  const { path, gradId, vein, veinColor } = LOOSE_LEAF[young ? "young" : type]
  const tall = young ? 5.8 : type === "sapling" ? 7.9 : type === "succulent" ? 11.8 : 11
  return (
    <svg viewBox={`${-tall / 2} ${-tall} ${tall} ${tall}`} width={height} height={height} className="block overflow-visible">
      <path d={path} fill={`url(#${gradId})`} />
      <path d={vein} stroke={veinColor} strokeWidth={tall * 0.05} strokeLinecap="round" fill="none" opacity="0.6" />
    </svg>
  )
}

/**
 * Onboarding "choose your plant" picker — each plant at its best: fully grown,
 * with the roots and color that come from reflecting.
 */
export function PlantArt({ type, className }: { type: PlantType; className?: string }) {
  return (
    <svg viewBox="0 0 64 66" className={className} role="img" aria-label={`${type} illustration`}>
      <PlantDefs reflections={FULL_COLOR_AT} />
      <ellipse {...PLANT_GLOW} fill="url(#pl-sun)" opacity={PLANT_GLOW_BASE} />
      <GroundShadow />
      <PremiumPot reflections={FULL_COLOR_AT} />
      <PlantStageBody type={type} stage="flowering" animate={false} />
    </svg>
  )
}
