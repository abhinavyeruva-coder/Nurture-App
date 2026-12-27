import { useEffect, useMemo, useRef, useState } from "react"
import { Download, Share } from "lucide-react"
import grain from "@/assets/grain.png"
import { BottomSheet } from "@/components/BottomSheet"
import { PlantVisual } from "@/components/PlantVisual"
import { TiltCard } from "@/components/TiltCard"
import { Button } from "@/components/ui/button"
import { canShareFile, downloadFile, shareFile } from "@/lib/files"
import type { Growth } from "@/lib/growth"
import type { PlantType } from "@/lib/profile"
import { detectCrisis } from "@/lib/safety"
import { cardText, drawStoryCard } from "@/lib/storyCard"

export interface SharePlantProps {
  plantType: PlantType
  growth: Growth
  habit: string
}

/** Previews the story card as the exact image that gets shared. Loaded on demand. */
export default function ShareSheet({ plantType, growth, habit, open, onOpenChange }: SharePlantProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  // Some habits are private, and some words should never end up on a picture.
  const shareable = !detectCrisis(habit)
  const [showHabit, setShowHabit] = useState(shareable)
  const [card, setCard] = useState<{ file: File; url: string } | null>(null)
  // The card swings in once its picture is on it, so decoding a big image doesn't make it stutter.
  const [painted, setPainted] = useState(false)
  const [status, setStatus] = useState("")
  const art = useRef<HTMLDivElement>(null)
  const text = useMemo(() => cardText(growth, showHabit ? habit : null), [growth, habit, showHabit])

  // Drawn ahead of the tap: iPhones only open the share sheet straight from one.
  useEffect(() => {
    if (!open) return
    let url = ""
    let stale = false
    const svg = art.current?.querySelector("svg")
    if (!svg) return
    drawStoryCard(svg, grain, text)
      .then((blob) => {
        if (stale) return
        url = URL.createObjectURL(blob)
        setCard({ file: new File([blob], `nurture-${growth.stage}.png`, { type: "image/png" }), url })
        setStatus("")
      })
      .catch(() => !stale && setStatus("That picture couldn't be made on this device."))
    return () => {
      stale = true
      // The old picture stays up until the new one is ready.
      if (url) setTimeout(() => URL.revokeObjectURL(url), 2000)
    }
  }, [open, text, growth.stage])

  const save = () => {
    if (!card) return
    downloadFile(card.file)
    setStatus("Saved to your downloads.")
  }
  const share = async () => {
    if (card && (await shareFile(card.file)) === false) save()
  }
  const sharing = card !== null && canShareFile(card.file)

  return (
    <>
    {/* the artwork the card is drawn from; outside the sheet, which mounts its contents late */}
    <div ref={art} className="pointer-events-none absolute size-px overflow-hidden opacity-0" aria-hidden>
      <PlantVisual type={plantType} growth={growth} reducedMotion className="size-16" />
    </div>
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Share your plant"
      closeLabel="Close"
      footer={
        <div className="flex gap-2.5">
          {sharing && (
            <Button size="cta" onClick={share} className="flex-1">
              <Share className="size-5" aria-hidden />
              Share
            </Button>
          )}
          <Button size="cta" variant={sharing ? "secondary" : "default"} disabled={!card} onClick={save} className="flex-1">
            <Download className="size-5" aria-hidden />
            Save image
          </Button>
        </div>
      }
    >
      <div className="flex flex-col items-center">
        <TiltCard ready={painted} className="aspect-[9/16] h-[clamp(15rem,calc(var(--app-height,100dvh)*0.5),27rem)]">
          {card && (
            <img
              src={card.url}
              alt={`Your card: ${text.stage}, ${text.stats.map((s) => `${s.value} ${s.label}`).join(", ")}${text.habit ? `, ${text.habit}` : ""}`}
              onLoad={(e) => void e.currentTarget.decode().catch(() => {}).then(() => setPainted(true))}
              draggable={false}
              className="h-full w-full animate-in fade-in duration-500"
            />
          )}
        </TiltCard>
        {shareable && (
          <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium text-foreground">
            <input type="checkbox" role="switch" checked={showHabit} onChange={(e) => setShowHabit(e.target.checked)} className="peer sr-only" />
            <span
              aria-hidden
              className="relative h-6 w-10 rounded-full bg-foreground/20 transition-colors duration-200 after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-card after:shadow-sm after:transition-transform after:duration-200 peer-checked:bg-primary peer-checked:after:translate-x-4 peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50"
            />
            Show my habit
          </label>
        )}
        <p role="status" className="min-h-5 text-center text-sm text-muted-foreground">
          {status}
        </p>
      </div>
    </BottomSheet>
    </>
  )
}
