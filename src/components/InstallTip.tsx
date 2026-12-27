import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Share, X } from "lucide-react"
import { dismissInstallTip, shouldShowInstallTip } from "@/lib/install"
import { EASE } from "@/lib/motion"

/** Quiet, dismissible nudge for iPhone Safari, shown before anything is planted. */
export function InstallTip() {
  const [show, setShow] = useState(shouldShowInstallTip)

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.6, delay: 0.5, ease: EASE } }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
          className="mb-4 flex items-center gap-3 rounded-2xl bg-card py-1.5 pl-4 pr-1.5 shadow-raised"
        >
          <Share className="size-5 shrink-0 text-primary" aria-hidden />
          <p className="flex-1 py-1.5 text-left text-sm leading-snug text-foreground/80">
            Add Nurture to your Home Screen first, so your plant stays saved. Tap Share, then{" "}
            <span className="font-semibold text-foreground">Add to Home Screen</span>.
          </p>
          <button
            type="button"
            aria-label="Dismiss tip"
            data-tap="back"
            onClick={() => {
              dismissInstallTip()
              setShow(false)
            }}
            className="press flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-well"
          >
            <X className="size-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
