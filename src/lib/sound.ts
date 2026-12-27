// Plays the sounds in soundbook.ts and the onboarding music. They only ever
// follow a tap, and nothing here can throw: a phone that won't play a sound
// just stays quiet.
// Relative imports only: tests load this file directly.
import { createMixer, type Mixer } from "./instruments"
import { startBand, type Band } from "./music"
import { LADDER, RECIPES, RECORDINGS, noteFor, type SoundName, type SoundOptions } from "./soundbook"

const STORAGE_KEY = "nurture_sound"
/** Sounds asked for before the browser allowed any are dropped if they'd come this late (ms). */
const TOO_LATE = 400
/** Lets the phone switch its audio off once things go quiet (ms). */
const IDLE = 20_000
/** The sounds the music makes room for, and for how long (seconds). */
const STINGERS: Partial<Record<SoundName, number>> = { water: 2, roots: 3, bloom: 2.6, planting: 2.6 }

/** On until they turn it off. Kept per device, not with the plant. */
export function soundOn(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off"
  } catch {
    return choice
  }
}
/** Only for browsers with no storage. */
let choice = true

const listeners = new Set<() => void>()
/** For `useSoundOn`, so every switch agrees. */
export function onSoundChange(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The one switch: effects, music and taps. Call it straight from the tap. */
export function setSoundOn(on: boolean): void {
  choice = on
  try {
    localStorage.setItem(STORAGE_KEY, on ? "on" : "off")
  } catch {
    // No storage, so it goes back to the default next time.
  }
  if (on) wakeSound()
  else hush()
  listeners.forEach((tell) => tell())
}

interface Player extends Mixer {
  ctx: AudioContext
}
let player: Player | null = null
let resting: ReturnType<typeof setTimeout> | undefined
const recordings = new Map<SoundName | "music", AudioBuffer>()

/**
 * Call straight from a tap that a sound will follow. iPhones only let audio
 * start inside one, and switch it off again after a phone call.
 */
export function wakeSound(): void {
  if (!soundOn()) return
  try {
    if (!player) {
      // Mixes with their music, and stays silent when the phone is on silent.
      const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
      if (session) session.type = "ambient"
      const ctx = new AudioContext({ latencyHint: "interactive" })
      player = { ctx, ...createMixer(ctx) }
      loadRecordings(ctx)
      // Music shouldn't follow them out of the app.
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) hush()
        else if (band) wakeSound()
      })
    }
    const { ctx, master } = player
    if (ctx.state !== "running") ctx.resume().catch(() => {})
    ease(master.gain, 1, ctx.currentTime, 0.03)
    restLater()
    strikeUp()
  } catch {
    // No Web Audio here.
  }
}

/** Slides to a level from wherever it is now, so it never clicks. */
function ease(param: AudioParam, to: number, at: number, time: number) {
  param.cancelScheduledValues(at)
  param.setTargetAtTime(to, at, time)
}

/** Quickly and quietly turns everything down, then lets the phone rest. */
function hush(): void {
  if (!player) return
  try {
    const { ctx, master } = player
    ease(master.gain, 0, ctx.currentTime, 0.03)
    clearTimeout(resting)
    resting = setTimeout(() => ctx.suspend().catch(() => {}), 220)
  } catch {
    // Already quiet.
  }
}

function restLater(): void {
  clearTimeout(resting)
  if (!band) resting = setTimeout(hush, IDLE)
}

function loadRecordings(ctx: AudioContext): void {
  for (const [name, url] of Object.entries(RECORDINGS) as [SoundName | "music", string][]) {
    fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error("missing"))))
      .then((data) => ctx.decodeAudioData(data))
      .then((buffer) => recordings.set(name, buffer))
      // the synthesized one is still there
      .catch(() => {})
  }
}

export function playSound(name: SoundName, options: SoundOptions = {}): void {
  if (!player || !soundOn()) return
  const { ctx, effects, music, master } = player
  const asked = performance.now()
  restLater()
  ctx
    .resume()
    .then(() => {
      if (performance.now() - asked > TOO_LATE || document.hidden) return
      ease(master.gain, 1, ctx.currentTime, 0.01)
      const at = ctx.currentTime + 0.01
      const recording = recordings.get(name)
      if (recording) {
        const source = ctx.createBufferSource()
        source.buffer = recording
        if (name === "tap" || name === "pill" || name === "card") source.playbackRate.value = 2 ** ((noteFor(options.step) - LADDER[2]) / 12)
        source.connect(effects)
        source.start(at)
      } else {
        RECIPES[name](ctx, effects, at, options)
      }
      const room = STINGERS[name]
      if (band && room) {
        ease(music.gain, 0.4, at, 0.12)
        music.gain.setTargetAtTime(1, at + room, 0.9)
      }
    })
    .catch(() => {})
}

let wantsMusic = false
let band: Band | null = null

/** Fades the onboarding music in, now or as soon as the browser allows it. */
export function startMusic(): void {
  wantsMusic = true
  strikeUp()
}

function strikeUp(): void {
  if (!wantsMusic || band || !player || !soundOn()) return
  const { ctx, music } = player
  ctx
    .resume()
    .then(() => {
      if (!wantsMusic || band || !soundOn() || document.hidden) return
      band = startBand(ctx, music, recordings.get("music"))
      restLater()
    })
    .catch(() => {})
}

/** Fades it out over about `seconds`. */
export function stopMusic(seconds = 4): void {
  wantsMusic = false
  try {
    band?.stop(seconds, restLater)
  } catch {
    // It had already stopped.
  }
  band = null
}

/** A light tap from phones that can (Android; iPhones don't allow it on the web). Follows the same switch. */
export function buzz(pattern: number | number[]): void {
  if (!soundOn()) return
  try {
    navigator.vibrate?.(pattern)
  } catch {
    // Not here.
  }
}
