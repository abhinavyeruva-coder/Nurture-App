// The onboarding music: slow electric piano chords with a kalimba wandering
// over them. It's made up as it goes, so it never loops in a way you'd notice.
// Relative imports only: tests load this file directly.
import { lightAt, type Light } from "./daylight"
import { kalimba, pad, rhodes } from "./instruments"
import { LADDER } from "./soundbook"

/** Seconds per bar. Eight beats of 0.7. */
export const BAR = 5.6
const BEAT = BAR / 8
/** A whisper under the effects. It's there to be missed, not noticed. */
export const MUSIC_LEVEL = 0.36
/** How much of that is left while they're writing. */
export const TYPING_LEVEL = 0.7
/** Airy in the morning, cozy at night: where the top end is cut off (Hz), and how much it's lifted (dB). Most of the music is below 1000 Hz, so it takes low cuts to hear. */
export const WARMTH: Record<Light, { cut: number; air: number }> = {
  morning: { cut: 5200, air: 5 },
  midday: { cut: 2600, air: 2.5 },
  evening: { cut: 1100, air: 0 },
  night: { cut: 650, air: 0 },
}

/** Cmaj9, Am7, Fmaj9, Gsus, Cmaj9, Em7, Fmaj9, Gsus: each leans into the next and never quite ends. */
const CHORDS = [
  [48, 55, 59, 62, 64],
  [45, 52, 60, 64, 67],
  [41, 53, 57, 64, 67],
  [43, 53, 57, 60, 62],
  [48, 55, 59, 62, 64],
  [40, 52, 55, 59, 62],
  [41, 53, 57, 64, 67],
  [43, 53, 57, 60, 62],
]

/** Which beats the kalimba plays on. The first bar of each pair asks and the second answers in the same rhythm. */
const RHYTHMS = [[1, 2, 4], [0, 3, 4.5], [2, 3, 5, 6], [1, 3.5, 5], [2, 5]]

export interface Note {
  /** seconds into the bar */
  at: number
  note: number
  loud: number
  voice: "rhodes" | "kalimba" | "pad"
}

export interface Tune {
  bar: number
  rhythm: number[]
  step: number
}
export const newTune = (): Tune => ({ bar: 0, rhythm: RHYTHMS[4], step: 3 })

/** Writes the next bar and moves the tune along. */
export function nextBar(tune: Tune, random = Math.random): Note[] {
  const chord = CHORDS[tune.bar % CHORDS.length]
  const notes: Note[] = chord.map((note, i) => ({ at: i * 0.055, note, loud: i === 0 ? 0.046 : 0.034, voice: "rhodes" }))
  notes.push({ at: 0, note: chord[1], loud: 0.012, voice: "pad" }, { at: 0, note: chord[3], loud: 0.01, voice: "pad" })
  // the first bar is only the chord, so it opens slowly
  if (tune.bar > 0) {
    if (tune.bar % 2 === 0) tune.rhythm = RHYTHMS[Math.floor(random() * RHYTHMS.length)]
    for (const beat of tune.rhythm) {
      const move = [-2, -1, -1, 1, 1, 2][Math.floor(random() * 6)]
      tune.step = tune.step + move < 0 || tune.step + move >= LADDER.length ? tune.step - move : tune.step + move
      notes.push({ at: beat * BEAT + random() * 0.025, note: LADDER[tune.step], loud: 0.036 + random() * 0.016, voice: "kalimba" })
    }
  }
  tune.bar++
  return notes
}

export function playBar(ctx: BaseAudioContext, out: AudioNode, at: number, notes: Note[]) {
  for (const { at: offset, note, loud, voice } of notes) {
    if (voice === "rhodes") rhodes(ctx, out, at + offset, note, loud, BAR * 1.05)
    else if (voice === "pad") pad(ctx, out, at, note, loud, BAR * 1.3)
    else kalimba(ctx, out, at + offset, note, loud)
  }
}

export interface Band {
  /** Steps back while they write, and returns after. */
  typing: (on: boolean) => void
  /** Eases it down over `seconds`, then lets go of everything. Starting again meanwhile is a crossfade. */
  stop: (seconds: number, onDone: () => void) => void
}

/** Starts from silence. Bars are written a couple of seconds ahead, so a busy page can't make it stumble. */
export function startBand(ctx: BaseAudioContext, out: AudioNode, recording?: AudioBuffer, writing = false): Band {
  const fade = ctx.createGain()
  fade.gain.setValueAtTime(0, ctx.currentTime)
  fade.gain.setTargetAtTime(MUSIC_LEVEL, ctx.currentTime, 1.3)
  const { cut, air } = WARMTH[lightAt(new Date().getHours())]
  const warmth = ctx.createBiquadFilter()
  warmth.type = "lowpass"
  warmth.Q.value = 0.3
  warmth.frequency.value = cut
  const lift = ctx.createBiquadFilter()
  lift.type = "highshelf"
  lift.frequency.value = 800
  lift.gain.value = air
  const room = ctx.createGain()
  room.gain.value = writing ? TYPING_LEVEL : 1
  fade.connect(warmth).connect(lift).connect(room).connect(out)

  let timer: ReturnType<typeof setInterval> | undefined
  if (recording) {
    const loop = ctx.createBufferSource()
    loop.buffer = recording
    loop.loop = true
    loop.connect(fade)
    loop.start()
  } else {
    const tune = newTune()
    let next = ctx.currentTime + 0.15
    const write = () => {
      if (ctx.currentTime < next - 2) return
      // if it was held up for long, carry on from now instead of rushing to catch up
      next = Math.max(next, ctx.currentTime + 0.05)
      playBar(ctx, fade, next, nextBar(tune))
      next += BAR
    }
    write()
    timer = setInterval(write, 600)
  }

  return {
    typing(on) {
      const now = ctx.currentTime
      room.gain.cancelScheduledValues(now)
      // steps back promptly, returns gently
      room.gain.setTargetAtTime(on ? TYPING_LEVEL : 1, now, on ? 0.35 : 0.8)
    },
    stop(seconds, onDone) {
      clearInterval(timer)
      const now = ctx.currentTime
      // it eases from wherever it is, even halfway through fading in
      fade.gain.cancelScheduledValues(now)
      fade.gain.setTargetAtTime(0, now, seconds / 5)
      setTimeout(() => {
        room.disconnect()
        onDone()
      }, seconds * 1500)
    },
  }
}
