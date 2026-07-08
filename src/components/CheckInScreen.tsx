import { useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { ArrowLeft, Check, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { GrowthVisual, type GrowthStage } from "@/components/GrowthVisual"

export interface CheckInAnswers {
  didHabit: boolean
  howItWent: string
  reason: string
  /** the AI friend's reply — attached once the reflection call resolves */
  aiResponse?: string
}

interface CheckInScreenProps {
  goalName: string
  /** plant's current stage — shown on a "No" reflection (no growth) */
  currentStage: GrowthStage
  /** plant's stage after one more day — shown on a "Yes" check-in */
  grownStage: GrowthStage
  /** fetches the AI friend's reply; resolves with fallback copy on failure */
  onReflect: (answers: CheckInAnswers) => Promise<string>
  onComplete: (answers: CheckInAnswers) => void
  onExit: () => void
}

// 0-2: questions · 3: waiting on the AI · 4: AI response card · 5: confirmation
type Step = 0 | 1 | 2 | 3 | 4 | 5

const TOTAL_QUESTIONS = 3

/** Loading captions — the app's voice, not "loading..." */
const WAIT_CAPTIONS = [
  "reading between the lines...",
  "thinking about your day...",
  "sitting with that for a sec...",
  "taking it in...",
  "letting that land...",
  "here with you...",
]

/** Keep the droplet on screen long enough to read as a moment, not a flash. */
const MIN_WAIT_MS = 1800

const variants = {
  enter: { opacity: 0, x: 24 },
  center: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -24 },
}

interface BranchCopy {
  q2Title: string
  q2Placeholder: string
  q3Title: string
  q3Placeholder: string
  confirmTitle: string
  confirmSub: string
}

const YES_COPY: BranchCopy = {
  q2Title: "Nice. How did it feel?",
  q2Placeholder: "Be real — even a small win counts...",
  q3Title: "What helped you show up today?",
  q3Placeholder: "Even something small. Mood? Time of day? A song?",
  confirmTitle: "Your plant has been watered.",
  confirmSub: "See you tomorrow.",
}

const NO_COPY: BranchCopy = {
  q2Title: "What got in the way?",
  q2Placeholder: "No judgment here. Just be honest...",
  q3Title: "What would make tomorrow different?",
  q3Placeholder: "One small thing. Doesn't have to be big...",
  confirmTitle: "Honesty is its own kind of growth.",
  confirmSub: "Try again tomorrow.",
}

export function CheckInScreen({ goalName, currentStage, grownStage, onReflect, onComplete, onExit }: CheckInScreenProps) {
  const [step, setStep] = useState<Step>(0)
  const [didHabit, setDidHabit] = useState<boolean | null>(null)
  const [howItWent, setHowItWent] = useState("")
  const [reason, setReason] = useState("")
  const [aiText, setAiText] = useState("")
  // one caption per check-in, chosen once
  const [caption] = useState(() => WAIT_CAPTIONS[Math.floor(Math.random() * WAIT_CAPTIONS.length)])
  const reduce = useReducedMotion() ?? false

  // Branch question + confirmation copy on the first answer. Defaults to YES
  // copy while didHabit is null (step 0), but is never read there.
  const copy = didHabit === false ? NO_COPY : YES_COPY

  const goBack = () => {
    if (step === 0) {
      onExit()
      return
    }
    setStep((s) => (s - 1) as Step)
  }

  const finish = () => {
    const answers: CheckInAnswers = { didHabit: didHabit ?? false, howItWent, reason }
    setStep(3)
    // Fetch the reply (never rejects — falls back to warm copy) while the
    // droplet plays; hold the loader a beat so it never flashes.
    const dwell = new Promise((r) => setTimeout(r, reduce ? 600 : MIN_WAIT_MS))
    Promise.all([onReflect(answers), dwell]).then(([text]) => {
      const withAi: CheckInAnswers = { ...answers, aiResponse: text }
      setAiText(text)
      // Persist as soon as the reply exists — the check-in survives even if
      // the user never taps Continue.
      onComplete(withAi)
      setStep(4)
    })
  }

  return (
    <div className="flex min-h-screen w-full flex-col px-5 pb-10 pt-[max(env(safe-area-inset-top),28px)]">
      {step < 3 && (
        <>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Back"
              onClick={goBack}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-secondary"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="flex flex-1 gap-1.5">
              {Array.from({ length: TOTAL_QUESTIONS }).map((_, i) => (
                <div
                  key={i}
                  className={
                    "h-1.5 flex-1 rounded-full transition-colors " +
                    (i <= step ? "bg-primary" : "bg-muted")
                  }
                />
              ))}
            </div>
            <span className="shrink-0 text-xs font-medium text-muted-foreground">
              {step + 1}/{TOTAL_QUESTIONS}
            </span>
          </div>
          <p className="mt-5 text-center text-sm font-medium tracking-wide text-muted-foreground">
            {goalName}
          </p>
        </>
      )}

      <AnimatePresence mode="wait">
        {step === 0 && (
          <motion.div
            key="q1"
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="flex flex-1 flex-col items-center justify-center gap-10 py-10"
          >
            <h2 className="max-w-xs text-center font-heading text-2xl font-medium text-foreground">
              Did you do your habit today?
            </h2>
            <div className="flex w-full max-w-xs gap-4">
              <button
                type="button"
                onClick={() => {
                  setDidHabit(true)
                  setStep(1)
                }}
                className="flex flex-1 flex-col items-center gap-2 rounded-2xl bg-primary px-4 py-7 text-primary-foreground transition-transform active:scale-[0.97]"
              >
                <Check className="h-6 w-6" />
                <span className="text-sm font-medium">Yes</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDidHabit(false)
                  setStep(1)
                }}
                className="flex flex-1 flex-col items-center gap-2 rounded-2xl bg-secondary px-4 py-7 text-secondary-foreground transition-transform active:scale-[0.97]"
              >
                <X className="h-6 w-6" />
                <span className="text-sm font-medium">No</span>
              </button>
            </div>
          </motion.div>
        )}

        {step === 1 && (
          <motion.div
            key="q2"
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="flex flex-1 flex-col justify-center gap-6 py-10"
          >
            <h2 className="text-center font-heading text-2xl font-medium text-foreground">
              {copy.q2Title}
            </h2>
            <Textarea
              autoFocus
              value={howItWent}
              onChange={(e) => setHowItWent(e.target.value.slice(0, 160))}
              placeholder={copy.q2Placeholder}
              className="min-h-28 resize-none rounded-2xl border-none bg-card px-4 py-3 text-base shadow-sm ring-1 ring-foreground/[0.06] focus-visible:ring-2 focus-visible:ring-ring"
            />
            <Button
              size="lg"
              disabled={howItWent.trim().length === 0}
              onClick={() => setStep(2)}
              className="h-14 w-full rounded-2xl bg-primary text-base font-medium text-primary-foreground hover:bg-primary/90"
            >
              Continue
            </Button>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div
            key="q3"
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="flex flex-1 flex-col justify-center gap-6 py-10"
          >
            <h2 className="text-center font-heading text-2xl font-medium text-foreground">
              {copy.q3Title}
            </h2>
            <Textarea
              autoFocus
              value={reason}
              onChange={(e) => setReason(e.target.value.slice(0, 160))}
              placeholder={copy.q3Placeholder}
              className="min-h-28 resize-none rounded-2xl border-none bg-card px-4 py-3 text-base shadow-sm ring-1 ring-foreground/[0.06] focus-visible:ring-2 focus-visible:ring-ring"
            />
            <Button
              size="lg"
              disabled={reason.trim().length === 0}
              onClick={finish}
              className="h-14 w-full rounded-2xl bg-primary text-base font-medium text-primary-foreground hover:bg-primary/90"
            >
              Finish check-in
            </Button>
          </motion.div>
        )}

        {/* waiting on the AI — water droplet + caption */}
        {step === 3 && (
          <motion.div
            key="reflect-wait"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="flex flex-1 flex-col items-center justify-center gap-8 py-10"
          >
            <WaterDropLoader reduce={reduce} />
            <p className="text-sm text-muted-foreground">{caption}</p>
          </motion.div>
        )}

        {/* the AI friend's reply — slides up like a moment being handed over */}
        {step === 4 && (
          <motion.div
            key="reflect-card"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="flex flex-1 flex-col justify-end pb-6"
          >
            <motion.div
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 96 }}
              animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
              transition={
                reduce
                  ? { duration: 0.4 }
                  : { type: "spring", stiffness: 80, damping: 14 }
              }
              className="rounded-3xl bg-card px-6 pb-6 pt-7 shadow-sm ring-1 ring-foreground/[0.06]"
            >
              <p className="text-[0.7rem] font-medium uppercase tracking-wide text-muted-foreground/80">
                From your plant's corner
              </p>
              <p className="mt-3 font-heading text-lg font-medium leading-relaxed text-foreground">
                {aiText}
              </p>
              <Button
                size="lg"
                onClick={() => setStep(5)}
                className="mt-7 h-14 w-full rounded-2xl bg-primary text-base font-medium text-primary-foreground hover:bg-primary/90"
              >
                Continue
              </Button>
            </motion.div>
          </motion.div>
        )}

        {step === 5 && (
          <motion.div
            key="confirmation"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="flex flex-1 flex-col items-center justify-center gap-6 py-10 text-center"
          >
            <div className="h-44 w-44">
              <GrowthVisual
                stage={didHabit ? grownStage : currentStage}
                animateRoots={!didHabit}
                className="h-full w-full"
              />
            </div>
            <h2 className="max-w-xs font-heading text-2xl font-medium text-foreground">
              {copy.confirmTitle}
            </h2>
            <p className="max-w-xs text-sm text-muted-foreground">
              {copy.confirmSub}
            </p>
            <Button
              size="lg"
              onClick={onExit}
              className="mt-2 h-14 w-full max-w-xs rounded-2xl bg-primary text-base font-medium text-primary-foreground hover:bg-primary/90"
            >
              Back to Home
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/**
 * A calm loop: a droplet forms, falls onto the soil, and a soft ripple spreads.
 * Static droplet when `reduce` (prefers-reduced-motion) is on. Droplet uses the
 * app's sprout green — same visual language as the Reflections stat.
 */
function WaterDropLoader({ reduce }: { reduce: boolean }) {
  const CYCLE = 2.4

  return (
    <svg viewBox="0 0 96 96" className="h-32 w-32" role="img" aria-label="Watering your plant">
      <defs>
        <linearGradient id="wd-drop" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="oklch(0.78 0.1 150)" />
          <stop offset="100%" stopColor="oklch(0.6 0.12 155)" />
        </linearGradient>
        <radialGradient id="wd-soil" cx="50%" cy="35%" r="65%">
          <stop offset="0%" stopColor="oklch(0.4 0.05 58)" />
          <stop offset="100%" stopColor="oklch(0.3 0.04 52)" />
        </radialGradient>
      </defs>

      {/* soil bed */}
      <ellipse cx="48" cy="74" rx="26" ry="7" fill="url(#wd-soil)" />

      {reduce ? (
        // static: droplet resting above the soil
        <path
          d="M48 42 C43.5 48.5 41.8 52.5 41.8 56 A6.2 6.2 0 0 0 54.2 56 C54.2 52.5 52.5 48.5 48 42 Z"
          fill="url(#wd-drop)"
        />
      ) : (
        <>
          {/* droplet: forms up top, falls to the soil, fades on impact */}
          <motion.path
            d="M48 14 C43.5 20.5 41.8 24.5 41.8 28 A6.2 6.2 0 0 0 54.2 28 C54.2 24.5 52.5 20.5 48 14 Z"
            fill="url(#wd-drop)"
            style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
            initial={false}
            animate={{
              scale: [0, 1, 1, 1, 0.6],
              y: [0, 0, 0, 44, 46],
              opacity: [0, 1, 1, 1, 0],
            }}
            transition={{
              duration: CYCLE,
              times: [0, 0.18, 0.3, 0.55, 0.62],
              ease: ["easeOut", "linear", "linear", "easeIn", "easeOut"],
              repeat: Infinity,
            }}
          />
          {/* ripple on the soil where the drop lands */}
          <motion.ellipse
            cx="48"
            cy="72"
            rx="10"
            ry="2.6"
            fill="none"
            stroke="oklch(0.68 0.1 152)"
            strokeWidth="1.4"
            style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
            initial={false}
            animate={{ scale: [0.3, 0.3, 1.7], opacity: [0, 0.55, 0] }}
            transition={{
              duration: CYCLE,
              times: [0, 0.55, 0.95],
              ease: "easeOut",
              repeat: Infinity,
            }}
          />
        </>
      )}
    </svg>
  )
}
