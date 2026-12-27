import { useState, type ReactNode } from "react"
import { BackupPanel, type BackupProps } from "@/components/BackupPanel"
import { BottomSheet } from "@/components/BottomSheet"

// Every line here is a promise. If what api/reflect.ts sends, or Anthropic's
// retention policy, changes, this copy has to change with it.
// Retention source: https://privacy.claude.com/en/articles/7996866
// Safari's 7 days: https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/
const SECTIONS: { title: string; body: string }[] = [
  {
    title: "What stays on your device",
    body: "Your plants, your streak and every check-in, with the hour you made it, are saved in this browser. There's no account, and we don't keep a copy. If you clear your browser data, they're gone unless you saved a backup. Safari can also clear them if you use it for 7 days without opening Nurture. A backup only goes where you put it.",
  },
  {
    title: "What gets sent for a reply",
    body: "When you finish a check-in, we send your name, habit, why it matters, when you do it, your streak, reflection and day counts, today's answers and up to 10 past check-ins. That goes through our server to Anthropic, the company behind Claude, the AI that writes your reply. Our server passes it along without saving it. To stop abuse, it also counts how many requests come from each internet address, for up to a day.",
  },
  {
    title: "How long Anthropic keeps it",
    body: "Anthropic normally deletes it within 30 days. If its safety systems flag something as breaking its rules, it can keep that for up to 2 years, and the safety scores for up to 7. It can also keep data longer if the law requires it.",
  },
  {
    title: "Never sold, never used for training",
    body: "We don't sell your data or show ads. Anthropic's terms for apps like this one don't allow it to train its AI on what you write.",
  },
  {
    title: "If something sounds serious",
    body: "Your device checks for signs that you might be in crisis. If it finds clear ones, you'll see ways to get help, and that check-in isn't sent to the AI. The check can miss things, and it never alerts anyone.",
  },
  {
    title: "You're talking to an AI",
    body: "Replies marked AI are written by a computer, not a person. It can get things wrong, and it isn't a therapist or a doctor.",
  },
]

/** The privacy promises themselves, also shown in Settings. */
export function PrivacyCopy() {
  return (
    <div className="space-y-6">
      {SECTIONS.map(({ title, body }) => (
        <section key={title}>
          <h3 className="heading text-lg text-foreground">{title}</h3>
          <p className="mt-1 text-[0.95rem] leading-relaxed text-foreground/80">{body}</p>
        </section>
      ))}
    </div>
  )
}

/** Plain-English privacy sheet, with backup and restore on top when `backup` is given. Wrap the button that should open it. */
export function PrivacySheet({ children, backup }: { children: ReactNode; backup?: BackupProps }) {
  const [open, setOpen] = useState(false)
  return (
    <BottomSheet open={open} onOpenChange={setOpen} title="Privacy & Data" closeLabel="Got it" trigger={children}>
      <div className="space-y-6">
        {backup && (
          <BackupPanel
            profile={backup.profile}
            onRestore={(profile) => {
              setOpen(false)
              backup.onRestore(profile)
            }}
          />
        )}
        <PrivacyCopy />
      </div>
    </BottomSheet>
  )
}
