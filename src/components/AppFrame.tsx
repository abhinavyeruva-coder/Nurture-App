import { Suspense, lazy, type ReactNode } from "react"
import { FRAME_ID, useDesk } from "@/lib/frame"

const Showcase = lazy(() => import("@/components/Showcase"))

/**
 * The app shell and the paper canvas everything sits on. On a phone it fills the
 * screen and the page scrolls. On a big screen it's a framed device next to a
 * short pitch, and the inside of the frame scrolls instead.
 */
export function AppFrame({ children }: { children: ReactNode }) {
  const desk = useDesk()
  return (
    <div className="flex min-h-app w-full justify-center bg-background desk:canvas desk:h-dvh desk:items-center desk:gap-10 desk:px-8 lg:desk:gap-24 desk:keyboard:items-start">
      {desk && (
        <Suspense fallback={<div className="w-64 shrink-0 lg:w-[26rem]" />}>
          <Showcase />
        </Suspense>
      )}
      {/* `contain` keeps anything fixed, like a sheet, inside the frame */}
      <div
        id={FRAME_ID}
        className="relative isolate w-full max-w-[420px] overflow-clip bg-background desk:h-[var(--app-height)] desk:rounded-[2.75rem] desk:shadow-frame desk:contain-paint"
      >
        <div className="relative desk:h-full desk:overflow-y-auto desk:overscroll-contain desk:[scrollbar-width:none]">
          <div className="relative">
            <div className="canvas pointer-events-none absolute inset-0" aria-hidden />
            <div className="relative">{children}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
