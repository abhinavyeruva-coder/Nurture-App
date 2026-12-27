import assert from "node:assert/strict"
import { test } from "node:test"
import { softLimit } from "../src/lib/instruments.ts"
import { BAR, MUSIC_LEVEL, TYPING_LEVEL, WARMTH, newTune, nextBar, startBand } from "../src/lib/music.ts"
import { RECIPES, RECORDINGS, another, lean, nextTake, noteFor, type SoundName, type SoundOptions } from "../src/lib/soundbook.ts"
import { SHIMMER, startSwirl } from "../src/lib/thinking.ts"

// The module switches audio off after a while; don't keep the tests waiting for that.
const realTimeout = globalThis.setTimeout
globalThis.setTimeout = ((run: () => void, ms?: number) => {
  const timer = realTimeout(run, ms)
  return (ms ?? 0) > 1000 ? timer.unref() : timer
}) as typeof setTimeout

// The music keeps a timer going while it plays; don't keep the tests alive for it.
const realInterval = globalThis.setInterval
globalThis.setInterval = ((run: () => void, ms?: number) => realInterval(run, ms).unref()) as typeof setInterval

/** A browser that counts what it's asked to play. Each case loads its own copy of the module. */
function browser({ state = "running", saved = null as string | null, broken = false, blocked = false, locked = false } = {}) {
  const log = { contexts: 0, started: 0, resumed: 0, suspended: 0, buffers: 0 }
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} })
  const node = () => ({ gain: param(), frequency: param(), Q: param(), pan: param(), playbackRate: param(), connect: (n: unknown) => n, disconnect() {}, start: () => log.started++, stop() {} })
  const lock = { open: () => {} }
  const listeners: (() => void)[] = []
  class FakeContext {
    state = state
    sampleRate = 8000
    currentTime = 0
    destination = {}
    constructor() {
      if (broken) throw new Error("no audio device")
      log.contexts++
    }
    resume() {
      log.resumed++
      // iPhones leave it hanging until a tap they're happy with
      if (locked) return new Promise<void>((open) => (lock.open = open))
      if (blocked) return Promise.reject(new Error("not allowed"))
      this.state = "running"
      return Promise.resolve()
    }
    suspend = () => {
      log.suspended++
      this.state = "suspended"
      return Promise.resolve()
    }
    createOscillator = node
    createGain = node
    createBiquadFilter = node
    createConvolver = node
    createStereoPanner = node
    createWaveShaper = node
    createBufferSource = () => {
      log.buffers++
      return node()
    }
    createBuffer = (_: number, length: number) => ({ getChannelData: () => new Float32Array(length) })
    decodeAudioData = () => Promise.resolve({})
  }
  const store = new Map<string, string>(saved === null ? [] : [["nurture_sound", saved]])
  const page = { hidden: false, addEventListener: (_: string, run: () => void) => listeners.push(run) }
  Object.assign(globalThis, {
    AudioContext: FakeContext,
    document: page,
    localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) },
  })
  const show = (visible: boolean) => {
    page.hidden = !visible
    listeners.forEach((run) => run())
  }
  return { log, lock, show }
}
let copy = 0
const load = () => import(`../src/lib/sound.ts?copy=${copy++}`) as Promise<typeof import("../src/lib/sound.ts")>
const settle = (ms = 5) => new Promise((r) => setTimeout(r, ms))
const NAMES = Object.keys(RECIPES) as SoundName[]

test("sound is on by default, and turning it off is remembered and announced", async () => {
  browser()
  const sound = await load()
  let told = 0
  const forget = sound.onSoundChange(() => told++)
  assert.equal(sound.soundOn(), true)
  sound.setSoundOn(false)
  assert.equal(sound.soundOn(), false)
  forget()
  sound.setSoundOn(true)
  assert.equal(told, 1)
})

test("nothing plays until a tap has woken the audio", async () => {
  const { log } = browser()
  const sound = await load()
  NAMES.forEach((name) => sound.playSound(name))
  sound.startMusic()
  await settle()
  assert.equal(log.contexts, 0)
  assert.equal(log.started, 0)
})

test("after a tap, every sound plays through one shared context", async () => {
  for (const name of NAMES) {
    const { log } = browser({ state: "suspended" })
    const sound = await load()
    sound.wakeSound()
    sound.wakeSound()
    sound.playSound(name)
    await settle()
    assert.equal(log.contexts, 1)
    assert.ok(log.started > 0, name)
  }
})

test("turned off, it never touches the audio at all", async () => {
  const { log } = browser({ saved: "off" })
  const sound = await load()
  sound.wakeSound()
  sound.playSound("bloom")
  sound.startMusic()
  await settle()
  assert.equal(log.contexts, 0)
})

test("a phone that refuses or has no audio stays quiet instead of failing", async () => {
  for (const setup of [{ broken: true }, { blocked: true, state: "suspended" }]) {
    const { log } = browser(setup)
    const sound = await load()
    sound.wakeSound()
    sound.startMusic()
    NAMES.forEach((name) => sound.playSound(name))
    sound.setSoundOn(false)
    sound.setSoundOn(true)
    sound.stopMusic(0)
    await settle()
    assert.equal(log.started, 0)
  }
  browser()
  Reflect.deleteProperty(globalThis, "AudioContext")
  const sound = await load()
  sound.wakeSound()
  sound.startMusic()
  sound.playSound("water")
  sound.stopMusic()
})

test("while an iPhone keeps audio locked nothing plays, and the music starts once it opens", async () => {
  const { log, lock } = browser({ state: "suspended", locked: true })
  const sound = await load()
  sound.wakeSound()
  sound.startMusic()
  await settle()
  assert.equal(log.started, 0)
  lock.open()
  await settle()
  assert.ok(log.started > 0)
})

test("there's only ever one band, and leaving stops it", async () => {
  const { log } = browser()
  const sound = await load()
  sound.wakeSound()
  sound.startMusic()
  sound.startMusic()
  await settle()
  const opening = log.started
  // the first bar: five chord notes and two held ones, two oscillators each
  assert.equal(opening, 14)
  sound.stopMusic(0)
  sound.wakeSound()
  await settle()
  assert.equal(log.started, opening)
  sound.startMusic()
  await settle()
  assert.equal(log.started, opening * 2)
  sound.stopMusic(0)
})

test("music stopped before it was allowed to start never plays", async () => {
  const { log, lock } = browser({ state: "suspended", locked: true })
  const sound = await load()
  sound.wakeSound()
  sound.startMusic()
  sound.stopMusic()
  lock.open()
  await settle()
  assert.equal(log.started, 0)
})

test("muting and leaving the app both rest the audio, and coming back brings the music back", async () => {
  const { log, show } = browser()
  const sound = await load()
  sound.wakeSound()
  sound.startMusic()
  await settle()
  sound.setSoundOn(false)
  await settle(260)
  assert.equal(log.suspended, 1)
  sound.setSoundOn(true)
  const before = log.resumed
  show(false)
  await settle(260)
  assert.equal(log.suspended, 2)
  show(true)
  assert.ok(log.resumed > before)
  sound.stopMusic(0)
})

test("a recording takes over once it has loaded, and the notes cover for it if it's missing", async () => {
  RECORDINGS.tap = "/sounds/tap.mp3"
  for (const ok of [true, false]) {
    const { log } = browser()
    Object.assign(globalThis, { fetch: () => Promise.resolve({ ok, arrayBuffer: () => Promise.resolve(new ArrayBuffer(1)) }) })
    const sound = await load()
    sound.wakeSound()
    await settle()
    sound.playSound("tap", { step: 3 })
    await settle()
    assert.equal(log.buffers, ok ? 1 : 0)
    assert.ok(log.started > 0)
  }
  delete RECORDINGS.tap
})

/** A context that writes down every pitch it's asked for and every level it's told to move to. */
function recorder(currentTime = 0) {
  const pitches: number[] = []
  const eased: number[] = []
  const filters: { frequency: { value: number } }[] = []
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime: (to: number) => eased.push(to), cancelScheduledValues() {} })
  let stopped = 0
  let started = 0
  const node = () => ({ gain: param(), frequency: param(), Q: param(), pan: param(), playbackRate: param(), connect: (n: unknown) => n, disconnect() {}, start: () => started++, stop: () => stopped++ })
  const ctx = {
    currentTime,
    sampleRate: 8000,
    destination: {},
    createOscillator: () => {
      const osc = node()
      return { ...osc, start: () => (started++, pitches.push(osc.frequency.value)) }
    },
    createGain: node,
    createBiquadFilter: () => {
      const filter = node()
      filters.push(filter)
      return filter
    },
    createStereoPanner: node,
    createBufferSource: node,
    createBuffer: (_: number, length: number) => ({ getChannelData: () => new Float32Array(length) }),
  }
  return { ctx: ctx as unknown as BaseAudioContext, out: node() as unknown as AudioNode, pitches, eased, filters, count: () => ({ started, stopped }) }
}
const fundamental = (name: SoundName, options: SoundOptions) => {
  const { ctx, out, pitches } = recorder()
  RECIPES[name](ctx, out, 0, options)
  return pitches
}

test("the same tap never plays twice in a row, and stays within 3 to 5 percent", () => {
  for (const name of ["tap", "back", "flick", "open", "card", "plant"] as const) {
    let last = nextTake(name)
    const seen = new Set<number>()
    for (let i = 0; i < 300; i++) {
      const take = nextTake(name)
      assert.ok(take && last)
      assert.notEqual(take.bend, last.bend)
      assert.ok(Math.abs(take.bend - 1) >= 0.03 && Math.abs(take.bend - 1) <= 0.0501)
      assert.ok(take.force > 0.8 && take.force < 1.15)
      // notes move far less than the knock, so they stay in tune: under 12 hundredths of a semitone
      assert.ok(Math.abs(lean(take.bend).tune) < 0.12)
      seen.add(take.bend)
      last = take
    }
    assert.equal(seen.size, 6)
  }
  // the big moments are always themselves
  for (const name of ["water", "roots", "bloom", "planting", "reveal"] as const) assert.equal(nextTake(name), null)
})

test("picking one of several never repeats, whatever the dice say", () => {
  for (const dice of [() => 0, () => 0.999999, Math.random]) {
    let last = another("dice", 4, dice)
    for (let i = 0; i < 50; i++) {
      const pick = another("dice", 4, dice)
      assert.ok(pick !== last && pick >= 0 && pick < 4)
      last = pick
    }
  }
})

test("going back is lower than a tap, and a switch is higher and quieter in weight than both", () => {
  const [back, tap, flick] = [fundamental("back", {})[0], fundamental("tap", {})[0], fundamental("flick", {})[0]]
  assert.ok(back < tap && tap < flick)
})

test("a check-in climbs C, E, G, and a Yes and a No start on the same note", () => {
  assert.deepEqual([2, 4, 5].map(noteFor), [72, 76, 79])
})

test("each species has its own voice, a seed gives nothing away, and deep roots ring underneath", () => {
  const low = (options: SoundOptions) => Math.min(...fundamental("plant", options))
  const average = (species: SoundOptions["species"]) => {
    let sum = 0
    for (let i = 0; i < 40; i++) sum += Math.max(...fundamental("plant", { species }).slice(0, 4))
    return sum / 40
  }
  assert.ok(average("flower") > average("succulent"))
  assert.ok(average("herb") > average("sapling"))
  for (const species of ["succulent", "flower", "herb", "sapling"] as const) {
    assert.ok(low({ species }) > 160)
    assert.ok(low({ species, depth: 1 }) < 131)
    // a resting plant only rustles, with no note at all
    assert.equal(fundamental("plant", { species, depth: 1, resting: true }).length, 0)
  }
})

test("the thinking sound keeps going until it's told to stop, then lets go of everything", async () => {
  const { ctx, out, eased, count } = recorder()
  const swirl = startSwirl(ctx, out)
  const opening = count().started
  assert.ok(opening > 0)
  Object.assign(ctx, { currentTime: 6 })
  await settle(260)
  assert.ok(count().started > opening)
  swirl.stop(0.01)
  assert.equal(eased.at(-1), 0)
  await settle(60)
  const after = count().started
  await settle(260)
  assert.equal(count().started, after)
  assert.ok(SHIMMER.every((note) => [0, 2, 4, 7, 9].includes(note % 12)))
})

test("the thinking sound follows the switch, never doubles up, and support cuts it off", async () => {
  const { log } = browser()
  const sound = await load()
  sound.startThinking()
  await settle()
  assert.equal(log.started, 0)
  sound.wakeSound()
  sound.startThinking()
  sound.startThinking()
  await settle()
  const once = log.started
  assert.ok(once > 0)
  // asked for just before support opens, so it must not slip out after
  sound.playSound("reveal")
  sound.silence()
  await settle()
  assert.equal(log.started, once)
  await settle(1000)
  assert.equal(log.suspended, 1)

  const muted = browser({ saved: "off" })
  const quiet = await load()
  quiet.wakeSound()
  quiet.startThinking()
  await settle()
  assert.equal(muted.log.contexts, 0)
})

test("a reply that beats the audio waking up never starts the breeze", async () => {
  const { log, lock } = browser({ state: "suspended", locked: true })
  const sound = await load()
  sound.wakeSound()
  sound.startThinking()
  sound.stopThinking()
  lock.open()
  await settle()
  assert.equal(log.started, 0)
})

test("the music is a whisper, steps back while they write, and gets cozier through the day", () => {
  assert.ok(MUSIC_LEVEL >= 0.65 * 0.5 && MUSIC_LEVEL <= 0.65 * 0.6)
  assert.equal(TYPING_LEVEL, 0.7)
  const day = [WARMTH.morning, WARMTH.midday, WARMTH.evening, WARMTH.night]
  for (let i = 1; i < day.length; i++) assert.ok(day[i].cut < day[i - 1].cut && day[i].air <= day[i - 1].air)
  const { ctx, out, eased, filters } = recorder()
  const band = startBand(ctx, out)
  assert.equal(eased[0], MUSIC_LEVEL)
  assert.ok(day.some(({ cut }) => cut === filters[0].frequency.value))
  band.typing(true)
  assert.equal(eased.at(-1), TYPING_LEVEL)
  band.typing(false)
  assert.equal(eased.at(-1), 1)
})

test("steps climb and stop at the top, and an ordinary tap sits below them", () => {
  const climb = [0, 1, 2, 3, 4, 5, 6, 7].map(noteFor)
  assert.deepEqual(climb, [...climb].sort((a, b) => a - b))
  assert.equal(noteFor(99), climb[7])
  assert.ok(noteFor(undefined) < climb[0])
})

test("the music stays in C major, inside its bar, and never crowds it", () => {
  const tune = newTune()
  for (let bar = 0; bar < 400; bar++) {
    const notes = nextBar(tune)
    const tuneful = notes.filter((n) => n.voice === "kalimba")
    assert.ok(tuneful.length <= 4)
    if (bar === 0) assert.equal(tuneful.length, 0)
    for (const { note, at } of notes) {
      assert.ok([0, 2, 4, 5, 7, 9, 11].includes(note % 12), `note ${note}`)
      assert.ok(at >= 0 && at < BAR)
    }
  }
})

test("the limiter leaves quiet sounds alone and never lets anything reach full scale", () => {
  assert.equal(softLimit(0.5), 0.5)
  assert.equal(softLimit(-0.7), -0.7)
  for (let x = -2, last = -1; x <= 2; x += 0.01) {
    const y = softLimit(x)
    assert.ok(Math.abs(y) < 0.96 && y > last)
    last = y
  }
})

test("light taps follow the same switch, and phones without them are fine", async () => {
  browser()
  const felt: unknown[] = []
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: { vibrate: (p: unknown) => felt.push(p) } })
  const sound = await load()
  sound.buzz(8)
  sound.setSoundOn(false)
  sound.buzz(8)
  assert.deepEqual(felt, [8])
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: {} })
  sound.setSoundOn(true)
  sound.buzz(8)
})
