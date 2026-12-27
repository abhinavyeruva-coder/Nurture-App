// Small sounds made on the spot with Web Audio, so there are no files to load.
// They only ever follow a tap, and nothing here can throw: a phone that won't
// play a sound just stays quiet.
// Relative imports only: tests load this file directly.

const STORAGE_KEY = "nurture_sound"
/** Sounds asked for before the browser allowed any are dropped if they'd come this late (ms). */
const TOO_LATE = 400
/** Lets the phone switch its audio off once things go quiet (ms). */
const IDLE = 20_000

/** On until they turn it off. Kept per device, not with the plant. */
export function soundOn(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off"
  } catch {
    return true
  }
}

export function setSoundOn(on: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, on ? "on" : "off")
  } catch {
    // No storage, so it goes back to the default next time.
  }
}

interface Player {
  ctx: AudioContext
  out: AudioNode
}
let player: Player | null = null
let idle: ReturnType<typeof setTimeout> | undefined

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
      player = { ctx, out: room(ctx) }
    }
    const { ctx } = player
    if (ctx.state !== "running") ctx.resume().catch(() => {})
    restLater(ctx)
  } catch {
    // No Web Audio here.
  }
}

function restLater(ctx: AudioContext): void {
  clearTimeout(idle)
  idle = setTimeout(() => ctx.suspend().catch(() => {}), IDLE)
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

function play(sound: (ctx: BaseAudioContext, out: AudioNode, at: number) => void): void {
  if (!player || !soundOn()) return
  const { ctx, out } = player
  const asked = performance.now()
  restLater(ctx)
  ctx
    .resume()
    .then(() => {
      if (performance.now() - asked < TOO_LATE && !document.hidden) sound(ctx, out, ctx.currentTime + 0.01)
    })
    .catch(() => {})
}

/** Water landing in the pot. `delays` is when each drop lands, in seconds; the first is the loudest. */
export const playWater = (delays: number[] = [0]) => play((ctx, out, at) => water(ctx, out, at, delays))
/** Leaves brushing past each other. An awake plant also hums one low note. */
export const playRustle = (awake: boolean) =>
  play((ctx, out, at) => {
    rustle(ctx, out, at)
    if (awake) note(ctx, out, at + 0.05, NOTES[Math.floor(Math.random() * NOTES.length)], 0.03)
  })
/** Rising notes over a warm chord, for a new stage. */
export const playChime = () => play(chime)
/** Under every button. Meant to be felt more than heard. */
export const playTick = () => play(tick)
/** A highlight gliding to another choice: a knuckle on wood, and a leaf brushing by. */
export const playPill = () => play(pill)
/** Turning a card, like a breeze through paper. `way` is 1 going forward and -1 going back. */
export const playBreeze = (way: 1 | -1) => play((ctx, out, at) => breeze(ctx, out, at, way))
/** The seed landing in the pot, then a warm note as the soil closes over it. */
export const playPlanting = () => play(planting)
/** Roots reaching down after a No: a low, warm hum with a little light in it. */
export const playRoots = () => play(roots)

/** A pentatonic scale, so any two notes sit well together. */
const NOTES = [392, 440, 523.25, 587.33]

export function water(ctx: BaseAudioContext, out: AudioNode, at: number, delays: number[] = [0]) {
  delays.forEach((delay, i) => {
    const t = at + delay
    const pitch = [470, 560, 420, 610, 510][i % 5]
    const loud = i === 0 ? 0.13 : 0.05
    // a drop's little bubble rings higher as it closes
    const bubble = tone(ctx, out, t, loud, 0.006, 0.24)
    bubble.frequency.setValueAtTime(pitch * 0.75, t)
    bubble.frequency.exponentialRampToValueAtTime(pitch * 1.5, t + 0.08)
    // and the warm plop underneath
    const body = tone(ctx, out, t, loud * 0.7, 0.008, 0.16)
    body.frequency.setValueAtTime(pitch * 0.5, t)
    body.frequency.exponentialRampToValueAtTime(pitch * 0.36, t + 0.14)
  })
}

export function rustle(ctx: BaseAudioContext, out: AudioNode, at: number) {
  const noise = hiss(ctx, 0.6, () => 1)
  for (let i = 0; i < 8; i++) {
    const t = at + i * 0.038 + Math.random() * 0.03
    const length = 0.07 + Math.random() * 0.07
    const source = ctx.createBufferSource()
    source.buffer = noise
    const band = ctx.createBiquadFilter()
    band.type = "bandpass"
    band.frequency.value = 900 + Math.random() * 1700
    band.Q.value = 0.8
    source.connect(band).connect(swell(ctx, out, t, 0.05 * (1 - i / 11), 0.02, length))
    source.start(t, Math.random() * 0.4, length + 0.05)
  }
}

export function chime(ctx: BaseAudioContext, out: AudioNode, at: number) {
  for (const pitch of [196, 261.63, 329.63]) tone(ctx, out, at, 0.014, 0.35, 2.2).frequency.value = pitch
  ;[392, 523.25, 659.25, 783.99].forEach((pitch, i) => note(ctx, out, at + [0, 0.13, 0.29, 0.5][i], pitch, 0.05 - i * 0.004))
}

export function tick(ctx: BaseAudioContext, out: AudioNode, at: number) {
  slide(tone(ctx, out, at, 0.032, 0.002, 0.04), at, 780, 520, 0.03)
}

export function pill(ctx: BaseAudioContext, out: AudioNode, at: number) {
  slide(tone(ctx, out, at, 0.05, 0.003, 0.075), at, 410, 300, 0.05)
  tone(ctx, out, at, 0.012, 0.002, 0.03).frequency.value = 1130
  air(ctx, out, at + 0.02, { loud: 0.03, attack: 0.07, length: 0.24, from: 1500, to: 2300 })
}

export function breeze(ctx: BaseAudioContext, out: AudioNode, at: number, way: 1 | -1) {
  const pan = ctx.createStereoPanner()
  // passes from one ear to the other, the way the card went
  pan.pan.setValueAtTime(0.45 * way, at)
  pan.pan.linearRampToValueAtTime(-0.45 * way, at + 0.4)
  pan.connect(out)
  air(ctx, pan, at, { loud: 0.085, attack: 0.15, length: 0.46, from: 520, to: 1250 })
}

export function planting(ctx: BaseAudioContext, out: AudioNode, at: number) {
  // the low part gives it weight; the higher one is what a phone's speaker can play
  slide(tone(ctx, out, at, 0.17, 0.005, 0.24), at, 165, 78, 0.16)
  slide(tone(ctx, out, at, 0.09, 0.004, 0.13), at, 330, 190, 0.1)
  air(ctx, out, at, { loud: 0.09, attack: 0.008, length: 0.16, from: 620, to: 340 })
  note(ctx, out, at + 0.5, 392, 0.045)
  note(ctx, out, at + 0.64, 587.33, 0.028)
}

export function roots(ctx: BaseAudioContext, out: AudioNode, at: number) {
  // two notes a hair apart, so it slowly breathes
  for (const [pitch, loud] of [[196, 0.04], [197.1, 0.032], [293.66, 0.026], [392, 0.014]]) tone(ctx, out, at, loud, 0.7, 2.9).frequency.value = pitch
  ;[587.33, 783.99, 880].forEach((pitch, i) => tone(ctx, out, at + 0.55 + i * 0.32, 0.0075, 0.22, 1.3).frequency.setValueAtTime(pitch, at))
}

function slide(osc: OscillatorNode, at: number, from: number, to: number, time: number) {
  osc.frequency.setValueAtTime(from, at)
  osc.frequency.exponentialRampToValueAtTime(to, at + time)
}

/** A breath of filtered noise that drifts from one pitch to another. */
function air(ctx: BaseAudioContext, out: AudioNode, at: number, { loud, attack, length, from, to }: { loud: number; attack: number; length: number; from: number; to: number }) {
  const source = ctx.createBufferSource()
  source.buffer = hiss(ctx, length + 0.1, () => 1)
  const band = ctx.createBiquadFilter()
  band.type = "bandpass"
  band.Q.value = 0.7
  band.frequency.setValueAtTime(from, at)
  band.frequency.exponentialRampToValueAtTime(to, at + length * 0.7)
  source.connect(band).connect(swell(ctx, out, at, loud, attack, length))
  source.start(at)
}

/** Something like a wooden thumb piano. */
function note(ctx: BaseAudioContext, out: AudioNode, at: number, pitch: number, loud: number) {
  for (const [partial, share, length] of [
    [1, 1, 1.3],
    [2, 0.16, 0.6],
    [5.4, 0.05, 0.09],
  ]) {
    tone(ctx, out, at, loud * share, 0.006, length).frequency.value = pitch * partial
  }
}

/** One sine wave that swells and fades. Its pitch is up to the caller. */
function tone(ctx: BaseAudioContext, out: AudioNode, at: number, loud: number, attack: number, length: number): OscillatorNode {
  const osc = ctx.createOscillator()
  osc.connect(swell(ctx, out, at, loud, attack, length))
  osc.start(at)
  osc.stop(at + length + 0.05)
  return osc
}

/** Never starts or stops dead, which is what makes a click. */
function swell(ctx: BaseAudioContext, out: AudioNode, at: number, loud: number, attack: number, length: number): GainNode {
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(loud, at + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  gain.gain.linearRampToValueAtTime(0, at + length + 0.03)
  gain.connect(out)
  return gain
}

function hiss(ctx: BaseAudioContext, seconds: number, shape: (t: number) => number): AudioBuffer {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * shape(i / data.length)
  return buffer
}

/** Softens the highs and adds a little air, so nothing sounds like a beep. */
export function room(ctx: BaseAudioContext): AudioNode {
  const warm = ctx.createBiquadFilter()
  warm.type = "lowpass"
  warm.frequency.value = 3200
  const air = ctx.createConvolver()
  air.buffer = hiss(ctx, 0.9, (t) => (1 - t) ** 3)
  const wet = ctx.createGain()
  wet.gain.value = 0.22
  warm.connect(ctx.destination)
  warm.connect(air).connect(wet).connect(ctx.destination)
  return warm
}
