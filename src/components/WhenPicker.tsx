import { useId } from "react"
import { Glide } from "@/components/Glide"
import { WHEN_OPTIONS } from "@/lib/profile"

/** Morning, afternoon, evening or anytime. `small` is the size used in Settings. */
export function WhenPicker({ value, onChange, small = false }: { value: string; onChange: (when: string) => void; small?: boolean }) {
  const id = useId()
  return (
    <div className={"isolate grid grid-cols-2 " + (small ? "gap-2" : "gap-3")}>
      {WHEN_OPTIONS.map((opt, i) => {
        const picked = value === opt
        return (
          <button
            key={opt}
            type="button"
            data-tap="flick"
            data-step={i + 1}
            aria-pressed={picked}
            onClick={() => onChange(opt)}
            className={
              "press relative rounded-2xl " +
              (small ? "min-h-11 bg-well text-sm font-semibold shadow-well " : "bg-card py-6 text-base font-medium shadow-raised ") +
              (picked ? "z-10" : "")
            }
          >
            {picked && <Glide id={id} leaf={small ? 14 : 20} className="rounded-2xl bg-primary shadow-lift" />}
            <span className={"relative z-20 transition-colors duration-200 " + (picked ? "text-primary-foreground" : "text-foreground")}>{opt}</span>
          </button>
        )
      })}
    </div>
  )
}
