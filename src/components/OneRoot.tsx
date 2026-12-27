import { motion } from "motion/react"
import { PlantDefs, PlantStageBody } from "@/components/PlantArt"

/** The soil line, and where the one plant stands. */
const SOIL = 120
const ONE = 236

/** x, height, which way it slumps, and when it comes up (ms). Uneven on purpose: nobody is tending them. */
const MANY = [
  { x: 24, tall: 30, slump: -24, delay: 60 },
  { x: 50, tall: 21, slump: 30, delay: 210 },
  { x: 78, tall: 35, slump: 26, delay: 0 },
  { x: 105, tall: 23, slump: -32, delay: 270 },
  { x: 131, tall: 28, slump: 22, delay: 140 },
]

/** Path and width. The first five leave the stem; the rest fork off those. */
const ROOTS: [string, number][] = [
  ["M236 120 C238 145 233 170 236 206", 4],
  ["M235 122 C226 142 210 156 203 190", 3.4],
  ["M237 122 C247 142 262 154 270 187", 3.4],
  ["M234 121 C214 130 190 134 176 162", 3],
  ["M238 121 C258 130 282 132 297 158", 3],
  ["M218 151 C217 165 222 176 219 194", 2.2],
  ["M254 150 C254 164 250 176 253 195", 2.2],
  ["M203 134 C197 144 195 152 191 168", 2],
  ["M269 133 C276 143 279 150 283 170", 2],
]

type Mood = "hidden" | "up" | "tired"

/** Five thin seedlings that wilt, beside one that takes root. `grown` is when that happens. */
export function OneRoot({ up, grown, reduce }: { up: boolean; grown: boolean; reduce: boolean }) {
  return (
    <svg viewBox="0 0 320 224" className="block w-full" aria-hidden>
      <defs>
        <linearGradient id="or-soil" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="oklch(0.41 0.052 52)" />
          <stop offset="100%" stopColor="oklch(0.28 0.04 46)" />
        </linearGradient>
        <radialGradient id="or-light" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="oklch(0.9 0.085 84)" stopOpacity="0.75" />
          <stop offset="55%" stopColor="oklch(0.91 0.07 86)" stopOpacity="0.3" />
          <stop offset="100%" stopColor="oklch(0.91 0.07 86)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <PlantDefs reflections={15} />

      <ellipse
        cx={ONE}
        cy="66"
        rx="96"
        ry="78"
        fill="url(#or-light)"
        className="transition-opacity duration-1000 ease-out motion-reduce:transition-none"
        opacity={grown ? 1 : 0}
      />
      <path d={`M0 ${SOIL + 1} C40 ${SOIL - 3} 80 ${SOIL + 3} 130 ${SOIL} C180 ${SOIL - 3} 205 ${SOIL - 3} 240 ${SOIL - 1} C280 ${SOIL + 1} 300 ${SOIL - 1} 320 ${SOIL + 1} V224 H0 Z`} fill="url(#or-soil)" />
      <g strokeLinecap="round" fill="none">
        <path d="M16 158h.01M62 186h.01M98 150h.01M146 200h.01M36 206h.01M118 178h.01M160 142h.01M306 196h.01M172 212h.01M290 212h.01" stroke="oklch(0.56 0.045 62)" strokeWidth="3.4" opacity="0.5" />
        <path d="M44 148h.01M84 206h.01M138 160h.01M152 180h.01M22 184h.01M72 160h.01M310 140h.01M210 210h.01M262 208h.01" stroke="oklch(0.22 0.03 46)" strokeWidth="2.6" opacity="0.6" />
      </g>

      {MANY.map(({ x, tall, slump, delay }) => (
        <Seedling key={x} x={x} tall={tall} slump={slump} mood={grown ? "tired" : up ? "up" : "hidden"} delay={reduce ? 0 : delay} />
      ))}

      {/* it starts out no different from the others */}
      {grown ? (
        <>
          <g stroke="oklch(0.82 0.055 82)" strokeLinecap="round" fill="none">
            {ROOTS.map(([d, width], i) => (
              <motion.path
                key={d}
                d={d}
                strokeWidth={width}
                initial={reduce ? false : { pathLength: 0, pathSpacing: 2, opacity: 0 }}
                animate={{ pathLength: 1, pathSpacing: 2, opacity: 1 }}
                transition={{ duration: 1.25, delay: i < 5 ? 0.15 + i * 0.07 : 0.85 + (i - 5) * 0.08, ease: [0.3, 0, 0.2, 1], opacity: { duration: 0.15, delay: i < 5 ? 0.15 + i * 0.07 : 0.85 + (i - 5) * 0.08 } }}
              />
            ))}
          </g>
          <g transform={`translate(${ONE} ${SOIL}) scale(2.3) translate(-32 -48.4)`}>
            <PlantStageBody type="flower" stage="flowering" animate={!reduce} />
          </g>
        </>
      ) : (
        <Seedling x={ONE} tall={27} slump={0} mood={up ? "up" : "hidden"} delay={90} />
      )}
    </svg>
  )
}

const LEAF = "M0 0 C -6 -2 -6.8 -9.2 0 -11.6 C 6.8 -9.2 6 -2 0 0 Z"
const COLOR = { fresh: "oklch(0.66 0.135 142)", spent: "oklch(0.66 0.055 88)" }

/** Transitions, so it can be interrupted and picks up from wherever it is. */
function Seedling({ x, tall, slump, mood, delay }: { x: number; tall: number; slump: number; mood: Mood; delay: number }) {
  const tired = mood === "tired"
  const move = "transition-transform duration-[900ms] ease-[cubic-bezier(0.34,1.3,0.64,1)] motion-reduce:transition-none"
  const tint = "transition-colors duration-[1100ms] ease-out motion-reduce:transition-none"
  const wait = { transitionDelay: `${delay}ms` }
  return (
    <g transform={`translate(${x} ${SOIL})`}>
      <path d="M0 0 C-1 4 -4 5 -4.5 10 M0 0 C1 4 3.5 6 3 12" stroke="oklch(0.74 0.045 80)" strokeWidth="1.1" strokeLinecap="round" fill="none" opacity="0.75" />
      <g
        className={"transition-[transform,opacity] duration-[900ms] ease-[cubic-bezier(0.34,1.3,0.64,1)] motion-reduce:transition-none"}
        style={{ ...wait, opacity: mood === "hidden" ? 0 : 1, transform: mood === "hidden" ? "scale(0.55)" : tired ? `rotate(${slump}deg) scale(1, 0.86)` : "none" }}
      >
        <g className={tint} style={{ ...wait, color: tired ? COLOR.spent : COLOR.fresh }}>
          <path d={`M0 1 C-1.6 ${-tall * 0.35} 1.6 ${-tall * 0.7} 0 ${-tall}`} stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <g transform={`translate(0 ${-tall})`} fill="currentColor">
            {[-1, 1].map((side) => (
              <path key={side} d={LEAF} className={move} style={{ ...wait, transform: `rotate(${side * (tired ? 138 : 60)}deg) scale(${tired ? 0.82 : 1})` }} />
            ))}
          </g>
        </g>
      </g>
    </g>
  )
}
