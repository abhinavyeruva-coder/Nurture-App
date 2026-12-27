import { useEffect, type PointerEvent, type ReactNode } from "react"
import { motion, useMotionTemplate, useReducedMotion, useSpring, useTransform } from "motion/react"

/** Degrees it leans at the very edge. */
const LEAN = 13

/**
 * A card that leans toward your finger, with light sliding across it and its
 * shadow falling the other way. It swings in once when `ready`.
 */
export function TiltCard({ ready, className, children }: { ready: boolean; className: string; children: ReactNode }) {
  const reduce = useReducedMotion() ?? false
  const x = useSpring(0, { stiffness: 150, damping: 17 })
  const y = useSpring(0, { stiffness: 150, damping: 17 })
  const transform = useMotionTemplate`perspective(900px) rotateX(${x}deg) rotateY(${y}deg)`
  const shadow = useTransform([x, y], ([a, b]: number[]) => `translate(${b * -0.9}px, ${10 + a * 0.9}px) scale(0.94)`)
  const sheen = useTransform(y, (b) => `translateX(${b * 5}%) rotate(18deg)`)
  const sheenOpacity = useTransform([x, y], ([a, b]: number[]) => Math.min((Math.abs(a) + Math.abs(b)) / LEAN, 1))

  useEffect(() => {
    if (!ready || reduce) return
    y.jump(-24)
    x.jump(7)
    y.set(0)
    x.set(0)
  }, [ready, reduce, x, y])

  const lean = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce) return
    const box = e.currentTarget.getBoundingClientRect()
    y.set(((e.clientX - box.left) / box.width - 0.5) * 2 * LEAN)
    x.set(((e.clientY - box.top) / box.height - 0.5) * -2 * LEAN)
  }
  const rest = () => {
    x.set(0)
    y.set(0)
  }

  return (
    <div className={"relative " + className} onPointerDown={lean} onPointerMove={lean} onPointerUp={(e) => e.pointerType !== "mouse" && rest()} onPointerLeave={rest} onPointerCancel={rest}>
      <motion.div className="absolute inset-0 rounded-3xl bg-[oklch(0.4_0.06_70/0.22)] blur-xl" style={{ transform: shadow }} aria-hidden />
      <motion.div className="relative h-full w-full overflow-hidden rounded-3xl bg-background shadow-raised" style={{ transform }}>
        {children}
        <motion.div
          className="pointer-events-none absolute -inset-1/2 bg-[linear-gradient(90deg,transparent_38%,oklch(1_0_0/0.42)_50%,transparent_62%)]"
          style={{ transform: sheen, opacity: sheenOpacity }}
          aria-hidden
        />
      </motion.div>
    </div>
  )
}
