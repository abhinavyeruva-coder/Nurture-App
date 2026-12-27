import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { AppFrame } from "@/components/AppFrame"
import { HomeScreen } from "@/components/HomeScreen"
import { CheckInScreen, type CheckInAnswers } from "@/components/CheckInScreen"
import { GrowthLogScreen } from "@/components/GrowthLogScreen"
import { OnboardingFlow } from "@/components/OnboardingFlow"
import { SupportScreen } from "@/components/SupportScreen"
import type { CheckInRecord } from "@/lib/checkins"
import { canHarvest, harvestAndReplant } from "@/lib/greenhouse"
import { growthOn } from "@/lib/growth"
import { screenMotion } from "@/lib/motion"
import { loadProfile, saveProfile, type HarvestedPlant, type ProfileDetails, type UserProfile } from "@/lib/profile"
import { buildReflectRequest, fetchReflection, journeyDayOn, pickFallback, type ReflectResult } from "@/lib/reflect"
import { detectCrisis } from "@/lib/safety"
import { useKeyboard } from "@/lib/useKeyboard"
import { useToday } from "@/lib/useToday"

const GreenhouseScreen = lazy(() => import("@/components/GreenhouseScreen"))
const HarvestScreen = lazy(() => import("@/components/HarvestScreen"))

type Screen = "home" | "checkin" | "log" | "greenhouse" | "archive" | "harvest" | "replant" | "support"

function App() {
  // Single source of truth — loaded from localStorage on first render.
  const [profile, setProfile] = useState<UserProfile | null>(() => loadProfile())
  const [screen, setScreen] = useState<Screen>("home")
  // One-time onboarding → home reveal (plant grows, UI staggers in).
  const [intro, setIntro] = useState(false)
  const [replantKind, setReplantKind] = useState<"new" | "again">("new")
  // The greenhouse plant whose log is open.
  const [archived, setArchived] = useState<HarvestedPlant | null>(null)

  useKeyboard()
  const today = useToday()
  // The day being checked in for. Set when the check-in opens, so one that
  // runs past midnight still counts for the day it was about.
  const checkInDay = useRef(today)

  // The AI reply lands seconds after the check-in is saved, so changes are
  // applied to the latest profile rather than the one from an older render.
  const latest = useRef(profile)
  const updateProfile = (next: UserProfile) => {
    latest.current = next
    saveProfile(next)
    setProfile(next)
  }

  // Check-ins only exist in this browser, so ask it not to clear them when it
  // needs space. It may say no; there's nothing to do about that here.
  const hasProfile = profile !== null
  useEffect(() => {
    if (hasProfile) navigator.storage?.persist?.().catch(() => {})
  }, [hasProfile])

  // The first plant, or the next one after a harvest.
  const plantSeed = (p: UserProfile) => {
    updateProfile(profile ? harvestAndReplant(profile, p, today) : p)
    setIntro(true)
    setScreen("home")
  }

  // A backup replaces everything on this device; the sheet asks first.
  const restore = (p: UserProfile) => {
    updateProfile(p)
    setIntro(false)
    setScreen("home")
  }

  // New words around the same plant. People can tell us something serious here
  // too, but only words they just wrote should open support.
  const saveDetails = (details: ProfileDetails) => {
    if (!latest.current) return
    const { habit, whyItMatters } = latest.current
    updateProfile({ ...latest.current, ...details })
    const fresh = [details.habit !== habit && details.habit, details.whyItMatters !== whyItMatters && details.whyItMatters]
    if (detectCrisis(...fresh.filter((t) => t !== false))) setScreen("support")
  }

  // Ask the AI friend for a reply to today's reflection. Never rejects —
  // fetchReflection falls back to warm generic copy.
  const handleReflect = (answers: CheckInAnswers): Promise<ReflectResult> => {
    if (!profile) return Promise.resolve(pickFallback())
    return fetchReflection(buildReflectRequest(profile, answers, checkInDay.current))
  }

  const handleCompleteCheckIn = (answers: CheckInAnswers) => {
    if (!profile) return
    const record: CheckInRecord = { date: checkInDay.current, ...answers, hour: new Date().getHours() }
    updateProfile({
      ...profile,
      // one record per day — replace today's if it already exists
      checkIns: [...profile.checkIns.filter((c) => c.date !== record.date), record],
    })
  }

  // The check-in is already saved by now; this only adds the reply to it.
  const handleReply = (aiResponse: string) => {
    if (!latest.current) return
    updateProfile({
      ...latest.current,
      checkIns: latest.current.checkIns.map((c) => (c.date === checkInDay.current ? { ...c, aiResponse } : c)),
    })
  }

  const checkedInToday = profile ? profile.checkIns.some((c) => c.date === today) : false
  const growth = useMemo(() => growthOn(profile?.checkIns ?? [], today), [profile, today])

  return (
    <AppFrame>
      <AnimatePresence mode="wait">
        {!profile && (
          <motion.div key="onboarding" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <OnboardingFlow onComplete={plantSeed} onRestore={restore} />
          </motion.div>
        )}

        {profile && screen === "home" && (
          <motion.div key="home" {...screenMotion}>
            <HomeScreen
              userName={profile.name}
              goalName={profile.habit}
              plantType={profile.plant}
              growth={growth}
              journeyDay={journeyDayOn(profile, today)}
              checkedInToday={checkedInToday}
              onCheckIn={() => {
                checkInDay.current = today
                setScreen("checkin")
              }}
              onViewLog={() => setScreen("log")}
              onViewGreenhouse={() => setScreen("greenhouse")}
              onHarvest={() => setScreen("harvest")}
              settings={{ profile, onRestore: restore, onSaveDetails: saveDetails }}
              intro={intro}
              onIntroComplete={() => setIntro(false)}
            />
          </motion.div>
        )}

        {profile && screen === "log" && (
          <motion.div key="log" {...screenMotion}>
            <GrowthLogScreen
              goalName={profile.habit}
              when={profile.when}
              why={profile.whyItMatters}
              entries={profile.checkIns}
              plant={profile.plant}
              growth={growth}
              journeyDay={journeyDayOn(profile, today)}
              today={today}
              onBack={() => setScreen("home")}
            />
          </motion.div>
        )}

        {profile && screen === "checkin" && (
          <motion.div key="checkin" {...screenMotion}>
            <CheckInScreen
              goalName={profile.habit}
              plantType={profile.plant}
              growth={growth}
              onReflect={handleReflect}
              onComplete={handleCompleteCheckIn}
              onReply={handleReply}
              onExit={() => setScreen("home")}
            />
          </motion.div>
        )}

        {profile && screen === "greenhouse" && (
          <motion.div key="greenhouse" {...screenMotion}>
            <Suspense fallback={<div className="min-h-app" />}>
              <GreenhouseScreen
                plants={profile.greenhouse}
                current={{ plant: profile.plant, ready: canHarvest(growth) }}
                onBack={() => setScreen("home")}
                onLookBack={(plant) => {
                  setArchived(plant)
                  setScreen("archive")
                }}
              />
            </Suspense>
          </motion.div>
        )}

        {screen === "archive" && archived && (
          <motion.div key="archive" {...screenMotion}>
            <GrowthLogScreen
              goalName={archived.habit}
              when={archived.when}
              why={archived.whyItMatters}
              entries={archived.checkIns}
              plant={archived.plant}
              growth={growthOn(archived.checkIns, archived.harvestedOn)}
              journeyDay={journeyDayOn({ onboardedAt: archived.plantedAt }, archived.harvestedOn)}
              finished
              today={archived.harvestedOn}
              onBack={() => setScreen("greenhouse")}
            />
          </motion.div>
        )}

        {profile && screen === "harvest" && (
          <motion.div key="harvest" {...screenMotion}>
            <Suspense fallback={<div className="min-h-app" />}>
              <HarvestScreen
                plantType={profile.plant}
                growth={growth}
                habit={profile.habit}
                onNewHabit={() => {
                  setReplantKind("new")
                  setScreen("replant")
                }}
                onSameHabit={() => {
                  setReplantKind("again")
                  setScreen("replant")
                }}
                onBack={() => setScreen("home")}
              />
            </Suspense>
          </motion.div>
        )}

        {screen === "support" && (
          <motion.div
            key="support"
            {...screenMotion}
            className="flex min-h-app w-full flex-col px-5 pb-10 pt-[max(env(safe-area-inset-top),28px)]"
          >
            <SupportScreen doneLabel="Back to Home" onDone={() => setScreen("home")} />
          </motion.div>
        )}

        {profile && screen === "replant" && (
          <motion.div key="replant" {...screenMotion}>
            <OnboardingFlow
              onComplete={plantSeed}
              onRestore={restore}
              replant={{ kind: replantKind, profile, onCancel: () => setScreen("harvest") }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </AppFrame>
  )
}

export default App
