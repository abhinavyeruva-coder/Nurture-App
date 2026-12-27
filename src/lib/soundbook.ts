// Every sound effect, written as a few notes. They all stay in C major, like
// the onboarding music, so any two of them sit well together.
// Relative imports only: tests load this file directly.
import { across, air, cello, droplet, flick, glass, kalimba, leaves, marimba, pluck, rhodes, thud, wood } from "./instruments"
import type { PlantType } from "./profile"

export type SoundName = "tap" | "back" | "flick" | "open" | "card" | "water" | "roots" | "bloom" | "planting" | "plant" | "reveal"
/** Everything a recording can replace: the effects, and the two that play for as long as they're needed. */
export type RecordingName = SoundName | "music" | "thinking"

/**
 * To use a studio recording instead, put the file in `public/sounds/` and add a
 * line here, e.g. `bloom: "/sounds/bloom.mp3"`. The notes below stay as the
 * backup until it has loaded. A recording of "tap", "flick", "open" or "card"
 * should be a C (MIDI 72); it's sped up or slowed down to reach the other notes.
 * "music" and "thinking" should loop cleanly.
 */
export const RECORDINGS: Partial<Record<RecordingName, string>> = {}

export interface SoundOptions {
  /** how far up the ladder to play, so steps can climb. Only for tap, flick, open and card */
  step?: number
  /** for card: 1 going forward, -1 going back */
  way?: 1 | -1
  /** for water: when each drop lands, in seconds; the first is the loudest */
  drops?: number[]
  /** for water: leaves out the chord when another sound is about to answer it */
  plain?: boolean
  /** for plant: which one. Left out for a seed, which looks the same for everyone */
  species?: PlantType
  /** for plant: how deep the roots go, from 0 to 1 */
  depth?: number
  /** for plant: a resting one only rustles */
  resting?: boolean
  /** a small change of pitch from `nextTake`, so no two taps match */
  bend?: number
}

/** The ladder steps climb: C major pentatonic from the G above middle C. */
export const LADDER = [67, 69, 72, 74, 76, 79, 81, 84]
/** Where an ordinary tap sits, below all of the climbing ones. */
const RESTING_NOTE = 64
export const noteFor = (step: number | undefined) => (step === undefined ? RESTING_NOTE : LADDER[Math.min(LADDER.length - 1, Math.max(0, step))])

const lastPick = new Map<string, number>()
/** Picks one of `count`, never the same one twice running. */
export function another(what: string, count: number, random = Math.random): number {
  const last = lastPick.get(what)
  const pick = last === undefined ? Math.floor(random() * count) : (last + 1 + Math.floor(random() * (count - 1))) % count
  lastPick.set(what, pick)
  return pick
}

export interface Take {
  bend: number
  force: number
  /** where its top end is cut off, in Hz */
  bright: number
}
/** The same knock played by hand six times: 3-5% higher or lower, and never as hard or as bright. */
const TAKES: Take[] = [
  { bend: 0.955, force: 1.06, bright: 3300 },
  { bend: 1.034, force: 0.9, bright: 4700 },
  { bend: 0.968, force: 0.86, bright: 2700 },
  { bend: 1.05, force: 0.95, bright: 3900 },
  { bend: 0.951, force: 0.93, bright: 5200 },
  { bend: 1.042, force: 1.08, bright: 3000 },
]
/** The sounds heard often enough to wear thin. */
const VARIED = new Set<SoundName>(["tap", "back", "flick", "open", "card", "plant"])
export function nextTake(name: SoundName, random = Math.random): Take | null {
  if (!VARIED.has(name)) return null
  const take = TAKES[another(name, TAKES.length, random)]
  return { ...take, force: take.force * (0.96 + random() * 0.08) }
}
/**
 * 5% is nearly a semitone, so only the knock bends that far. Notes move an
 * eighth as much: enough to feel alive, too little to sound out of tune.
 */
export const lean = (bend = 1) => ({ knock: 12 * Math.log2(bend), tune: 1.5 * Math.log2(bend) })

type Recipe = (ctx: BaseAudioContext, out: AudioNode, at: number, options: SoundOptions) => void

const PLANT_NOTES: Record<PlantType | "seed", number[]> = {
  seed: [64, 67, 69],
  succulent: [60, 62, 64, 67],
  herb: [81, 84, 86, 88],
  flower: [79, 81, 84, 76],
  sapling: [60, 64, 67, 69],
}

export const RECIPES: Record<SoundName, Recipe> = {
  /** Under every main button: warm and grounded. Felt more than heard, except when it's climbing. */
  tap(ctx, out, at, { step, bend }) {
    const note = noteFor(step)
    const { knock, tune } = lean(bend)
    wood(ctx, out, at, note + knock, 0.05)
    marimba(ctx, out, at, note + tune, step === undefined ? 0.032 : 0.052)
  },

  /** Going back or closing: a muted string, a little lower and softer than a tap. */
  back(ctx, out, at, { bend }) {
    const { knock, tune } = lean(bend)
    pluck(ctx, out, at, 60 + tune, 0.042)
    wood(ctx, out, at, 55 + knock, 0.018)
  },

  /** Chips, switches and arrows: one thumb piano tine, barely touched. */
  flick(ctx, out, at, { step = 5, bend }) {
    const { knock, tune } = lean(bend)
    flick(ctx, out, at, noteFor(step) + tune, 0.036)
    wood(ctx, out, at, 79 + knock, 0.01)
  },

  /** Opening the Growth Log or the greenhouse: a page lifting, and light on glass. */
  open(ctx, out, at, { step = 2, bend }) {
    const { tune } = lean(bend)
    air(ctx, out, at, { loud: 0.03, attack: 0.15, seconds: 0.42, from: 700, to: 2100 })
    glass(ctx, out, at + 0.05, noteFor(step) + tune, 0.019, 1)
    glass(ctx, out, at + 0.13, noteFor(step) + 7 + tune, 0.013, 1.2)
  },

  /** Turning a card: a breath through paper that lands on the next note up, or back down. */
  card(ctx, out, at, { step = 0, way = 1, bend }) {
    const { knock, tune } = lean(bend)
    const side = across(ctx, out, at, 0.4, way)
    air(ctx, side, at, { loud: 0.055, attack: 0.13, seconds: 0.42, from: 520, to: 1250 })
    wood(ctx, side, at, noteFor(step) + knock, 0.03)
    marimba(ctx, side, at + 0.03, noteFor(step) + tune, 0.055)
    kalimba(ctx, side, at + 0.03, noteFor(step) + tune, 0.022)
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

  /** The reply arriving: the breeze settles into one warm chord. */
  reveal(ctx, out, at) {
    ;[48, 55, 64, 71, 74].forEach((note, i) => rhodes(ctx, out, at + i * 0.045, note, 0.021, 3.8))
    kalimba(ctx, out, at + 0.3, 79, 0.018)
  },

  /** A plant under a finger, each kind with its own voice. Deeper roots ring longer underneath. */
  plant(ctx, out, at, { species, depth = 0, resting = false, bend }) {
    const { knock, tune } = lean(bend)
    if (resting) {
      leaves(ctx, out, at, 0.04)
      return
    }
    const voice = species ?? "seed"
    const notes = PLANT_NOTES[voice]
    const note = notes[another(`plant-${voice}`, notes.length)]
    if (voice === "succulent") {
      // thick, full leaves
      thud(ctx, out, at, 0.035)
      marimba(ctx, out, at, note + tune, 0.085)
      leaves(ctx, out, at + 0.02, 0.012, 4)
    } else if (voice === "herb") {
      leaves(ctx, out, at, 0.055, 11, 1.5)
      flick(ctx, out, at + 0.04, note + tune, 0.02)
    } else if (voice === "flower") {
      kalimba(ctx, out, at, note + tune, 0.042)
      kalimba(ctx, out, at + 0.09, note + 7 + tune, 0.02)
      leaves(ctx, out, at, 0.014, 5)
    } else if (voice === "sapling") {
      wood(ctx, out, at, note + knock, 0.085)
      marimba(ctx, out, at, note + tune, 0.038)
      air(ctx, out, at + 0.05, { loud: 0.034, attack: 0.22, seconds: 0.85, from: 620, to: 1250 })
    } else {
      // a seed: a pat on the soil
      thud(ctx, out, at, 0.05)
      marimba(ctx, out, at + 0.02, note + tune, 0.04)
    }
    if (depth > 0) {
      // C and G fit under every note above
      rhodes(ctx, out, at + 0.03, 48, 0.026 * depth, 0.9 + 1.5 * depth)
      rhodes(ctx, out, at + 0.05, 55, 0.02 * depth, 0.9 + 1.5 * depth)
    }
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
