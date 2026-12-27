import { motion, useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"

/**
 * The highlight behind whichever choice is picked. Render it inside the picked
 * one only: it glides there from the last, because they share an `id`.
 *
 * So it passes over the other choices but under their words, the group needs
 * `isolate`, the picked one `z-10`, and every label `relative z-20`.
 */
export function Glide({ id, className }: { id: string; className: string }) {
  const reduce = useReducedMotion() ?? false
  return (
    <motion.span
      layoutId={id}
      initial={false}
      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
      className={cn("pointer-events-none absolute inset-0", className)}
      aria-hidden
    />
  )
}
