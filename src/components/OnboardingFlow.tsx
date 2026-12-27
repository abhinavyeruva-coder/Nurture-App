import { Suspense, lazy, useEffect, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { ArrowLeft, Bell } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import type { BackupProps } from "@/components/BackupPanel"
import { InstallTip } from "@/components/InstallTip"
import { Glide } from "@/components/Glide"
import { GroundShadow, PlantArt, PlantDefs, PremiumPot, SEED_LANDS, SeedStage, SunBloom } from "@/components/PlantArt"
import { PlantVisual } from "@/components/PlantVisual"
import { StepDots } from "@/components/StepDots"
import { SoundButton } from "@/components/SoundButton"
import { LAST_CARD, Walkthrough } from "@/components/Walkthrough"
import { WhenPicker } from "@/components/WhenPicker"
import { PrivacySheet } from "@/components/PrivacySheet"
import { SupportScreen } from "@/components/SupportScreen"
import { EASE, stepMotion } from "@/lib/motion"
import { formatTime, reminderTimeFor } from "@/lib/reminder"
import { detectCrisis } from "@/lib/safety"
import { buzz, playSound, setWriting, silence, startMusic, stopMusic } from "@/lib/sound"
import { saveReminder } from "@/lib/saveReminder"
import { createProfile, type PlantType, type UserProfile } from "@/lib/profile"

const PeekSheet = lazy(() => import("@/components/PeekSheet"))

interface OnboardingFlowProps {
  onComplete: (profile: UserProfile) => void
  /** someone bringing back a plant they already had */
  onRestore: BackupProps["onRestore"]
  /** planting again after a harvest: skips the questions we already know the answer to */
  replant?: {
    /** "again" keeps the habit and goes straight to choosing a plant */
    kind: "new" | "again"
    profile: UserProfile
    onCancel: () => void
  }
}

// Steps 0..6 → screens 1..7. The progress dots only count screens 2–6 (steps 1–5).
// The walkthrough sits between screens 1 and 2 and has dots of its own.
const LAST_STEP = 6
const screenRoot =
  "flex min-h-app w-full flex-col px-5 pb-10 keyboard:pb-3 pt-[max(env(safe-area-inset-top),28px)]"

const PLANT_OPTIONS: { id: PlantType; name: string }[] = [
  { id: "succulent", name: "Succulent" },
  { id: "flower", name: "Flower" },
  { id: "herb", name: "Herb" },
  { id: "sapling", name: "Sapling" },
]

const inputBase =
  "w-full rounded-2xl border-none bg-card px-4 text-base shadow-raised placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

export function OnboardingFlow({ onComplete, onRestore, replant }: OnboardingFlowProps) {
  const known = replant?.kind === "again" ? replant.profile : undefined
  const firstStep = !replant ? 0 : known ? 5 : 2
  const [step, setStep] = useState(firstStep)
  // The walkthrough card to open on, or null to go straight between Welcome and Name.
  const [tour, setTour] = useState<number | null>(null)
  const [name, setName] = useState(replant?.profile.name ?? "")
  const [habit, setHabit] = useState(known?.habit ?? "")
  const [why, setWhy] = useState(known?.whyItMatters ?? "")
  const [when, setWhen] = useState(known?.when ?? "")
  const [plant, setPlant] = useState<PlantType | "">("")
  const [support, setSupport] = useState(false)

  // 1 going forward, -1 going back: which way the steps glide
  const reduce = useReducedMotion() ?? false
  const [direction, setDirection] = useState(1)
  const glide = { custom: direction, variants: stepMotion, initial: "enter", animate: "center", exit: "exit" }

  const next = () => {
    setDirection(1)
    setStep((s) => Math.min(LAST_STEP, s + 1))
  }
  const back = () => {
    if (replant && step === firstStep) {
      replant.onCancel()
      return
    }
    setDirection(-1)
    setStep((s) => Math.max(0, s - 1))
  }

  // It plays through setup and fades out over the start of Home.
  useEffect(() => () => stopMusic(5), [])
  // It steps back while they write. Moving on counts as done, since a text box
  // that's taken off the page doesn't always say it lost focus.
  useEffect(() => () => setWriting(false), [step])

  const startTour = () => {
    startMusic()
    setDirection(1)
    setTour(0)
  }
  /** Going back from the name step returns to the last card, unless they skipped. */
  const leaveTour = (skipped: boolean) => {
    setTour(skipped ? null : LAST_CARD)
    next()
  }

  // People can tell us something serious here too, so check before moving on.
  const nextAfter = (text: string) => {
    if (detectCrisis(text)) {
      silence()
      setSupport(true)
    } else next()
  }

  // Per-step validity for the Next button (steps 1–5 take input).
  const stepValid: Record<number, boolean> = {
    1: name.trim().length >= 1,
    2: habit.trim().length >= 3,
    3: why.trim().length >= 5,
    4: when !== "",
    5: plant !== "",
  }

  const finish = () => {
    if (plant === "") return
    onComplete(createProfile({ name, habit, whyItMatters: why, when, plant }))
  }

  const showHeader = step >= 1
  const showDots = step >= 1 && step <= 5 && !known

  if (support) {
    return (
      <div className={screenRoot}>
        <SupportScreen
          doneLabel="Keep setting up"
          onDone={() => {
            setSupport(false)
            next()
          }}
        />
      </div>
    )
  }

  return (
    <div className={screenRoot} onFocus={(e) => setWriting(e.target.matches("textarea, input:not([type=time])"))} onBlur={() => setWriting(false)}>
      {!replant && (
        <div className="relative z-20 h-0">
          <SoundButton className="absolute -right-2 top-0" />
        </div>
      )}
      {showHeader && (
        <div className="flex h-11 items-center gap-3">
          <button
            type="button"
            aria-label="Back"
            data-tap="back"
            onClick={back}
            className="press -ml-2 flex size-11 shrink-0 items-center justify-center rounded-full text-foreground/70 hover:bg-secondary"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          {showDots && (
            <div className="flex-1">
              <StepDots count={6 - Math.max(firstStep, 1)} current={step - Math.max(firstStep, 1)} />
            </div>
          )}
          {/* right spacer to keep dots centered */}
          {showDots && <span className="-mr-2 size-11 shrink-0" />}
        </div>
      )}

      <AnimatePresence mode="wait" custom={direction} initial={false}>
        {/* Screen 1 — Welcome */}
        {step === 0 && tour === null && (
          <motion.div
            key="welcome"
            {...glide}
            className="flex flex-1 flex-col"
          >
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <div className="relative aspect-square h-[clamp(9rem,calc(var(--app-height,100dvh)*0.3),16rem)]">
                <div className="halo breathe absolute -inset-[24%]" aria-hidden />
                <PlantVisual type="flower" growth={{ stage: "sprout", reflections: 3, dormant: false }} vivid alive reducedMotion={reduce} className="relative h-full w-full" />
              </div>
              <h1 className="heading mt-8 text-[2.25rem] leading-[1.1] text-foreground">Welcome to Nurture.</h1>
              <p className="mt-3 text-base text-muted-foreground">Let's plant your first seed.</p>
            </div>
            <InstallTip />
            <Button size="cta" data-step={0} onClick={startTour}>
              Get started
            </Button>
            <PeekLink onStart={startTour} />
            <PrivacyLink backup={{ profile: null, onRestore }}>Your data and backups</PrivacyLink>
          </motion.div>
        )}

        {/* How it works */}
        {step === 0 && tour !== null && (
          <motion.div key="tour" {...glide} className="flex flex-1 flex-col">
            <Walkthrough
              startAt={tour}
              onBack={() => {
                setDirection(-1)
                setTour(null)
              }}
              onSkip={() => leaveTour(true)}
              onDone={() => leaveTour(false)}
            />
          </motion.div>
        )}

        {/* Screen 2 — Name */}
        {step === 1 && (
          <motion.div key="name" {...glide} className="flex flex-1 flex-col">
            <div className="flex flex-1 flex-col justify-center gap-6">
              <h2 className="text-center heading text-[1.75rem] leading-tight text-foreground">What should we call you?</h2>
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value.slice(0, 40))}
                placeholder="Whatever you go by..."
                autoCapitalize="words"
                onKeyDown={(e) => {
                  if (e.key !== "Enter" || !stepValid[1]) return
                  playSound("tap", { step: 2 })
                  next()
                }}
                className={inputBase + " h-14 capitalize"}
              />
            </div>
            <Button size="cta" disabled={!stepValid[1]} data-step={2} onClick={next}>
              Next
            </Button>
          </motion.div>
        )}

        {/* Screen 3 — Habit */}
        {step === 2 && (
          <motion.div key="habit" {...glide} className="flex flex-1 flex-col">
            <div className="flex flex-1 flex-col justify-center gap-5">
              <div className="space-y-2 text-center">
                <h2 className="heading text-[1.75rem] leading-tight text-foreground">{replant ? "What do you want to grow next?" : "What's the one habit you want to grow?"}</h2>
                <p className="text-sm text-muted-foreground">One thing at a time. Make it specific.</p>
              </div>
              <Textarea
                autoFocus
                value={habit}
                onChange={(e) => setHabit(e.target.value.slice(0, 120))}
                placeholder="Be specific. One thing only."
                className={inputBase + " min-h-20 resize-none py-3"}
              />
            </div>
            <Button size="cta" disabled={!stepValid[2]} data-step={3} onClick={() => nextAfter(habit)}>
              Next
            </Button>
          </motion.div>
        )}

        {/* Screen 4 — Why it matters */}
        {step === 3 && (
          <motion.div key="why" {...glide} className="flex flex-1 flex-col">
            <div className="flex flex-1 flex-col justify-center gap-5">
              <div className="space-y-2 text-center">
                <h2 className="heading text-[1.75rem] leading-tight text-foreground">Why does this matter to you right now?</h2>
                <p className="text-sm text-muted-foreground">Be honest. It helps your AI friend know what you're growing toward.</p>
              </div>
              <Textarea
                autoFocus
                value={why}
                onChange={(e) => setWhy(e.target.value.slice(0, 240))}
                placeholder="Say it the way you'd tell a friend."
                className={inputBase + " min-h-28 resize-none py-3"}
              />
              <PrivacyLink>Who sees this?</PrivacyLink>
            </div>
            <Button size="cta" disabled={!stepValid[3]} data-step={4} onClick={() => nextAfter(why)}>
              Next
            </Button>
          </motion.div>
        )}

        {/* Screen 5 — When */}
        {step === 4 && (
          <motion.div key="when" {...glide} className="flex flex-1 flex-col">
            <div className="flex flex-1 flex-col justify-center gap-6">
              <h2 className="text-center heading text-[1.75rem] leading-tight text-foreground">When will you do it?</h2>
              <WhenPicker value={when} onChange={setWhen} />
            </div>
            <Button size="cta" disabled={!stepValid[4]} data-step={5} onClick={next}>
              Next
            </Button>
          </motion.div>
        )}

        {/* Screen 6 — Plant */}
        {step === 5 && (
          <motion.div key="plant" {...glide} className="flex flex-1 flex-col">
            <div className="flex flex-1 flex-col justify-center gap-6">
              <div className="space-y-2 text-center">
                <h2 className="heading text-[1.75rem] leading-tight text-foreground">Choose your plant.</h2>
                <p className="text-sm text-muted-foreground">It'll grow with you.</p>
              </div>
              <div className="isolate grid grid-cols-2 gap-3">
                {PLANT_OPTIONS.map((opt, i) => {
                  const selected = plant === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-tap="flick"
                      data-step={i + 1}
                      onClick={() => setPlant(opt.id)}
                      aria-pressed={selected}
                      className={
                        "press relative flex flex-col items-center gap-2 rounded-3xl bg-card p-4 shadow-raised " + (selected ? "z-10" : "")
                      }
                    >
                      {selected && <Glide id="plant-ring" className="rounded-3xl ring-2 ring-primary" />}
                      <PlantArt
                        type={opt.id}
                        className={"size-24 origin-bottom transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none " + (selected ? "scale-110" : "")}
                      />
                      <span className="text-sm font-medium text-foreground">{opt.name}</span>
                    </button>
                  )
                })}
              </div>
            </div>
            <Button size="cta" disabled={!stepValid[5]} data-step={6} onClick={next}>
              Plant my seed
            </Button>
          </motion.div>
        )}

        {/* Screen 7 — The moment */}
        {step === 6 && (
          <motion.div
            key="moment"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="flex flex-1 flex-col"
          >
            <PlantingMoment name={name.trim()} habit={habit.trim()} remindFor={replant ? undefined : when} onStart={finish} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Quiet text link that opens the Privacy & Data sheet. */
function PrivacyLink({ children, backup }: { children: string; backup?: BackupProps }) {
  return (
    <PrivacySheet backup={backup}>
      <button
        type="button"
        className="mx-auto mt-2 flex min-h-11 items-center px-4 text-sm font-medium press text-muted-foreground underline decoration-foreground/25 underline-offset-4 hover:text-foreground"
      >
        {children}
      </button>
    </PrivacySheet>
  )
}

/** For people who want to see where this goes first. */
function PeekLink({ onStart }: { onStart: () => void }) {
  const [open, setOpen] = useState(false)
  const [used, setUsed] = useState(false)
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setUsed(true)
          setOpen(true)
        }}
        className="press mx-auto mt-2 min-h-11 px-4 text-sm font-semibold text-primary"
      >
        Preview a 21-day plant
      </button>
      {used && (
        <Suspense>
          <PeekSheet
            open={open}
            onOpenChange={setOpen}
            onStart={() => {
              setOpen(false)
              onStart()
            }}
          />
        </Suspense>
      )}
    </>
  )
}

/** One optional tap at the end of onboarding. Changing it later lives in Settings. */
function ReminderLink({ when, disabled }: { when: string; disabled: boolean }) {
  const [added, setAdded] = useState(false)
  const time = reminderTimeFor(when)
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={async () => setAdded(await saveReminder(time))}
      className="press mx-auto mt-2 flex min-h-11 items-center gap-2 px-4 text-sm font-medium text-muted-foreground"
    >
      <Bell className="size-4" aria-hidden />
      <span role="status">{added ? "Open the file to add it to your calendar" : `Remind me every day at ${formatTime(time)}`}</span>
    </button>
  )
}

/**
 * Screen 7: a seed drops into the soil with a spring settle and gets buried
 * (~1.8s), then the personalized message + "Start growing" button fade in.
 */
function PlantingMoment({ name, habit, remindFor, onStart }: {
  name: string
  habit: string
  /** the time of day they picked; offers a daily reminder when set */
  remindFor?: string
  onStart: () => void
}) {
  const reduce = useReducedMotion()
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    if (reduce) {
      setRevealed(true)
      return
    }
    const t = setTimeout(() => setRevealed(true), 1800)
    return () => clearTimeout(t)
  }, [reduce])

  useEffect(() => {
    const t = setTimeout(
      () => {
        playSound("planting")
        buzz(14)
      },
      reduce ? 0 : SEED_LANDS * 1000,
    )
    return () => clearTimeout(t)
  }, [reduce])

  const appear = {
    initial: false as const,
    animate: revealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 },
    transition: { duration: 0.8, ease: EASE },
    "aria-hidden": !revealed,
  }

  return (
    <div className="flex flex-1 flex-col text-center">
      <div className="flex flex-1 flex-col items-center justify-center gap-7">
        {/* the same pot that's waiting on Home, so it feels like one plant */}
        <div className="relative aspect-square h-[clamp(10rem,calc(var(--app-height,100dvh)*0.33),19rem)]">
          <div className="halo breathe absolute -inset-[16%]" aria-hidden />
          {!reduce && <SunBloom delay={1.25} />}
          <svg viewBox="0 0 64 66" className="relative h-full w-full overflow-visible" role="img" aria-label="Planting a seed">
            <PlantDefs reflections={0} />
            <GroundShadow />
            <PremiumPot reflections={0} />
            <SeedStage animate={!reduce} drop />
          </svg>
        </div>

        {/* takes up its space from the start, so the seed doesn't jump when it appears */}
        <motion.div {...appear} className="flex flex-col items-center">
          <h1 className="heading max-w-xs text-[2rem] leading-[1.15] text-foreground">It’s planted, {name}.</h1>
          {/* the habit stands on its own, so it reads right however they worded it */}
          <p className="eyebrow mt-6">Your one habit</p>
          <p className="heading mt-1.5 max-w-xs text-xl italic text-foreground/85">{habit}</p>
        </motion.div>
      </div>
      <motion.div {...appear}>
        <Button size="cta" data-step={7} onClick={onStart} disabled={!revealed}>
          Start growing
        </Button>
        {remindFor && <ReminderLink when={remindFor} disabled={!revealed} />}
      </motion.div>
    </div>
  )
}
