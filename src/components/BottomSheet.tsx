import { useCallback, useRef, useState, type PointerEvent, type ReactNode } from "react"
import { AnimatePresence, motion, useDragControls, useReducedMotion, type PanInfo } from "motion/react"
import { ArrowLeft, X } from "lucide-react"
import { Dialog } from "radix-ui"
import { Button } from "@/components/ui/button"
import { useSheetContainer } from "@/lib/frame"

/** How far (px) or how fast (px/s) a downward swipe has to go to close the sheet. */
const CLOSE_DISTANCE = 110
const CLOSE_SPEED = 500

interface BottomSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** sits to the right of the title */
  badge?: ReactNode
  closeLabel: string
  children: ReactNode
  /** replaces the close button; an X then sits by the title */
  footer?: ReactNode
  /** shows a back arrow, for sheets with more than one page */
  onBack?: () => void
  /** optional button that opens the sheet */
  trigger?: ReactNode
}

/**
 * A sheet that slides up from the bottom and closes by swiping down, tapping
 * outside, Escape, or its button. Radix handles focus and screen readers.
 */
export function BottomSheet({ open, onOpenChange, title, badge, closeLabel, children, footer, onBack, trigger }: BottomSheetProps) {
  const reduce = useReducedMotion() ?? false
  const drag = useDragControls()
  const container = useSheetContainer()
  const body = useRef<HTMLDivElement>(null)
  // Content taller than the sheet has to scroll, so there only the top drags.
  const [scrolls, setScrolls] = useState(false)

  // Watches both the space and what's in it, since either can change.
  const measure = useCallback((el: HTMLDivElement | null) => {
    body.current = el
    if (!el) return
    const observer = new ResizeObserver(() => setScrolls(el.scrollHeight > el.clientHeight + 1))
    observer.observe(el)
    if (el.firstElementChild) observer.observe(el.firstElementChild)
    return () => observer.disconnect()
  }, [])

  const startDrag = (e: PointerEvent) => {
    const target = e.target as HTMLElement
    if (target.closest("input, textarea")) return
    const inBody = body.current?.contains(target) ?? false
    // Leave the text to scrolling, and to mouse selection.
    if (inBody && (scrolls || e.pointerType === "mouse")) return
    drag.start(e)
  }

  const endDrag = (_: unknown, { offset, velocity }: PanInfo) => {
    if (offset.y > CLOSE_DISTANCE || velocity.y > CLOSE_SPEED) onOpenChange(false)
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount container={container}>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-40 bg-foreground/25 backdrop-blur-[2px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              />
            </Dialog.Overlay>
            <Dialog.Content
              asChild
              forceMount
              aria-describedby={undefined}
              // Focus the sheet, so its title is read out and no control lights up.
              onOpenAutoFocus={(e) => {
                e.preventDefault()
                ;(e.currentTarget as HTMLElement).focus()
              }}
            >
              <motion.div
                drag="y"
                dragListener={false}
                dragControls={drag}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0, bottom: 1 }}
                onPointerDown={startDrag}
                onDragEnd={endDrag}
                initial={reduce ? { opacity: 0 } : { y: "100%" }}
                animate={reduce ? { opacity: 1 } : { y: 0 }}
                exit={reduce ? { opacity: 0 } : { y: "100%" }}
                transition={reduce ? { duration: 0.2 } : { type: "spring", stiffness: 320, damping: 34 }}
                className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[calc(var(--app-height,100dvh)*0.88)] keyboard:bottom-[calc(100dvh-var(--app-height,100dvh))] desk:keyboard:bottom-0 keyboard:max-h-[calc(var(--app-height,100dvh)*0.96)] w-full max-w-[420px] flex-col rounded-t-[2rem] bg-card shadow-sheet outline-none"
              >
                <div className="touch-none px-6 pb-4 pt-3">
                  <div className="mx-auto mb-5 h-1 w-9 rounded-full bg-foreground/15" aria-hidden />
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-1">
                      {onBack && (
                        <button
                          type="button"
                          aria-label="Back"
                          onClick={onBack}
                          className="press -my-2 -ml-3 flex size-11 shrink-0 items-center justify-center rounded-full text-foreground/70 hover:bg-well"
                        >
                          <ArrowLeft className="size-5" />
                        </button>
                      )}
                      <Dialog.Title className="heading text-2xl text-foreground">{title}</Dialog.Title>
                    </div>
                    {badge}
                    {footer && (
                      <Dialog.Close
                        aria-label={closeLabel}
                        className="press -my-2 -mr-2.5 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-well"
                      >
                        <X className="size-5" />
                      </Dialog.Close>
                    )}
                  </div>
                </div>
                <div
                  ref={measure}
                  tabIndex={scrolls ? 0 : undefined}
                  role={scrolls ? "region" : undefined}
                  aria-label={scrolls ? title : undefined}
                  className={
                    "min-h-0 flex-1 select-text overflow-y-auto overscroll-contain px-6 pb-5 pt-1 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring " +
                    (scrolls ? "touch-pan-y" : "touch-none")
                  }
                >
                  {/* one element, so its height can be watched */}
                  <div>{children}</div>
                </div>
                <div
                  className={
                    "touch-none px-6 pb-[max(env(safe-area-inset-bottom),24px)] pt-4 keyboard:pb-3 keyboard:pt-3 " + (scrolls ? "border-t border-hairline" : "")
                  }
                >
                  {footer ?? (
                    <Dialog.Close asChild>
                      <Button size="cta">{closeLabel}</Button>
                    </Dialog.Close>
                  )}
                </div>
                {/* covers the gap if the spring overshoots */}
                <div className="absolute inset-x-0 top-full h-24 bg-card" aria-hidden />
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  )
}
