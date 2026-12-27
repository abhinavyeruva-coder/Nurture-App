import { Volume2, VolumeX } from "lucide-react"
import { playSound, setSoundOn } from "@/lib/sound"
import { useSoundOn } from "@/lib/useSoundOn"

/** A small speaker for the corner of onboarding. The same switch as the one in Settings. */
export function SoundButton({ className }: { className: string }) {
  const on = useSoundOn()
  const Icon = on ? Volume2 : VolumeX
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Sound"
      data-tap="none"
      onClick={() => {
        setSoundOn(!on)
        if (!on) playSound("tap", { step: 2 })
      }}
      className={"press flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary " + className}
    >
      <Icon className="size-[1.125rem]" aria-hidden />
    </button>
  )
}
