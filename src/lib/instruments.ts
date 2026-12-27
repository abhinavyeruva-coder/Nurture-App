// The instruments, built from Web Audio so there's nothing to download. Each
// plays one note into `out` at time `at` and cleans up after itself. Notes are
// MIDI numbers (60 is middle C). Nothing here starts or stops dead, which is
// what makes a click.
// Relative imports only: tests load this file directly.

export const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)

/** Struck wood and metal: a few pure tones that fade at their own speeds, the high ones first. */
type Partial = [ratio: number, share: number, seconds: number]
const MARIMBA: Partial[] = [[1, 1, 0.62], [3.93, 0.17, 0.15], [9.2, 0.045, 0.045]]
const KALIMBA: Partial[] = [[1, 0.8, 1.7], [1.0035, 0.32, 1.4], [2, 0.2, 0.8], [5.42, 0.07, 0.16], [8.9, 0.02, 0.06]]
const WOOD: Partial[] = [[1, 1, 0.11], [2.71, 0.2, 0.045], [5.2, 0.05, 0.02]]
const FLICK: Partial[] = [[1, 0.8, 0.3], [2, 0.24, 0.16], [5.42, 0.12, 0.05]]
// the upper tones are what a phone's speaker can play
const PLUCK: Partial[] = [[1, 1, 0.2], [2, 0.42, 0.12], [3, 0.16, 0.07]]

function strike(ctx: BaseAudioContext, out: AudioNode, at: number, note: number, loud: number, partials: Partial[], attack: number) {
  const pitch = hz(note)
  // longer bars ring longer
  const ring = (440 / pitch) ** 0.4
  for (const [ratio, share, seconds] of partials) {
    if (pitch * ratio > 9000) continue
    tone(ctx, out, at, pitch * ratio, loud * share, attack, attack + seconds * ring)
  }
}

/** Round and woody. */
export const marimba = (ctx: BaseAudioContext, out: AudioNode, at: number, note: number, loud: number) =>
  strike(ctx, out, at, note, loud, MARIMBA, 0.004)

/** A thumb piano: two tines a hair apart, so it shimmers. */
export const kalimba = (ctx: BaseAudioContext, out: AudioNode, at: number, note: number, loud: number) =>
  strike(ctx, out, at, note, loud, KALIMBA, 0.005)

/** A knuckle on a wooden box. Short enough to sit under a tap. */
export const wood = (ctx: BaseAudioContext, out: AudioNode, at: number, note: number, loud: number) =>
  strike(ctx, out, at, note, loud, WOOD, 0.003)

/** A thumb piano's tine, barely touched. */
export const flick = (ctx: BaseAudioContext, out: AudioNode, at: number, note: number, loud: number) =>
  strike(ctx, out, at, note, loud, FLICK, 0.003)

/** A string stopped with the palm: soft, and gone at once. */
export const pluck = (ctx: BaseAudioContext, out: AudioNode, at: number, note: number, loud: number) =>
  strike(ctx, out, at, note, loud, PLUCK, 0.007)

/** A finger round the rim of a glass. It swells instead of being struck. */
export function glass(ctx: BaseAudioContext, out: AudioNode, at: number, note: number, loud: number, seconds: number) {
  tone(ctx, out, at, hz(note), loud, seconds * 0.28, seconds)
  tone(ctx, out, at, hz(note) * 2.003, loud * 0.22, seconds * 0.2, seconds * 0.7)
}

/** An electric piano: one tone bends another, brightly at first and then hardly at all. */
export function rhodes(ctx: BaseAudioContext, out: AudioNode, at: number, note: number, loud: number, seconds = 4.5) {
  const pitch = hz(note)
  const env = swell(ctx, out, at, loud, 0.014, seconds)
  const body = ctx.createOscillator()
  body.frequency.value = pitch
  body.connect(env)
  const tine = ctx.createOscillator()
  tine.frequency.value = pitch
  const bark = ctx.createGain()
  bark.gain.setValueAtTime(pitch * 0.95, at)
  bark.gain.exponentialRampToValueAtTime(pitch * 0.12, at + Math.min(1.4, seconds / 2))
  tine.connect(bark).connect(body.frequency)
  for (const osc of [body, tine]) run(osc, at, seconds)
}

/** A bowed string: two filtered saws, leaning in slowly, with vibrato that arrives late. */
export function cello(ctx: BaseAudioContext, out: AudioNode, at: number, note: number, loud: number, seconds: number) {
  const pitch = hz(note)
  const env = ctx.createGain()
  env.gain.setValueAtTime(0, at)
  env.gain.linearRampToValueAtTime(loud * 0.8, at + 0.16)
  env.gain.linearRampToValueAtTime(loud, at + seconds * 0.45)
  env.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
  env.gain.linearRampToValueAtTime(0, at + seconds + 0.03)
  const mute = ctx.createBiquadFilter()
  mute.type = "lowpass"
  mute.Q.value = 0.4
  mute.frequency.setValueAtTime(380, at)
  mute.frequency.linearRampToValueAtTime(1050, at + seconds * 0.4)
  mute.frequency.linearRampToValueAtTime(420, at + seconds)
  mute.connect(env).connect(out)
  const hand = ctx.createOscillator()
  hand.frequency.value = 4.8
  const depth = ctx.createGain()
  depth.gain.setValueAtTime(0, at)
  depth.gain.linearRampToValueAtTime(pitch * 0.0045, at + seconds * 0.6)
  hand.connect(depth)
  run(hand, at, seconds)
  for (const cents of [-4, 4]) {
    const string = ctx.createOscillator()
    string.type = "sawtooth"
    string.frequency.value = pitch * 2 ** (cents / 1200)
    depth.connect(string.frequency)
    string.connect(mute)
    run(string, at, seconds)
  }
}

/** One soft chord held underneath, for warmth. */
export function pad(ctx: BaseAudioContext, out: AudioNode, at: number, note: number, loud: number, seconds: number) {
  const env = ctx.createGain()
  env.gain.setValueAtTime(0, at)
  env.gain.linearRampToValueAtTime(loud, at + seconds * 0.4)
  env.gain.linearRampToValueAtTime(0, at + seconds)
  env.connect(out)
  for (const cents of [-5, 5]) {
    const osc = ctx.createOscillator()
    osc.type = "triangle"
    osc.frequency.value = hz(note) * 2 ** (cents / 1200)
    osc.connect(env)
    run(osc, at, seconds)
  }
}

/** Water: a bubble that rings higher as it closes, and the splash around it. */
export function droplet(ctx: BaseAudioContext, out: AudioNode, at: number, note: number, loud: number) {
  const pitch = hz(note)
  const bubble = tone(ctx, out, at, pitch * 0.72, loud, 0.005, 0.2)
  bubble.frequency.setValueAtTime(pitch * 0.72, at)
  bubble.frequency.exponentialRampToValueAtTime(pitch * 1.7, at + 0.075)
  const body = tone(ctx, out, at, pitch * 0.5, loud * 0.55, 0.007, 0.17)
  body.frequency.setValueAtTime(pitch * 0.5, at)
  body.frequency.exponentialRampToValueAtTime(pitch * 0.34, at + 0.14)
  air(ctx, out, at, { loud: loud * 0.2, attack: 0.004, seconds: 0.05, from: 3400, to: 2200 })
}

/** Something small and heavy landing in soil. */
export function thud(ctx: BaseAudioContext, out: AudioNode, at: number, loud: number) {
  // the low part gives it weight; the higher one is what a phone's speaker can play
  for (const [from, to, share, seconds] of [[165, 78, 1, 0.24], [330, 190, 0.5, 0.13]]) {
    const osc = tone(ctx, out, at, from, loud * share, 0.005, seconds)
    osc.frequency.setValueAtTime(from, at)
    osc.frequency.exponentialRampToValueAtTime(to, at + seconds * 0.7)
  }
  air(ctx, out, at, { loud: loud * 0.5, attack: 0.008, seconds: 0.16, from: 620, to: 340 })
}

/** Leaves brushing past each other. Small crisp leaves sound higher. */
export function leaves(ctx: BaseAudioContext, out: AudioNode, at: number, loud: number, count = 8, crisp = 1) {
  for (let i = 0; i < count; i++) {
    const pitch = (900 + Math.random() * 1700) * crisp
    const start = at + i * 0.038 + Math.random() * 0.03
    air(ctx, out, start, { loud: loud * (1 - i / (count * 1.4)), attack: 0.02, seconds: 0.08 + Math.random() * 0.07, from: pitch, to: pitch * 1.1 })
  }
}

/** A breath of filtered noise that drifts from one pitch to another. */
export function air(ctx: BaseAudioContext, out: AudioNode, at: number, { loud, attack, seconds, from, to }: { loud: number; attack: number; seconds: number; from: number; to: number }) {
  const source = ctx.createBufferSource()
  source.buffer = hiss(ctx)
  const band = ctx.createBiquadFilter()
  band.type = "bandpass"
  band.Q.value = 0.7
  band.frequency.setValueAtTime(from, at)
  band.frequency.exponentialRampToValueAtTime(to, at + seconds * 0.7)
  source.connect(band).connect(swell(ctx, out, at, loud, attack, seconds))
  source.start(at, Math.random() * 0.5, seconds + 0.05)
}

/** Wind going round and round for as long as it's needed. Returns what stops it. */
export function breeze(ctx: BaseAudioContext, out: AudioNode, loud: number): () => void {
  const band = ctx.createBiquadFilter()
  band.type = "bandpass"
  band.Q.value = 0.8
  band.frequency.value = 900
  const pan = ctx.createStereoPanner()
  const gust = ctx.createGain()
  gust.gain.value = loud
  band.connect(gust).connect(pan).connect(out)
  const sources: (OscillatorNode | AudioBufferSourceNode)[] = []
  // two copies at different speeds, so the loop never lines up with itself
  for (const speed of [1, 0.83]) {
    const source = ctx.createBufferSource()
    source.buffer = hiss(ctx)
    source.loop = true
    source.playbackRate.value = speed
    source.connect(band)
    sources.push(source)
  }
  // side to side, higher and lower, stronger and weaker, each at its own pace
  for (const [param, speed, reach] of [[pan.pan, 0.42, 0.55], [band.frequency, 0.31, 380], [gust.gain, 0.53, loud * 0.35]] as [AudioParam, number, number][]) {
    const turn = ctx.createOscillator()
    turn.frequency.value = speed
    const depth = ctx.createGain()
    depth.gain.value = reach
    turn.connect(depth).connect(param)
    sources.push(turn)
  }
  sources.forEach((source) => source.start())
  return () => sources.forEach((source) => source.stop())
}

/** Everything through it comes out a little louder or softer, and duller or brighter. */
export function shade(ctx: BaseAudioContext, out: AudioNode, force: number, bright: number): AudioNode {
  const tint = ctx.createBiquadFilter()
  tint.type = "lowpass"
  tint.Q.value = 0.4
  tint.frequency.value = bright
  const level = ctx.createGain()
  level.gain.value = force
  tint.connect(level).connect(out)
  return tint
}

/** Sends a sound from one ear to the other. `way` is 1 going forward and -1 going back. */
export function across(ctx: BaseAudioContext, out: AudioNode, at: number, seconds: number, way: 1 | -1): AudioNode {
  const pan = ctx.createStereoPanner()
  pan.pan.setValueAtTime(0.45 * way, at)
  pan.pan.linearRampToValueAtTime(-0.45 * way, at + seconds)
  pan.connect(out)
  return pan
}

/** One sine wave that swells and fades. */
function tone(ctx: BaseAudioContext, out: AudioNode, at: number, pitch: number, loud: number, attack: number, seconds: number): OscillatorNode {
  const osc = ctx.createOscillator()
  osc.frequency.value = pitch
  osc.connect(swell(ctx, out, at, loud, attack, seconds))
  run(osc, at, seconds)
  return osc
}

function run(osc: OscillatorNode, at: number, seconds: number) {
  osc.start(at)
  osc.stop(at + seconds + 0.05)
}

function swell(ctx: BaseAudioContext, out: AudioNode, at: number, loud: number, attack: number, seconds: number): GainNode {
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(loud, at + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
  gain.gain.linearRampToValueAtTime(0, at + seconds + 0.03)
  gain.connect(out)
  return gain
}

/** One second of noise, made once and shared. */
const noise = new WeakMap<BaseAudioContext, AudioBuffer>()
function hiss(ctx: BaseAudioContext): AudioBuffer {
  let buffer = noise.get(ctx)
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    noise.set(ctx, buffer)
  }
  return buffer
}

export interface Mixer {
  effects: GainNode
  music: GainNode
  /** everything, for muting */
  master: GainNode
}

/** Where every sound ends up: a small warm wooden room, then a limiter so nothing can clip. */
export function createMixer(ctx: BaseAudioContext): Mixer {
  const warm = ctx.createBiquadFilter()
  warm.type = "lowpass"
  warm.frequency.value = 4600
  warm.Q.value = 0.3
  const effects = ctx.createGain()
  const music = ctx.createGain()
  effects.connect(warm)
  music.connect(warm)

  const master = ctx.createGain()
  const room = ctx.createConvolver()
  room.buffer = reflections(ctx, 1.9)
  const wet = ctx.createGain()
  wet.gain.value = 0.34
  warm.connect(master)
  warm.connect(room).connect(wet).connect(master)

  // Leaves quiet sounds exactly as they are and rounds off anything too loud.
  // The curve covers -2 to 2, so the level is halved on the way in.
  const half = ctx.createGain()
  half.gain.value = 0.5
  const limit = ctx.createWaveShaper()
  limit.curve = Float32Array.from({ length: 4097 }, (_, i) => softLimit((i / 4096) * 4 - 2))
  master.connect(half).connect(limit).connect(ctx.destination)
  return { effects, music, master }
}

export function softLimit(x: number): number {
  const size = Math.abs(x)
  return size <= 0.7 ? x : Math.sign(x) * (0.7 + 0.25 * Math.tanh((size - 0.7) / 0.25))
}

/** The sound of the room: each side a little different, and duller as it fades, the way wood is. */
function reflections(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const length = Math.ceil(ctx.sampleRate * seconds)
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate)
  for (let side = 0; side < 2; side++) {
    const data = buffer.getChannelData(side)
    let last = 0
    for (let i = 0; i < length; i++) {
      const t = i / length
      last += (Math.random() * 2 - 1 - last) * (0.62 - 0.5 * t)
      // fades in over the first moments too, so it never slaps back
      data[i] = last * (1 - t) ** 3.2 * Math.min(1, i / (ctx.sampleRate * 0.012))
    }
  }
  return buffer
}
