// What plays while the AI thinks: a breeze circling with the leaves, and soft
// high notes caught in it. It can last any time at all. The held notes under it
// lean on G and D, so the "reveal" chord in C feels like an answer.
// Relative imports only: tests load this file directly.
import { breeze, kalimba, pad } from "./instruments"
import { another } from "./soundbook"

/** C major pentatonic, high up. */
export const SHIMMER = [72, 74, 76, 79, 81, 84, 86, 88]
/** Seconds. How far ahead notes are written, so a busy page can't make it stumble. */
const AHEAD = 0.8
/** How long each held note lasts, and how often a new one takes over from it. */
const HELD = 4.2
const HANDOVER = 2.4

export interface Swirl {
  /** Eases it down over about `seconds`, then lets go of everything. */
  stop: (seconds: number) => void
}

export function startSwirl(ctx: BaseAudioContext, out: AudioNode, recording?: AudioBuffer, random = Math.random): Swirl {
  const fade = ctx.createGain()
  fade.gain.setValueAtTime(0, ctx.currentTime)
  fade.gain.setTargetAtTime(1, ctx.currentTime, 0.3)
  fade.connect(out)

  let timer: ReturnType<typeof setInterval> | undefined
  let still: () => void
  if (recording) {
    const loop = ctx.createBufferSource()
    loop.buffer = recording
    loop.loop = true
    loop.connect(fade)
    loop.start()
    still = () => loop.stop()
  } else {
    still = breeze(ctx, fade, 0.028)
    let note = ctx.currentTime + 0.12
    let held = ctx.currentTime
    const write = () => {
      const now = ctx.currentTime
      // after a hold-up, carry on from now instead of rushing to catch up
      note = Math.max(note, now)
      held = Math.max(held, now)
      while (note < now + AHEAD) {
        kalimba(ctx, fade, note, SHIMMER[another("shimmer", SHIMMER.length, random)], 0.009 + random() * 0.006)
        note += 0.2 + random() * 0.18
      }
      while (held < now + AHEAD) {
        for (const low of [55, 62, 67]) pad(ctx, fade, held, low, 0.007, HELD)
        held += HANDOVER
      }
    }
    write()
    timer = setInterval(write, 200)
  }

  return {
    stop(seconds) {
      clearInterval(timer)
      const now = ctx.currentTime
      fade.gain.cancelScheduledValues(now)
      fade.gain.setTargetAtTime(0, now, seconds / 5)
      setTimeout(() => {
        still()
        fade.disconnect()
      }, seconds * 1500)
    },
  }
}
