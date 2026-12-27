import { useId, useState, type ReactNode } from "react"
import { Bell, ChevronRight, CloudDownload, ShieldCheck, Sprout, Volume2 } from "lucide-react"
import { motion } from "motion/react"
import { BackupPanel } from "@/components/BackupPanel"
import { BottomSheet } from "@/components/BottomSheet"
import { PrivacyCopy } from "@/components/PrivacySheet"
import { Toggle } from "@/components/Toggle"
import { Button } from "@/components/ui/button"
import { WhenPicker } from "@/components/WhenPicker"
import { Textarea } from "@/components/ui/textarea"
import { EASE } from "@/lib/motion"
import { type ProfileDetails, type UserProfile } from "@/lib/profile"
import { formatTime, fromTimeValue, reminderTimeFor, toTimeValue } from "@/lib/reminder"
import { saveReminder } from "@/lib/saveReminder"
import { playWater, setSoundOn, soundOn, wakeSound } from "@/lib/sound"

export interface SettingsProps {
  profile: UserProfile
  /** changes the words around the plant; the plant itself never changes */
  onSaveDetails: (details: ProfileDetails) => void
  onRestore: (profile: UserProfile) => void
}

type View = "main" | "habit" | "reminder" | "backup" | "privacy"

const TITLES: Record<View, string> = {
  main: "Settings",
  habit: "You and your habit",
  reminder: "Daily reminder",
  backup: "Backup",
  privacy: "Privacy & Data",
}

/** Everything that isn't the plant, one quiet list deep. Loaded on demand. */
export default function SettingsSheet({ profile, onSaveDetails, onRestore, open, onOpenChange }: SettingsProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [view, setView] = useState<View>("main")
  const [saved, setSaved] = useState(false)
  const [draft, setDraft] = useState<ProfileDetails>(profile)
  const formId = useId()

  const change = (next: boolean) => {
    if (next) {
      setView("main")
      setSaved(false)
    }
    onOpenChange(next)
  }
  const go = (next: View) => {
    setSaved(false)
    if (next === "habit") setDraft(profile)
    setView(next)
  }

  // The same minimums as onboarding.
  const valid = draft.name.trim().length >= 1 && draft.habit.trim().length >= 3 && draft.whyItMatters.trim().length >= 5
  const saveDraft = () => {
    if (!valid) return
    onSaveDetails({
      name: draft.name.trim(),
      habit: draft.habit.trim(),
      whyItMatters: draft.whyItMatters.trim(),
      when: draft.when,
    })
    setView("main")
    setSaved(true)
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={change}
      title={TITLES[view]}
      closeLabel="Done"
      onBack={view === "main" ? undefined : () => setView("main")}
      footer={
        view === "habit" ? (
          <Button size="cta" type="submit" form={formId} disabled={!valid}>
            Save
          </Button>
        ) : undefined
      }
    >
      <motion.div key={view} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35, ease: EASE }}>
        {view === "main" && (
          <>
            <div className="divide-y divide-hairline rounded-3xl bg-well shadow-well">
              <Row icon={<Sprout />} label="You and your habit" detail={profile.habit} onClick={() => go("habit")} />
              <Row icon={<Bell />} label="Daily reminder" detail="A nudge in your own calendar" onClick={() => go("reminder")} />
              <SoundRow />
              <Row icon={<CloudDownload />} label="Backup" detail="Save or restore your plant" onClick={() => go("backup")} />
              <Row icon={<ShieldCheck />} label="Privacy & Data" detail="What's kept, and who sees it" onClick={() => go("privacy")} />
            </div>
            <p role="status" className="min-h-5 pt-3 text-center text-sm text-muted-foreground">
              {saved && "Saved. Your plant is just as you left it."}
            </p>
          </>
        )}

        {view === "habit" && (
          <form
            id={formId}
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault()
              saveDraft()
            }}
          >
            <Field label="Name">
              {(id) => (
                <input
                  id={id}
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value.slice(0, 40) })}
                  autoCapitalize="words"
                  autoComplete="off"
                  className={INPUT + " h-12"}
                />
              )}
            </Field>
            <Field label="Habit">
              {(id) => (
                <Textarea
                  id={id}
                  value={draft.habit}
                  onChange={(e) => setDraft({ ...draft, habit: e.target.value.slice(0, 120) })}
                  className={INPUT + " min-h-12 resize-none py-3"}
                />
              )}
            </Field>
            <Field label="Why it matters">
              {(id) => (
                <Textarea
                  id={id}
                  value={draft.whyItMatters}
                  onChange={(e) => setDraft({ ...draft, whyItMatters: e.target.value.slice(0, 240) })}
                  className={INPUT + " min-h-20 resize-none py-3"}
                />
              )}
            </Field>
            <fieldset>
              <legend className="eyebrow">When</legend>
              <div className="mt-2">
                <WhenPicker small value={draft.when} onChange={(when) => setDraft({ ...draft, when })} />
              </div>
            </fieldset>
            <p className="text-center text-sm text-muted-foreground">Your plant, roots and streak stay exactly as they are.</p>
          </form>
        )}

        {view === "reminder" && <Reminder when={profile.when} />}
        {view === "backup" && (
          <BackupPanel
            profile={profile}
            onRestore={(p) => {
              onOpenChange(false)
              onRestore(p)
            }}
          />
        )}
        {view === "privacy" && <PrivacyCopy />}
      </motion.div>
    </BottomSheet>
  )
}

const INPUT = "w-full rounded-2xl border-none bg-well px-4 text-base shadow-well focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

function Reminder({ when }: { when: string }) {
  const [time, setTime] = useState(() => reminderTimeFor(when))
  const [added, setAdded] = useState(false)
  const id = useId()

  return (
    <div className="space-y-5">
      <p className="text-[0.95rem] leading-relaxed text-foreground/80">
        This adds a repeating event to your calendar, with a link back here. Your habit isn't mentioned in it. To stop the reminders, delete the event.
      </p>
      <div className="flex min-h-14 items-center justify-between rounded-2xl bg-well pl-5 pr-3 shadow-well">
        <label htmlFor={id} className="text-base font-medium text-foreground">
          Every day at
        </label>
        <input
          id={id}
          type="time"
          value={toTimeValue(time)}
          onChange={(e) => {
            const next = fromTimeValue(e.target.value)
            if (next) setTime(next)
            setAdded(false)
          }}
          className="min-h-11 rounded-xl bg-card px-3 text-base font-semibold tabular-nums text-foreground shadow-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>
      <Button size="cta" variant="secondary" onClick={async () => setAdded(await saveReminder(time))}>
        <Bell className="size-5" aria-hidden />
        Set daily reminder
      </Button>
      <p role="status" className="min-h-5 text-center text-sm text-muted-foreground">
        {added && `Open the file to add your ${formatTime(time)} reminder.`}
      </p>
    </div>
  )
}

/** Turning it on plays a drop, so they know what they're getting. */
function SoundRow() {
  const [on, setOn] = useState(soundOn)
  return (
    <label data-tap="none" className="press flex min-h-16 w-full cursor-pointer items-center gap-4 px-5 py-3 text-left hover:bg-foreground/[0.03]">
      <span className="text-primary [&_svg]:size-5" aria-hidden>
        <Volume2 />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-medium text-foreground">Sound effects</span>
        <span className="block truncate text-sm text-muted-foreground">Water, leaves and soft chimes</span>
      </span>
      <Toggle
        checked={on}
        onChange={(next) => {
          setOn(next)
          setSoundOn(next)
          if (!next) return
          wakeSound()
          playWater()
        }}
      />
    </label>
  )
}

function Row({ icon, label, detail, onClick }: { icon: ReactNode; label: string; detail: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="press flex min-h-16 w-full items-center gap-4 px-5 py-3 text-left first:rounded-t-3xl last:rounded-b-3xl hover:bg-foreground/[0.03]"
    >
      <span className="text-primary [&_svg]:size-5" aria-hidden>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-medium text-foreground">{label}</span>
        <span className="block truncate text-sm text-muted-foreground">{detail}</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
    </button>
  )
}

function Field({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="eyebrow block">
        {label}
      </label>
      <div className="mt-2">{children(id)}</div>
    </div>
  )
}
