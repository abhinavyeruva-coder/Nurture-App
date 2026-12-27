import { useSyncExternalStore } from "react"

/** Same rule as the `desk:` variant in index.css. The height keeps phones held sideways full screen. */
const DESK = "(min-width: 768px) and (min-height: 600px)"

const FRAME_ID = "app-frame"

/** True when the app sits in the showcase frame instead of filling the screen. */
export function useDesk(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(DESK)
      query.addEventListener("change", onChange)
      return () => query.removeEventListener("change", onChange)
    },
    () => window.matchMedia(DESK).matches,
  )
}

/** Where sheets go: inside the frame on a big screen, the page itself on a phone. */
export function useSheetContainer(): HTMLElement | undefined {
  return useDesk() ? (document.getElementById(FRAME_ID) ?? undefined) : undefined
}

export { FRAME_ID }
