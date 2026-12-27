import { ArrowLeft } from "lucide-react"
import { useReducedMotion } from "motion/react"
import { PlantVisual } from "@/components/PlantVisual"
import { Button } from "@/components/ui/button"
import type { Growth } from "@/lib/growth"
import type { PlantType } from "@/lib/profile"

interface HarvestScreenProps {
  plantType: PlantType
  growth: Growth
  habit: string
  onNewHabit: () => void
  onSameHabit: () => void
  onBack: () => void
}

/** The send-off for a fully grown plant. Nothing moves until a new seed is planted. */
export default function HarvestScreen({ plantType, growth, habit, onNewHabit, onSameHabit, onBack }: HarvestScreenProps) {
  const reduce = useReducedMotion() ?? false
  return (
    <div className="flex min-h-app w-full flex-col px-5 pb-10 pt-[max(env(safe-area-inset-top),28px)] text-center">
      <button
        type="button"
        aria-label="Back"
        data-tap="back"
        onClick={onBack}
        className="press -ml-2 flex size-11 shrink-0 items-center justify-center rounded-full text-foreground/70 hover:bg-secondary"
      >
        <ArrowLeft className="size-5" />
      </button>
      <div className="flex flex-1 flex-col items-center justify-center pb-6">
        <div className="relative aspect-square h-[clamp(10rem,calc(var(--app-height,100dvh)*0.28),17rem)]">
          <div className="halo breathe absolute -inset-[24%]" aria-hidden />
          <PlantVisual type={plantType} growth={growth} alive reducedMotion={reduce} className="relative h-full w-full" />
        </div>
        <h1 className="heading mt-6 text-[2rem] leading-[1.15] text-foreground">You grew this.</h1>
        <p className="mt-3 max-w-[19rem] text-base leading-relaxed text-balance text-muted-foreground">
          <span className="tabular-nums">{growth.growthDays}</span> days of showing up for “{habit}”. It can live in your greenhouse now, with everything you wrote, and
          make room for a new seed.
        </p>
      </div>
      <div className="flex flex-col gap-2.5">
        <Button size="cta" onClick={onNewHabit}>
          Plant a new habit
        </Button>
        <Button size="cta" variant="secondary" onClick={onSameHabit}>
          Same habit, round two
        </Button>
        <p className="pt-1 text-sm text-muted-foreground">Nothing moves until you plant the new seed.</p>
      </div>
    </div>
  )
}
