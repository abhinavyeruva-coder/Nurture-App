import { useEffect, useRef } from "react"
import { motion, useReducedMotion } from "motion/react"
import { MessageCircle, Phone } from "lucide-react"
import { Button } from "@/components/ui/button"

interface SupportScreenProps {
  /** the AI's own words, when it was the AI that noticed; omitted for on-device matches */
  message?: string
  /** whether what they wrote already went to the AI */
  sentToAi?: boolean
  doneLabel: string
  onDone: () => void
}

/**
 * Shown instead of the usual flow when someone may be in crisis. Works offline
 * and deliberately has no plant, streak, or celebration anywhere on it.
 */
export function SupportScreen({ message, sentToAi = false, doneLabel, onDone }: SupportScreenProps) {
  const reduce = useReducedMotion() ?? false
  const heading = useRef<HTMLHeadingElement>(null)

  // Move screen readers here; the button they just pressed no longer exists.
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [])

  return (
    <motion.div
      initial={{ opacity: 0, y: reduce ? 0 : 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="flex flex-1 flex-col"
    >
      <div className="flex flex-1 flex-col justify-center gap-4 py-8">
        <h2
          ref={heading}
          tabIndex={-1}
          className="font-heading text-3xl font-medium leading-tight text-foreground outline-none"
        >
          You don't have to carry this alone.
        </h2>
        <p className="text-base leading-relaxed text-foreground/85">
          {message ||
            "Thank you for putting that into words. What you're feeling matters, and you deserve to talk to a real person about it. You don't need to have it figured out first."}
        </p>
        {/* the AI's message already suggests telling someone */}
        {!message && (
          <p className="text-base leading-relaxed text-foreground/85">
            Is there someone you trust who you could tell today?
          </p>
        )}
        <p className="text-sm leading-relaxed text-muted-foreground">
          Nurture can't alert anyone for you.
          {!sentToAi && " What you wrote stayed on this device. It wasn't sent to the AI."}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <Button asChild size="lg" className="h-14 w-full rounded-2xl text-base font-medium">
          <a href="tel:988">
            <Phone className="size-5" aria-hidden />
            Call 988
          </a>
        </Button>
        <Button asChild size="lg" variant="secondary" className="h-14 w-full rounded-2xl text-base font-medium">
          <a href="sms:988">
            <MessageCircle className="size-5" aria-hidden />
            Text 988
          </a>
        </Button>
        <p className="text-center text-sm leading-relaxed text-muted-foreground">
          988 Suicide & Crisis Lifeline. Free, 24/7, in the US.
          <br />
          In immediate danger? Call 911 or your local emergency number.
        </p>
        <a
          href="https://findahelpline.com"
          target="_blank"
          rel="noreferrer"
          className="flex min-h-11 items-center justify-center text-sm font-medium text-primary underline decoration-primary/40 underline-offset-4"
        >
          Outside the US? Find a helpline
        </a>
        <Button size="lg" variant="ghost" onClick={onDone} className="h-12 w-full rounded-2xl text-base font-medium">
          {doneLabel}
        </Button>
      </div>
    </motion.div>
  )
}
