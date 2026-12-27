import { useState } from "react"
import { ArrowLeft, ChevronRight } from "lucide-react"
import { BottomSheet } from "@/components/BottomSheet"
import { EmptyShelf } from "@/components/EmptyShelf"
import { PlantArt } from "@/components/PlantArt"
import { fromDateKey } from "@/lib/checkins"
import type { HarvestedPlant, PlantType } from "@/lib/profile"
import { detectCrisis } from "@/lib/safety"

interface GreenhouseScreenProps {
  plants: HarvestedPlant[]
  /** the plant growing now, whose shape waits on the shelf until the first one moves in */
  current: { plant: PlantType; ready: boolean }
  onBack: () => void
  /** opens the plant's own calendar and reflections */
  onLookBack: (plant: HarvestedPlant) => void
}

const formatDate = (d: Date) => d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })

/** Every plant they've finished, newest first, standing on shelves. */
export default function GreenhouseScreen({ plants, current, onBack, onLookBack }: GreenhouseScreenProps) {
  const [selected, setSelected] = useState<HarvestedPlant | null>(null)
  const [open, setOpen] = useState(false)
  const newestFirst = [...plants].reverse()

  return (
    <div className="flex min-h-app w-full flex-col px-5 pb-10 pt-[max(env(safe-area-inset-top),28px)]">
      <header className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Back"
          data-tap="back"
          onClick={onBack}
          className="press -ml-2 flex size-11 shrink-0 items-center justify-center rounded-full text-foreground/70 hover:bg-secondary"
        >
          <ArrowLeft className="size-5" />
        </button>
        <div>
          <h1 className="heading text-[1.75rem] leading-tight text-foreground">Greenhouse</h1>
          <p className="eyebrow mt-0.5 tabular-nums">
            {plants.length === 0 ? "Room for your first" : `${plants.length} plant${plants.length === 1 ? "" : "s"} grown`}
          </p>
        </div>
      </header>

      {plants.length === 0 && <EmptyShelf {...current} />}

      <ul className="mt-8 grid grid-cols-2 gap-y-9 empty:hidden">
        {newestFirst.map((p, i) => (
          <li key={`${p.plantedAt}-${i}`} className="arrive group last:odd:col-span-2" style={{ animationDelay: `${60 + 46 * Math.min(i, 5)}ms` }}>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => {
                setSelected(p)
                setOpen(true)
              }}
              className="press flex w-full flex-col items-center"
            >
              <span className="relative block w-full">
                <span className="halo absolute inset-x-[8%] -top-3 bottom-4 opacity-80" aria-hidden />
                <PlantArt type={p.plant} className="relative mx-auto h-36 w-auto" />
                {/* the shelf */}
                <span className="block h-1.5 w-full group-odd:rounded-l-full group-even:rounded-r-full group-last:rounded-r-full bg-gradient-to-b from-[oklch(0.72_0.05_65)] to-[oklch(0.62_0.055_60)] shadow-[0_8px_14px_-6px_oklch(0.4_0.06_70/0.35)]" aria-hidden />
              </span>
              <span className="heading mt-3 line-clamp-2 max-w-[10rem] text-[1.0625rem] leading-snug text-foreground">{p.habit}</span>
              <span className="mt-1 text-[0.8125rem] tabular-nums text-muted-foreground">{p.growthDays} days</span>
            </button>
          </li>
        ))}
      </ul>

      <BottomSheet open={open} onOpenChange={setOpen} title={selected?.habit ?? ""} closeLabel="Back to greenhouse">
        {selected && (
          <div>
            <dl className="grid grid-cols-2 divide-x divide-hairline rounded-3xl bg-well py-4 shadow-well">
              <Stat label="Days shown up" value={selected.growthDays} />
              <Stat label="Reflections" value={selected.reflections} />
            </dl>
            {selected.whyItMatters.trim() && !detectCrisis(selected.whyItMatters) && (
              <figure className="mt-6 text-center">
                <figcaption className="eyebrow">Why you started</figcaption>
                <blockquote className="heading mt-2 text-xl leading-snug italic text-foreground/85">“{selected.whyItMatters.trim()}”</blockquote>
              </figure>
            )}
            <p className="mt-6 text-center text-sm text-muted-foreground">
              Planted {formatDate(new Date(selected.plantedAt))}, harvested {formatDate(fromDateKey(selected.harvestedOn))}
            </p>
            <button
              type="button"
              data-tap="open"
              onClick={() => {
                setOpen(false)
                onLookBack(selected)
              }}
              className="press mt-4 flex min-h-12 w-full items-center justify-between rounded-2xl bg-card px-5 text-sm font-semibold text-foreground shadow-raised"
            >
              Look back at what you wrote
              <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
            </button>
          </div>
        )}
      </BottomSheet>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col-reverse items-center">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="heading text-[1.75rem] leading-tight tabular-nums text-foreground">{value}</dd>
    </div>
  )
}
