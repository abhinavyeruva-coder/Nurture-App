import type { CSSProperties } from "react"
import { PlantDefs, PlantStageBody, PremiumPot } from "@/components/PlantArt"
import type { PlantType } from "@/lib/profile"

/** Dust in the light: where each speck starts and drifts to (px from the middle), and its timing (s). */
const DUST = [
  ["-70px, -10px", "-44px, -64px", 9, 0],
  ["26px, 30px", "52px, -34px", 11, -4],
  ["-20px, -60px", "8px, -104px", 10, -7],
  ["84px, 10px", "98px, -46px", 12, -2],
] as const

/** The greenhouse before anything has moved in: morning light, one shelf, and the shape of what's coming. */
export function EmptyShelf({ plant, ready }: { plant: PlantType; ready: boolean }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center pb-12 text-center">
      <div className="relative w-full max-w-[21rem]">
        <svg viewBox="0 0 336 330" className="w-full overflow-visible" role="img" aria-label="An empty wooden shelf in the sun, with the faint shape of a potted plant">
          <PlantDefs reflections={15} />
          <defs>
            <linearGradient id="gh-pane" x1="0.2" y1="0" x2="0.8" y2="1">
              <stop offset="0%" stopColor="oklch(0.955 0.06 86)" />
              <stop offset="60%" stopColor="oklch(0.945 0.045 96)" stopOpacity="0.75" />
              <stop offset="100%" stopColor="oklch(0.92 0.045 125)" stopOpacity="0.45" />
            </linearGradient>
            <linearGradient id="gh-ray" gradientUnits="userSpaceOnUse" x1="110" y1="60" x2="250" y2="300">
              <stop offset="0%" stopColor="oklch(0.95 0.09 88)" stopOpacity="0.75" />
              <stop offset="100%" stopColor="oklch(0.95 0.08 86)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="gh-wood" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="oklch(0.74 0.055 66)" />
              <stop offset="100%" stopColor="oklch(0.6 0.058 59)" />
            </linearGradient>
            <radialGradient id="gh-pool">
              <stop offset="0%" stopColor="oklch(0.95 0.08 88)" stopOpacity="0.85" />
              <stop offset="100%" stopColor="oklch(0.93 0.07 88)" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="gh-shade">
              <stop offset="0%" stopColor="oklch(0.4 0.06 70)" stopOpacity="0.2" />
              <stop offset="100%" stopColor="oklch(0.4 0.06 70)" stopOpacity="0" />
            </radialGradient>
            <clipPath id="gh-glass">
              <path d="M68 268V120A100 100 0 0 1 268 120V268Z" />
            </clipPath>
            {/* fills whatever it's given with one flat color */}
            <filter id="gh-shape" x="-20%" y="-20%" width="140%" height="140%">
              <feFlood floodColor="#c2c6a4" />
              <feComposite in2="SourceAlpha" operator="in" />
              <feGaussianBlur stdDeviation="0.35" />
            </filter>
          </defs>

          {/* the glasshouse window */}
          <path d="M68 268V120A100 100 0 0 1 268 120V268Z" fill="url(#gh-pane)" />
          <g stroke="oklch(0.995 0.008 92)" strokeWidth="3.5" fill="none">
            <path d="M68 268V120A100 100 0 0 1 268 120V268" />
            <path d="M168 20V268M118 33.4V268M218 33.4V268M68 120H268M68 194H268" strokeWidth="2.25" />
          </g>

          <g filter="url(#gh-shape)" transform="translate(88 104.5) scale(2.5)">
            <PremiumPot reflections={0} bare />
            <PlantStageBody type={plant} stage="flowering" animate={false} />
          </g>

          {/* sun coming through it, slowly brightening and dimming */}
          <g clipPath="url(#gh-glass)">
            <g fill="url(#gh-ray)" className="animate-[glow_8s_ease-in-out_infinite]">
              <path d="M40 60L104 -4L300 276H200Z" />
              <path d="M126 -8L152 -16L352 268H322Z" opacity="0.7" />
            </g>
          </g>

          {/* the shelf */}
          <path d="M70 276V300Q70 306 64 306M266 276V300Q266 306 272 306" stroke="oklch(0.56 0.055 58)" strokeWidth="5" strokeLinecap="round" fill="none" />
          <ellipse cx="168" cy="288" rx="156" ry="13" fill="url(#gh-shade)" />
          <rect x="8" y="264.5" width="320" height="13" rx="6.5" fill="url(#gh-wood)" />
          <path d="M34 270.5H128M150 272.5H236M252 269.5H304" stroke="oklch(0.52 0.055 57)" strokeWidth="0.8" strokeLinecap="round" opacity="0.5" />
          <ellipse cx="226" cy="268" rx="72" ry="5" fill="url(#gh-pool)" />
        </svg>
        <div className="pointer-events-none absolute left-1/2 top-1/2 motion-reduce:hidden" aria-hidden>
          {DUST.map(([from, to, time, delay]) => (
            <span
              key={from}
              className="mote-light mote-drift absolute size-1 rounded-full"
              style={{ "--from": from, "--to": to, animationDuration: `${time}s`, animationDelay: `${delay}s` } as CSSProperties}
            />
          ))}
        </div>
      </div>
      <p className="mt-4 max-w-[18rem] text-base leading-relaxed text-balance text-muted-foreground">
        {"Plants that reach full bloom (Day\u00a031) graduate here. "}
        {ready ? "Your first one is ready. Move it in from Home." : "Your first one is growing."}
      </p>
    </div>
  )
}
