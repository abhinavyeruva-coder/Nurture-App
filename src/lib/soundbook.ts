// Every sound effect, written as a few notes. They all stay in C major, like
// the onboarding music, so any two of them sit well together.
// Relative imports only: tests load this file directly.
import { across, air, cello, droplet, kalimba, leaves, marimba, rhodes, thud, wood } from "./instruments"

export type SoundName = "tap" | "pill" | "card" | "water" | "roots" | "bloom" | "planting" | "rustle"

/**
 * To use a studio recording instead, put the file in `public/sounds/` and add a
 * line here, e.g. `bloom: "/sounds/bloom.mp3"`. The notes below stay as the
 * backup until it has loaded. A recording of "tap", "pill" or "card" should be
 * a C (MIDI 72); it's sped up or slowed down to reach the other notes.
 */
export const RECORDINGS: Partial<Record<SoundName | "music", string>> = {}

export interface SoundOptions {
  /** how far up the ladder to play, so steps can climb. Only for tap, pill and card */
  step?: number
  /** for card: 1 going forward, -1 going back */
  way?: 1 | -1
  /** for water: when each drop lands, in seconds; the first is the loudest */
  drops?: number[]
  /** for water: leaves out the chord when another sound is about to answer it */
  plain?: boolean
  /** for rustle: a resting plant only rustles */
  resting?: boolean
}

/** The ladder steps climb: C major pentatonic from the G above middle C. */
export const LADDER = [67, 69, 72, 74, 76, 79, 81, 84]
/** Where an ordinary tap sits, below all of the climbing ones. */
const RESTING_NOTE = 64
export const noteFor = (step: number | undefined) => (step === undefined ? RESTING_NOTE : LADDER[Math.min(LADDER.length - 1, Math.max(0, step))])

type Recipe = (ctx: BaseAudioContext, out: AudioNode, at: number, options: SoundOptions) => void

export const RECIPES: Record<SoundName, Recipe> = {
  /** Under every button. Meant to be felt more than heard, except when it's climbing. */
  tap(ctx, out, at, { step }) {
    const note = noteFor(step)
    wood(ctx, out, at, note, 0.045)
    marimba(ctx, out, at, note, step === undefined ? 0.02 : 0.05)
  },

  /** A highlight gliding to another choice: a soft two-note hop, and a leaf brushing by. */
  pill(ctx, out, at, { step = 3 }) {
    wood(ctx, out, at, noteFor(step), 0.03)
    marimba(ctx, out, at, noteFor(step), 0.032)
    marimba(ctx, out, at + 0.07, noteFor(step + 2), 0.042)
    air(ctx, out, at + 0.02, { loud: 0.022, attack: 0.07, seconds: 0.24, from: 1500, to: 2300 })
  },

  /** Turning a card: a breath through paper that lands on the next note up, or back down. */
  card(ctx, out, at, { step = 0, way = 1 }) {
    const side = across(ctx, out, at, 0.4, way)
    air(ctx, side, at, { loud: 0.055, attack: 0.13, seconds: 0.42, from: 520, to: 1250 })
    wood(ctx, side, at, noteFor(step), 0.03)
    marimba(ctx, side, at + 0.03, noteFor(step), 0.055)
    kalimba(ctx, side, at + 0.03, noteFor(step), 0.022)
  },

  /** Drops landing, answered by three rising notes over a warm chord. */
  water(ctx, out, at, { drops = [0], plain = false }) {
    const pitches = [72, 76, 69, 79, 74]
    drops.forEach((delay, i) => droplet(ctx, out, at + delay, pitches[i % pitches.length], i === 0 ? 0.15 : 0.05))
    if (plain) return
    ;[72, 76, 79].forEach((note, i) => {
      const t = at + 0.24 + i * 0.15
      kalimba(ctx, out, t, note, 0.07 + i * 0.012)
      marimba(ctx, out, t, note - 12, 0.05)
    })
    ;[48, 55, 64, 67].forEach((note, i) => rhodes(ctx, out, at + 0.52 + i * 0.025, note, 0.03, 3))
  },

  /** Reaching down after a No: two low notes that come home. It rises, so it never sounds like a mistake. */
  roots(ctx, out, at) {
    cello(ctx, out, at, 43, 0.05, 1.5)
    cello(ctx, out, at, 55, 0.05, 1.5)
    marimba(ctx, out, at + 0.04, 55, 0.075)
    cello(ctx, out, at + 1.02, 48, 0.055, 3)
    cello(ctx, out, at + 1.02, 60, 0.05, 3)
    marimba(ctx, out, at + 1.06, 60, 0.08)
    ;[64, 67, 72].forEach((note, i) => rhodes(ctx, out, at + 1.1 + i * 0.05, note, 0.028, 3.2))
  },

  /** A new stage: a chord unrolling faster and faster until it opens at the top. */
  bloom(ctx, out, at) {
    arpeggio(ctx, out, at, [60, 64, 67, 71, 72, 76, 79, 84], 0.062)
    ;[48, 55, 64, 71, 74].forEach((note, i) => rhodes(ctx, out, at + 0.62 + i * 0.03, note, 0.034, 4.2))
    kalimba(ctx, out, at + 1.18, 88, 0.026)
    kalimba(ctx, out, at + 1.36, 91, 0.02)
    leaves(ctx, out, at + 0.6, 0.014, 10)
  },

  /** The seed landing, then a smaller bloom as the soil closes over it. */
  planting(ctx, out, at) {
    thud(ctx, out, at, 0.17)
    arpeggio(ctx, out, at + 0.34, [60, 67, 72, 76, 79], 0.052)
    ;[48, 55, 64, 67].forEach((note, i) => rhodes(ctx, out, at + 0.82 + i * 0.03, note, 0.032, 4))
    kalimba(ctx, out, at + 1.28, 84, 0.024)
  },

  /** Leaves moving under a finger. An awake plant hums one note back. */
  rustle(ctx, out, at, { resting = false }) {
    leaves(ctx, out, at, 0.045)
    if (!resting) kalimba(ctx, out, at + 0.05, LADDER[Math.floor(Math.random() * 6)], 0.036)
  },
}

/** Notes that start apart and gather speed, each a touch louder than the last. */
function arpeggio(ctx: BaseAudioContext, out: AudioNode, at: number, notes: number[], loud: number) {
  let t = at
  let gap = 0.135
  notes.forEach((note, i) => {
    const level = loud * (0.72 + (0.28 * i) / (notes.length - 1))
    kalimba(ctx, out, t, note, level)
    marimba(ctx, out, t, note, level * 0.55)
    t += gap
    gap *= 0.9
  })
}
