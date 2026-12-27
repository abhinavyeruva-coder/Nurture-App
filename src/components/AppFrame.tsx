import type { ReactNode } from "react"

/** Single mobile-width app shell: the paper canvas everything sits on. */
export function AppFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-app w-full justify-center bg-[oklch(0.93_0.018_95)]">
      <div className="relative isolate w-full max-w-[420px] overflow-clip bg-background shadow-[0_0_60px_-15px_oklch(0.3_0.05_150/0.25)]">
        <div className="canvas pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative">{children}</div>
      </div>
    </div>
  )
}
