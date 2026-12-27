const TONES = {
  young: ["oklch(0.74 0.14 138)", "oklch(0.6 0.135 143)"],
  deep: ["oklch(0.6 0.125 145)", "oklch(0.46 0.105 149)"],
}

/** One small leaf, base at the bottom middle. Has its own colors, so it works with no plant on screen. */
export function TinyLeaf({ size, tone = "young" }: { size: number; tone?: keyof typeof TONES }) {
  const [light, dark] = TONES[tone]
  return (
    <svg viewBox="0 0 10 14" width={(size * 10) / 14} height={size} className="block overflow-visible" aria-hidden>
      <path d="M5 14C1 11.6 .2 5 5 .3 9.8 5 9 11.6 5 14Z" fill={light} />
      <path d="M5 14C9 11.6 9.8 5 5 .3V14Z" fill={dark} />
      <path d="M5 13V4" stroke="oklch(0.9 0.08 130)" strokeWidth=".7" strokeLinecap="round" opacity=".7" />
    </svg>
  )
}
