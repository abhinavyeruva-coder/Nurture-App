import { cn } from "@/lib/utils"

interface ToggleProps {
  checked: boolean
  onChange: (checked: boolean) => void
}

/** An on/off switch. Goes inside a `<label>`, which names it and is the part people tap. */
export function Toggle({ checked, onChange }: ToggleProps) {
  return (
    <>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className={cn(
          "relative h-6 w-10 shrink-0 rounded-full bg-foreground/20 transition-colors duration-200 peer-checked:bg-primary peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50",
          "after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-card after:shadow-sm after:transition-transform after:duration-200 peer-checked:after:translate-x-4",
        )}
      />
    </>
  )
}
