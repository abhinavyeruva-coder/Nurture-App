import { buzz, playSound, wakeSound } from "@/lib/sound"

/**
 * What every tap sounds like, decided in one place. Buttons get a warm wooden
 * tap. Put `data-tap` on one, or on anything around it, to change that:
 *  - "back" for going back, cancelling and dismissing (sheets do this themselves)
 *  - "flick" for chips and arrows. Switches get it without asking
 *  - "open" for the Growth Log and the greenhouse
 *  - "none" when it makes its own sound, or should stay silent (crisis support)
 * `data-step` moves the note up, so going through a few steps climbs a scale.
 *
 * It also wakes the audio inside the tap itself, which is the only time iPhones
 * allow it, so nothing else has to.
 */
export function listenForTaps(): void {
  document.addEventListener(
    "click",
    (e) => {
      // a label passes its click on to its switch, which would make two
      if (!(e.target instanceof Element) || e.target instanceof HTMLInputElement) return
      const control = e.target.closest("button, label, a")
      if (!control) return
      wakeSound()
      const climb = control.closest<HTMLElement>("[data-step]")?.dataset.step
      const step = climb === undefined ? undefined : Number(climb)
      const kind = control.closest<HTMLElement>("[data-tap]")?.dataset.tap
      if (kind === "none") return
      if (control instanceof HTMLLabelElement) {
        // a label that only points at a text box isn't a button
        const toggle = control.querySelector<HTMLInputElement>("[role=switch]")
        if (!toggle) return
        playSound("flick", { step: toggle.checked ? 3 : 5 })
        buzz(5)
        return
      }
      if (kind === "flick") {
        // already picked, so nothing moves
        if (control.getAttribute("aria-pressed") === "true") return
        playSound("flick", { step })
        buzz(5)
        return
      }
      if (kind === "back" || kind === "open") {
        playSound(kind, { step })
        buzz(5)
        return
      }
      playSound("tap", { step })
      buzz(5)
    },
    // before the button's own handler, so its sounds find the audio awake
    { capture: true },
  )
}
