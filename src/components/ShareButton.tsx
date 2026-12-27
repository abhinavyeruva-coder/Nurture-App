import { Suspense, lazy, useState, type ReactNode } from "react"
import type { SharePlantProps } from "@/components/ShareSheet"

const ShareSheet = lazy(() => import("@/components/ShareSheet"))

interface ShareButtonProps extends SharePlantProps {
  className: string
  label?: string
  children: ReactNode
}

/** A button that opens the story card. The card's code only loads once it's tapped. */
export function ShareButton({ className, label, children, ...plant }: ShareButtonProps) {
  const [open, setOpen] = useState(false)
  const [used, setUsed] = useState(false)

  return (
    <>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        onClick={() => {
          setUsed(true)
          setOpen(true)
        }}
        className={className}
      >
        {children}
      </button>
      {used && (
        <Suspense>
          <ShareSheet {...plant} open={open} onOpenChange={setOpen} />
        </Suspense>
      )}
    </>
  )
}
