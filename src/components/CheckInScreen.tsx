import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { ArrowLeft, Check, Share, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { ReflectionRitual } from "@/components/ReflectionRitual"
import { ShareButton } from "@/components/ShareButton"
import { SupportScreen } from "@/components/SupportScreen"
import { detectCrisis } from "@/lib/safety"
import type { Growth } from "@/lib/growth"
import { stepMotion } from "@/lib/motion"
import type { PlantType } from "@/lib/profile"
import { isEnough, type ReflectResult } from "@/lib/reflect"
import { silence } from "@/lib/sound"
import { DAY_ARRIVAL, STAGE_ARRIVAL, milestoneReached } from "@/lib/stages"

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

// 0-2: questions · 3: waiting on the AI · 4: reading the reply · 5: confirmation
// 6: support screen — replaces everything after it, so no plant copy follows
type Step = 0 | 1 | 2 | 3 | 4 | 5 | 6

const TOTAL_QUESTIONS = 3

/** Long enough for the leaves to finish one spiral, however fast the reply is. */
const MIN_ABSORB_MS = 1400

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
  const [step, setStep] = useState<Step>(0)
  const [didHabit, setDidHabit] = useState<boolean | null>(null)
  const [howItWent, setHowItWent] = useState("")
  const [reason, setReason] = useState("")
  const [reply, setReply] = useState<ReflectResult | null>(null)
  // 1 going forward, -1 going back: which way the questions glide
  const [direction, setDirection] = useState(1)
  const revealTimer = useRef<number | undefined>(undefined)
  useEffect(() => () => clearTimeout(revealTimer.current), [])

  // Branch question + confirmation copy on the first answer. Defaults to YES
  // copy while didHabit is null (step 0), but is never read there.
  const copy = didHabit === false ? NO_COPY : YES_COPY

  const wokeUp = before.dormant && !growth.dormant
  const newStage = growth.stage !== before.stage
  const milestone = milestoneReached(before, growth)
  const title = wokeUp
    ? "Your plant is awake again."
    : newStage
      ? STAGE_ARRIVAL[growth.stage]
      : milestone === "days"
        ? DAY_ARRIVAL[growth.growthDays]
        : copy.confirmTitle

  const goBack = () => {
    if (step === 0) {
      onExit()
      return
    }
    setDirection(-1)
    setStep((s) => (s - 1) as Step)
  }

  // Matched on the device: save the check-in, send nothing, and go straight to
  // support without playing a loader over those words.
  const showSupport = () => {
    silence()
    onComplete({ didHabit: didHabit ?? false, howItWent, reason })
    setStep(6)
  }

  const answerHabit = (yes: boolean) => {
    setDidHabit(yes)
    setDirection(1)
    setStep(1)
  }

  const continueToReason = () => {
    setDirection(1)
    if (detectCrisis(howItWent)) showSupport()
    else setStep(2)
  }

  const finish = () => {
    if (detectCrisis(howItWent, reason)) {
      showSupport()
      return
    }
    const answers: CheckInAnswers = { didHabit: didHabit ?? false, howItWent, reason }
    const shownAt = performance.now()
    setStep(3)
    // onReflect never rejects. It reads the profile as it was before today.
    const pending = onReflect(answers)
    onComplete(answers)
    pending.then((result) => {
      setReply(result)
      if (result.source === "ai" && !result.needsSupport) onReply(result.text)
      // Support never waits for an animation.
      if (result.needsSupport) {
        silence()
        setStep(6)
      } else revealTimer.current = window.setTimeout(() => setStep(4), Math.max(0, MIN_ABSORB_MS - (performance.now() - shownAt)))
    })
  }

  return (
    <div className="flex min-h-app w-full flex-col px-5 pb-10 keyboard:pb-3 pt-[max(env(safe-area-inset-top),28px)]">
      {step < 3 && (
        <>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Back"
              data-tap="back"
              onClick={goBack}
              className="press -ml-2 flex size-11 shrink-0 items-center justify-center rounded-full text-foreground/70 hover:bg-secondary"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="flex flex-1 gap-1.5">
              {Array.from({ length: TOTAL_QUESTIONS }).map((_, i) => (
                <div key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-primary/12">
                  <div
                    className={
                      "h-full origin-left rounded-full bg-primary transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none " +
                      (i <= step ? "scale-x-100" : "scale-x-0")
                    }
                  />
                </div>
              ))}
            </div>
            <span className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
              {step + 1}/{TOTAL_QUESTIONS}
            </span>
          </div>
          <p className="eyebrow mt-5 truncate text-center keyboard:hidden">
            {goalName}
          </p>
        </>
      )}

      <AnimatePresence mode="wait" custom={direction} initial={false}>
        {step === 0 && (
          <motion.div
            key="q1"
            custom={direction}
            variants={stepMotion}
            initial="enter"
            animate="center"
            exit="exit"
            className="flex flex-1 flex-col"
          >
            <div className="flex flex-1 items-center justify-center">
              <h2 className="heading max-w-xs text-center text-[2.125rem] leading-[1.15] text-foreground">
                Did you do your habit today?
              </h2>
            </div>
            {/* each answer steps up a chord: C, E, G. A No starts on the same note as a Yes */}
            <div className="flex w-full gap-3" data-step={2}>
              <button
                type="button"
                onClick={() => answerHabit(true)}
                className="press flex flex-1 flex-col items-center gap-2.5 rounded-3xl bg-primary px-4 py-8 text-primary-foreground shadow-lift"
              >
                <Check className="h-6 w-6" />
                <span className="text-base font-medium">Yes</span>
              </button>
              <button
                type="button"
                onClick={() => answerHabit(false)}
                className="press flex flex-1 flex-col items-center gap-2.5 rounded-3xl bg-card px-4 py-8 text-foreground shadow-raised"
              >
                <X className="h-6 w-6" />
                <span className="text-base font-medium">No</span>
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
            climb={4}
            onNext={continueToReason}
            direction={direction}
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
            climb={5}
            onNext={finish}
            direction={direction}
          />
        )}

        {/* someone may be in crisis — no plant, no streak, just help */}
        {step === 6 && (
          <SupportScreen key="support" message={reply?.text} sentToAi={reply !== null} doneLabel="Back to Home" onDone={onExit} />
        )}

        {/* waiting, reading the reply and the confirmation are one continuous scene */}
        {(step === 3 || step === 4 || step === 5) && (
          <ReflectionRitual
            key="ritual"
            phase={step === 3 ? "absorb" : step === 4 ? "reply" : "done"}
            plantType={plantType}
            didHabit={didHabit ?? false}
            before={before}
            growth={growth}
            wokeUp={wokeUp}
            reply={reply}
            title={title}
            subtitle={
              wokeUp
                ? "Two days in a row did it. See you tomorrow."
                : didHabit && growth.dormant
                  ? "It's starting to stir. One more day in a row wakes it up."
                  : copy.confirmSub
            }
            extra={
              milestone && (
                <ShareButton
                  plantType={plantType}
                  growth={growth}
                  habit={goalName}
                  milestone={milestone}
                  className="press mt-3 flex h-12 items-center gap-2.5 rounded-full bg-card px-6 text-[0.9375rem] font-semibold text-primary shadow-raised"
                >
                  <Share className="size-4" aria-hidden />
                  Share this milestone
                </ShareButton>
              )
            }
            onContinue={() => setStep(5)}
            onExit={onExit}
          />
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
  /** how high its button sounds, see `data-step` in taps.ts */
  climb: number
  onNext: () => void
  direction: number
}

/** One written question. Asks for a short sentence, and says so kindly. */
function Question({ title, placeholder, value, onChange, nextLabel, climb, onNext, direction }: QuestionProps) {
  const enough = isEnough(value)
  const hint = enough
    ? "That's plenty. Keep going if you want."
    : value.trim()
      ? "Just a few more words. Messy is fine."
      : "One short sentence is all it takes."

  return (
    <motion.div
      custom={direction}
      variants={stepMotion}
      initial="enter"
      animate="center"
      exit="exit"
      className="flex flex-1 flex-col"
    >
      <div className="flex flex-1 flex-col justify-center gap-6 py-6 keyboard:gap-3 keyboard:py-3">
        <h2 id="question-title" className="heading text-center text-[1.75rem] leading-tight text-foreground">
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
            className="min-h-32 resize-none rounded-2xl border-none bg-card px-5 py-4 text-base leading-relaxed shadow-raised focus-visible:ring-2 focus-visible:ring-ring"
          />
          <p id="question-hint" aria-live="polite" className="text-center text-sm text-muted-foreground">
            {hint}
          </p>
        </div>
      </div>
      <Button size="cta" disabled={!enough} data-step={climb} onClick={onNext}>
        {nextLabel}
      </Button>
    </motion.div>
  )
}
