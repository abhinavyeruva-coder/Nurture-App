import type { ReactNode } from "react"
import { Dialog } from "radix-ui"
import { Button } from "@/components/ui/button"

// Every line here is a promise. If what api/reflect.ts sends, or Anthropic's
// retention policy, changes, this copy has to change with it.
// Retention source: https://privacy.claude.com/en/articles/7996866
const SECTIONS: { title: string; body: string }[] = [
  {
    title: "What stays on your device",
    body: "Your plant, your streak and every check-in are saved in this browser. There's no account, and we don't keep a copy. If you clear your browser data, they're gone.",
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

/** Plain-English privacy sheet. Wrap the button that should open it. */
export function PrivacySheet({ children }: { children: ReactNode }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-foreground/25 backdrop-blur-[2px] duration-200 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[88dvh] w-full max-w-[420px] flex-col rounded-t-[2rem] bg-card shadow-[0_-12px_40px_-12px_oklch(0.3_0.05_150/0.3)] outline-none duration-300 data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom motion-reduce:animate-none"
        >
          <Dialog.Title className="px-6 pt-7 font-heading text-2xl font-medium text-foreground">
            Privacy & Data
          </Dialog.Title>
          <div
            tabIndex={0}
            role="region"
            aria-label="Privacy details"
            className="mt-4 flex-1 space-y-5 overflow-y-auto overscroll-contain px-6 pb-4 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            {SECTIONS.map(({ title, body }) => (
              <section key={title}>
                <h3 className="font-heading text-base font-medium text-foreground">{title}</h3>
                <p className="mt-1 text-[0.95rem] leading-relaxed text-foreground/80">{body}</p>
              </section>
            ))}
          </div>
          <div className="border-t border-border px-6 pb-[max(env(safe-area-inset-bottom),24px)] pt-4">
            <Dialog.Close asChild>
              <Button size="lg" className="h-14 w-full rounded-2xl text-base font-medium">
                Got it
              </Button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
