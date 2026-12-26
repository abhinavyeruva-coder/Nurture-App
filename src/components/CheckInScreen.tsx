import { useState, type ReactNode } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { ArrowLeft, Check, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { PlantVisual } from "@/components/PlantVisual"
import { SupportScreen } from "@/components/SupportScreen"
import { detectCrisis } from "@/lib/safety"
import type { Growth } from "@/lib/growth"
import type { PlantType } from "@/lib/profile"
import { isEnough, type ReflectResult } from "@/lib/reflect"

export interface CheckInAnswers {
  didHabit: boolean
  howItWent: string
  reason: string
}

interface CheckInScreenProps {
  goalName: string
  plantType: PlantType
  /** the plant as of now; updates while this is open, once the check-in saves */
  growth: Growth
  /** fetches the AI friend's reply; resolves with fallback copy on failure */
  onReflect: (answers: CheckInAnswers) => Promise<ReflectResult>
  /** saves the check-in; called before the AI is, so nothing can lose it */
  onComplete: (answers: CheckInAnswers) => void
  /** attaches a reply the AI really wrote to the saved check-in */
  onReply: (aiResponse: string) => void
  onExit: () => void
}

// 0-2: questions · 3: waiting on the AI · 4: AI response card · 5: confirmation
// 6: support screen — replaces everything after it, so no plant copy follows
type Step = 0 | 1 | 2 | 3 | 4 | 5 | 6

const TOTAL_QUESTIONS = 3

/**
 * The "AI is thinking" animations. Weighted so the word-based ones (which use
 * the user's own reflection) carry most days; the droplet stays as a rare treat.
 */
type LoaderVariant = "absorb" | "swirl" | "water"

function pickLoader(): LoaderVariant {
  const r = Math.random()
  if (r < 0.45) return "absorb"
  if (r < 0.9) return "swirl"
  return "water"
}

/** Warm sun-glow behind the plant while it takes the words in. */
const GLOW_BG = "radial-gradient(closest-side, oklch(0.88 0.08 85 / 0.55), transparent 72%)"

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

export function CheckInScreen({ goalName, onReflect, onComplete, onReply, onExit, plantType, growth }: CheckInScreenProps) {
  // The plant before this check-in, to tell what the check-in changed.
  const [before] = useState(growth)
  const plant = <PlantVisual type={plantType} growth={before} reducedMotion className="h-full w-full" />
  const [step, setStep] = useState<Step>(0)
  const [didHabit, setDidHabit] = useState<boolean | null>(null)
  const [howItWent, setHowItWent] = useState("")
  const [reason, setReason] = useState("")
  const [reply, setReply] = useState<ReflectResult | null>(null)
  // which thinking animation plays — picked once, when loading begins
  const [loader, setLoader] = useState<LoaderVariant>("absorb")
  const reduce = useReducedMotion() ?? false

  // Branch question + confirmation copy on the first answer. Defaults to YES
  // copy while didHabit is null (step 0), but is never read there.
  const copy = didHabit === false ? NO_COPY : YES_COPY

  const wokeUp = before.dormant && !growth.dormant

  // The meatier of the two answers — this is what the thinking animations feed
  // to the plant, so the wait feels like it's about THEIR words.
  const substantial = (howItWent.trim().length >= reason.trim().length ? howItWent : reason).trim()

  const goBack = () => {
    if (step === 0) {
      onExit()
      return
    }
    setStep((s) => (s - 1) as Step)
  }

  // Matched on the device: save the check-in, send nothing, and go straight to
  // support without playing a loader over those words.
  const showSupport = () => {
    onComplete({ didHabit: didHabit ?? false, howItWent, reason })
    setStep(6)
  }

  const continueToReason = () => {
    if (detectCrisis(howItWent)) showSupport()
    else setStep(2)
  }

  const finish = () => {
    if (detectCrisis(howItWent, reason)) {
      showSupport()
      return
    }
    const answers: CheckInAnswers = { didHabit: didHabit ?? false, howItWent, reason }
    setLoader(pickLoader())
    setStep(3)
    // onReflect never rejects. It reads the profile as it was before today.
    const pending = onReflect(answers)
    onComplete(answers)
    pending.then((result) => {
      setReply(result)
      if (result.source === "ai" && !result.needsSupport) onReply(result.text)
      setStep(result.needsSupport ? 6 : 4)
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
          <Question
            key="q2"
            title={copy.q2Title}
            placeholder={copy.q2Placeholder}
            value={howItWent}
            onChange={setHowItWent}
            nextLabel="Continue"
            onNext={continueToReason}
          />
        )}

        {step === 2 && (
          <Question
            key="q3"
            title={copy.q3Title}
            placeholder={copy.q3Placeholder}
            value={reason}
            onChange={setReason}
            nextLabel="Finish check-in"
            onNext={finish}
          />
        )}

        {/* waiting on the AI — the plant takes in the user's own words */}
        {step === 3 && (
          <motion.div
            key="reflect-wait"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="flex flex-1 flex-col items-center justify-center py-10"
          >
            {reduce ? (
              <StaticThinking text={substantial} plant={plant} />
            ) : loader === "absorb" ? (
              <AbsorbLoader text={substantial} plant={plant} />
            ) : loader === "swirl" ? (
              <SwirlLoader text={substantial} plant={plant} />
            ) : (
              <WaterDropLoader />
            )}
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
              <div className="flex items-center justify-between gap-3">
                <p className="text-[0.7rem] font-medium uppercase tracking-wide text-muted-foreground">
                  From your plant's corner
                </p>
                {reply?.source === "ai" && (
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-[0.7rem] font-medium text-secondary-foreground">
                    <span aria-hidden>AI</span>
                    <span className="sr-only">Written by AI</span>
                  </span>
                )}
              </div>
              <p className="mt-3 font-heading text-lg font-medium leading-relaxed text-foreground">
                {reply?.text}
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

        {/* someone may be in crisis — no plant, no streak, just help */}
        {step === 6 && (
          <SupportScreen key="support" message={reply?.text} sentToAi={reply !== null} doneLabel="Back to Home" onDone={onExit} />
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
              <PlantVisual
                type={plantType}
                growth={growth}
                animateIn={growth.stage !== before.stage || wokeUp}
                growRoots
                reducedMotion={reduce}
                className="h-full w-full"
              />
            </div>
            <h2 className="max-w-xs font-heading text-2xl font-medium text-foreground">
              {wokeUp ? "Your plant is awake again." : copy.confirmTitle}
            </h2>
            <p className="max-w-xs text-sm text-muted-foreground">
              {wokeUp
                ? "Two days in a row did it. See you tomorrow."
                : didHabit && growth.dormant
                  ? "It's starting to stir. One more day in a row wakes it up."
                  : copy.confirmSub}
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

interface QuestionProps {
  title: string
  placeholder: string
  value: string
  onChange: (value: string) => void
  nextLabel: string
  onNext: () => void
}

/** One written question. Asks for a short sentence, and says so kindly. */
function Question({ title, placeholder, value, onChange, nextLabel, onNext }: QuestionProps) {
  const enough = isEnough(value)
  const hint = enough
    ? "That's plenty. Keep going if you want."
    : value.trim()
      ? "Just a few more words. Messy is fine."
      : "One short sentence is all it takes."

  return (
    <motion.div
      variants={variants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="flex flex-1 flex-col justify-center gap-6 py-10"
    >
      <h2 id="question-title" className="text-center font-heading text-2xl font-medium text-foreground">
        {title}
      </h2>
      <div className="space-y-3">
        <Textarea
          autoFocus
          aria-labelledby="question-title"
          aria-describedby="question-hint"
          value={value}
          onChange={(e) => onChange(e.target.value.slice(0, 160))}
          placeholder={placeholder}
          className="min-h-28 resize-none rounded-2xl border-none bg-card px-4 py-3 text-base shadow-sm ring-1 ring-foreground/[0.06] focus-visible:ring-2 focus-visible:ring-ring"
        />
        <p id="question-hint" aria-live="polite" className="text-center text-sm text-muted-foreground">
          {hint}
        </p>
      </div>
      <Button
        size="lg"
        disabled={!enough}
        onClick={onNext}
        className="h-14 w-full rounded-2xl bg-primary text-base font-medium text-primary-foreground hover:bg-primary/90"
      >
        {nextLabel}
      </Button>
    </motion.div>
  )
}

/**
 * "Absorbed" — the user's own words hover above their plant, then get drawn
 * down into the soil while the sun glow pulses: the plant drinking in what
 * they said. Loops until the reply arrives.
 */
function AbsorbLoader({ text, plant }: { text: string; plant: ReactNode }) {
  const CYCLE = 4.2
  return (
    <div
      className="relative flex h-96 w-full max-w-xs flex-col items-center justify-end"
      role="status"
      aria-label="Taking in what you wrote"
    >
      {/* warm glow behind the plant — swells as the words land in the soil */}
      <motion.div
        className="pointer-events-none absolute bottom-0 h-48 w-48 rounded-full"
        style={{ background: GLOW_BG }}
        initial={false}
        animate={{ opacity: [0.3, 0.3, 0.7, 0.3], scale: [1, 1, 1.12, 1] }}
        transition={{ duration: CYCLE, times: [0, 0.45, 0.72, 1], repeat: Infinity, ease: "easeInOut" }}
      />
      <div className="h-40 w-40">
        {plant}
      </div>
      {/* their words: appear, settle, then sink into the soil */}
      <motion.p
        className="absolute inset-x-0 top-6 mx-auto max-w-[16rem] text-center font-heading text-base italic leading-relaxed text-foreground/80"
        initial={false}
        animate={{ opacity: [0, 1, 1, 0], y: [0, 0, 0, 150], scale: [1, 1, 1, 0.82] }}
        transition={{ duration: CYCLE, times: [0, 0.14, 0.42, 0.72], repeat: Infinity, ease: "easeInOut" }}
      >
        “{text}”
      </motion.p>
    </div>
  )
}

/**
 * "Swirl" — fragments of the user's reflection drift around the plant, then
 * get pulled into the pot one by one. Loops until the reply arrives.
 */
function SwirlLoader({ text, plant }: { text: string; plant: ReactNode }) {
  const CYCLE = 4.4
  const words = text.split(/\s+/).filter(Boolean).slice(0, 10)
  // container is 288×384 px; the plant sits bottom-center, pot mouth ≈ y 335
  return (
    <div className="relative h-96 w-72" role="status" aria-label="Taking in what you wrote">
      <motion.div
        className="pointer-events-none absolute bottom-0 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full"
        style={{ background: GLOW_BG }}
        initial={false}
        animate={{ opacity: [0.3, 0.55, 0.3] }}
        transition={{ duration: CYCLE / 2, repeat: Infinity, ease: "easeInOut" }}
      />
      <div className="absolute bottom-0 left-1/2 h-40 w-40 -translate-x-1/2">
        {plant}
      </div>
      {words.map((w, i) => {
        // scatter via the golden angle — organic spread, not a grid
        const angle = i * 2.399963
        const rx = 78 + (i % 3) * 22
        const ry = 92 + ((i * 5) % 4) * 14
        const x = Math.cos(angle) * rx // px offset from container center
        const y = Math.sin(angle) * ry * 0.55 - 10
        // word floats at (center + x, 150 + y); gets pulled to the pot mouth
        const dx = -x
        const dy = 185 - y
        return (
          <motion.span
            key={i}
            className="absolute left-1/2 top-[150px] whitespace-nowrap text-sm font-medium text-foreground/70"
            style={{ marginLeft: x, marginTop: y, translate: "-50% -50%" }}
            initial={false}
            animate={{
              x: [0, 0, 6, dx],
              y: [0, 0, -6, dy],
              opacity: [0, 0.85, 0.85, 0],
              scale: [0.9, 1, 1, 0.5],
            }}
            transition={{
              duration: CYCLE,
              times: [0, 0.12, 0.45, 0.78],
              repeat: Infinity,
              ease: "easeInOut",
              delay: i * 0.16,
            }}
          >
            {w}
          </motion.span>
        )
      })}
    </div>
  )
}

/**
 * Reduced-motion fallback for every variant: the user's words softly displayed
 * above their plant with a gentle static glow. No motion at all.
 */
function StaticThinking({ text, plant }: { text: string; plant: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-8" role="status" aria-label="Taking in what you wrote">
      <p className="max-w-[16rem] text-center font-heading text-base italic leading-relaxed text-foreground/80">
        “{text}”
      </p>
      <div className="relative">
        <div className="pointer-events-none absolute -inset-6 rounded-full" style={{ background: GLOW_BG, opacity: 0.45 }} />
        <div className="relative h-36 w-36">
          {plant}
        </div>
      </div>
    </div>
  )
}

/**
 * "Water" — the original calm loop, kept as a rare treat: a droplet forms,
 * falls onto the soil, and a soft ripple spreads. Droplet uses the app's
 * sprout green — same visual language as the Reflections stat.
 */
function WaterDropLoader() {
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
    </svg>
  )
}
