import { motion } from "motion/react"
import { EASE } from "@/lib/motion"

interface FocusWordsProps {
  text: string
  reduce: boolean
  /** seconds before the first word */
  delay?: number
  /** holds the words back (but keeps their space) until it's true */
  play?: boolean
}

/** Words coming into focus one after another, like someone thinking as they write. */
export function FocusWords({ text, reduce, delay = 0.4, play = true }: FocusWordsProps) {
  const words = text.trim().split(/\s+/)
  // Longer replies come in faster, so none takes more than about two seconds.
  const stagger = Math.min(0.05, 1.5 / words.length)
  const hidden = reduce ? { opacity: 0 } : { opacity: 0, filter: "blur(4px)", transform: "translateY(6px)" }
  const shown = reduce ? { opacity: 1 } : { opacity: 1, filter: "blur(0px)", transform: "translateY(0px)" }

  return words.map((word, i) => (
    <span key={i}>
      <motion.span
        className="inline-block"
        initial={hidden}
        animate={play ? shown : hidden}
        transition={{ duration: reduce ? 0.4 : 0.75, delay: reduce ? 0 : delay + i * stagger, ease: EASE }}
      >
        {word}
      </motion.span>{" "}
    </span>
  ))
}
