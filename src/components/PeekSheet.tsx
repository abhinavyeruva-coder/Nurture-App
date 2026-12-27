import { BottomSheet } from "@/components/BottomSheet"
import { PlantVisual } from "@/components/PlantVisual"
import { Button } from "@/components/ui/button"

/** A made-up plant for people deciding whether to start. Nothing here is saved. */
const SAMPLE = {
  habit: "Read before bed",
  growth: { stage: "budding", reflections: 18, dormant: false },
  answer: "Two pages in and I was asleep.",
  reply: "Two pages and out cold. Sounds like the book is doing what your phone never did. Same spot tomorrow?",
} as const

interface PeekSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onStart: () => void
}

/** What three weeks looks like. Read-only, and loaded on demand. */
export default function PeekSheet({ open, onOpenChange, onStart }: PeekSheetProps) {
  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="A 21-day plant"
      closeLabel="Close"
      footer={
        <Button size="cta" onClick={onStart}>
          Start your own
        </Button>
      }
    >
      <div className="flex flex-col items-center text-center">
        <div className="relative aspect-square h-[clamp(9rem,calc(var(--app-height,100dvh)*0.27),15rem)]">
          <div className="halo breathe absolute -inset-[12%]" aria-hidden />
          <PlantVisual type="flower" growth={SAMPLE.growth} className="relative h-full w-full" />
        </div>
        <p className="eyebrow mt-4">{SAMPLE.habit}</p>
        <p className="mt-1.5 text-sm tabular-nums text-muted-foreground">21 days shown up, {SAMPLE.growth.reflections} reflections</p>
      </div>
      <div className="mt-5 rounded-3xl bg-well px-5 py-4 shadow-well">
        <p className="eyebrow">You write</p>
        <p className="mt-1 text-[0.95rem] leading-relaxed text-foreground/80">{SAMPLE.answer}</p>
        <p className="eyebrow mt-4">A friend writes back</p>
        <p className="heading mt-1 text-lg leading-snug text-foreground">{SAMPLE.reply}</p>
      </div>
      <p className="mt-3 text-center text-sm text-balance text-muted-foreground">Just an example. In yours, the replies come from an AI.</p>
    </BottomSheet>
  )
}
