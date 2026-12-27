import { useEffect } from "react"

/** Anything shorter is a browser toolbar sliding, not a keyboard. */
const KEYBOARD_MIN_HEIGHT = 150

/**
 * iOS lays the keyboard over the page instead of resizing it, which hides
 * buttons at the bottom. While it's open this sets `--app-height` to the part
 * that's still visible, and `data-keyboard` on <html> for the `keyboard:` variant.
 */
export function useKeyboard() {
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const root = document.documentElement

    const update = () => {
      const zoomed = viewport.scale > 1.01
      const open = !zoomed && window.innerHeight - viewport.height > KEYBOARD_MIN_HEIGHT
      root.toggleAttribute("data-keyboard", open)
      if (open) root.style.setProperty("--app-height", `${Math.round(viewport.height)}px`)
      else root.style.removeProperty("--app-height")
      // The space just shrank, so bring back whatever is being typed in.
      if (open) document.activeElement?.scrollIntoView({ block: "nearest" })
    }

    update()
    viewport.addEventListener("resize", update)
    return () => viewport.removeEventListener("resize", update)
  }, [])
}
