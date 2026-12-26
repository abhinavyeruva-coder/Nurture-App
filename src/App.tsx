import { useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { AppFrame } from "@/components/AppFrame"
import { HomeScreen } from "@/components/HomeScreen"
import { CheckInScreen, type CheckInAnswers } from "@/components/CheckInScreen"
import { GrowthLogScreen } from "@/components/GrowthLogScreen"
import { OnboardingFlow } from "@/components/OnboardingFlow"
import type { GrowthStage } from "@/components/GrowthVisual"
import { TODAY, toDateKey, type CheckInRecord } from "@/lib/checkins"
import { loadProfile, saveProfile, type UserProfile } from "@/lib/profile"
import { buildReflectRequest, fetchReflection, pickFallback, type ReflectResult } from "@/lib/reflect"

function stageFromStreak(streak: number): GrowthStage {
  if (streak <= 3) return "seed" // days 1–3
  if (streak <= 7) return "sprout" // days 4–7
  if (streak <= 14) return "sapling" // days 8–14
  if (streak <= 30) return "budding" // days 15–30
  return "flowering" // day 31+
}

type Screen = "home" | "checkin" | "log"

function App() {
  // Single source of truth — loaded from localStorage on first render.
  const [profile, setProfile] = useState<UserProfile | null>(() => loadProfile())
  const [screen, setScreen] = useState<Screen>("home")
  // One-time onboarding → home reveal (plant grows, UI staggers in).
  const [intro, setIntro] = useState(false)

  // The AI reply lands seconds after the check-in is saved, so changes are
  // applied to the latest profile rather than the one from an older render.
  const latest = useRef(profile)
  const updateProfile = (next: UserProfile) => {
    latest.current = next
    saveProfile(next)
    setProfile(next)
  }

  const completeOnboarding = (p: UserProfile) => {
    updateProfile(p)
    setIntro(true)
    setScreen("home")
  }

  // Ask the AI friend for a reply to today's reflection. Never rejects —
  // fetchReflection falls back to warm generic copy.
  const handleReflect = (answers: CheckInAnswers): Promise<ReflectResult> => {
    if (!profile) return Promise.resolve(pickFallback())
    return fetchReflection(buildReflectRequest(profile, answers, todayKey))
  }

  const handleCompleteCheckIn = (answers: CheckInAnswers) => {
    if (!profile) return
    const wroteReflection = Boolean(answers.howItWent.trim() || answers.reason.trim())
    const record: CheckInRecord = { date: toDateKey(TODAY), ...answers }

    let { streak, longestStreak, reflections } = profile
    if (answers.didHabit) {
      streak = profile.streak + 1
      longestStreak = Math.max(profile.longestStreak, streak)
    }
    if (wroteReflection) reflections = profile.reflections + 1

    const next: UserProfile = {
      ...profile,
      streak,
      longestStreak,
      reflections,
      // one record per day — replace today's if it already exists
      checkIns: [...profile.checkIns.filter((c) => c.date !== record.date), record],
    }
    updateProfile(next)
  }

  // The check-in is already saved by now; this only adds the reply to it.
  const handleReply = (aiResponse: string) => {
    if (!latest.current) return
    updateProfile({
      ...latest.current,
      checkIns: latest.current.checkIns.map((c) => (c.date === todayKey ? { ...c, aiResponse } : c)),
    })
  }

  const todayKey = toDateKey(TODAY)
  const checkedInToday = profile ? profile.checkIns.some((c) => c.date === todayKey) : false
  const stage = profile ? stageFromStreak(profile.streak) : "seed"

  return (
    <AppFrame>
      <AnimatePresence mode="wait">
        {!profile && (
          <motion.div key="onboarding" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <OnboardingFlow onComplete={completeOnboarding} />
          </motion.div>
        )}

        {profile && screen === "home" && (
          <motion.div key="home" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
            <HomeScreen
              userName={profile.name}
              goalName={profile.habit}
              plantType={profile.plant}
              streak={profile.streak}
              longestStreak={profile.longestStreak}
              reflections={profile.reflections}
              stage={stage}
              isWilting={false}
              inGracePeriod={false}
              checkedInToday={checkedInToday}
              onCheckIn={() => setScreen("checkin")}
              onViewLog={() => setScreen("log")}
              intro={intro}
              onIntroComplete={() => setIntro(false)}
            />
          </motion.div>
        )}

        {profile && screen === "log" && (
          <motion.div key="log" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <GrowthLogScreen goalName={profile.habit} entries={profile.checkIns} onBack={() => setScreen("home")} />
          </motion.div>
        )}

        {profile && screen === "checkin" && (
          <motion.div key="checkin" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <CheckInScreen
              goalName={profile.habit}
              currentStage={stage}
              grownStage={stageFromStreak(profile.streak + 1)}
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
