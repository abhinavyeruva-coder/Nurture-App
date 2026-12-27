import { useEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { AppFrame } from "@/components/AppFrame"
import { HomeScreen } from "@/components/HomeScreen"
import { CheckInScreen, type CheckInAnswers } from "@/components/CheckInScreen"
import { GrowthLogScreen } from "@/components/GrowthLogScreen"
import { OnboardingFlow } from "@/components/OnboardingFlow"
import type { CheckInRecord } from "@/lib/checkins"
import { growthOn } from "@/lib/growth"
import { screenMotion } from "@/lib/motion"
import { loadProfile, saveProfile, type UserProfile } from "@/lib/profile"
import { buildReflectRequest, fetchReflection, journeyDayOn, pickFallback, type ReflectResult } from "@/lib/reflect"
import { useKeyboard } from "@/lib/useKeyboard"
import { useToday } from "@/lib/useToday"

type Screen = "home" | "checkin" | "log"

function App() {
  // Single source of truth — loaded from localStorage on first render.
  const [profile, setProfile] = useState<UserProfile | null>(() => loadProfile())
  const [screen, setScreen] = useState<Screen>("home")
  // One-time onboarding → home reveal (plant grows, UI staggers in).
  const [intro, setIntro] = useState(false)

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

  const completeOnboarding = (p: UserProfile) => {
    updateProfile(p)
    setIntro(true)
    setScreen("home")
  }

  // A backup replaces everything on this device; the sheet asks first.
  const restore = (p: UserProfile) => {
    updateProfile(p)
    setIntro(false)
    setScreen("home")
  }

  // Ask the AI friend for a reply to today's reflection. Never rejects —
  // fetchReflection falls back to warm generic copy.
  const handleReflect = (answers: CheckInAnswers): Promise<ReflectResult> => {
    if (!profile) return Promise.resolve(pickFallback())
    return fetchReflection(buildReflectRequest(profile, answers, checkInDay.current))
  }

  const handleCompleteCheckIn = (answers: CheckInAnswers) => {
    if (!profile) return
    const record: CheckInRecord = { date: checkInDay.current, ...answers }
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
            <OnboardingFlow onComplete={completeOnboarding} onRestore={restore} />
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
              backup={{ profile, onRestore: restore }}
              intro={intro}
              onIntroComplete={() => setIntro(false)}
            />
          </motion.div>
        )}

        {profile && screen === "log" && (
          <motion.div key="log" {...screenMotion}>
            <GrowthLogScreen goalName={profile.habit} entries={profile.checkIns} today={today} onBack={() => setScreen("home")} />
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
      </AnimatePresence>
    </AppFrame>
  )
}

export default App
