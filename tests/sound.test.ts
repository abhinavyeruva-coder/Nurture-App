import assert from "node:assert/strict"
import { test } from "node:test"

// The module switches audio off after a while; don't keep the tests waiting for that.
const realTimeout = globalThis.setTimeout
globalThis.setTimeout = ((run: () => void, ms?: number) => {
  const timer = realTimeout(run, ms)
  return (ms ?? 0) > 1000 ? timer.unref() : timer
}) as typeof setTimeout

/** A browser that counts what it's asked to play. Each case loads its own copy of the module. */
function browser({ state = "running", saved = null as string | null, broken = false, blocked = false } = {}) {
  const log = { contexts: 0, started: 0, resumed: 0 }
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} })
  const node = () => ({ gain: param(), frequency: param(), Q: param(), pan: param(), connect: (n: unknown) => n, start: () => log.started++, stop() {} })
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
      return blocked ? Promise.reject(new Error("not allowed")) : Promise.resolve()
    }
    suspend = () => Promise.resolve()
    createOscillator = node
    createGain = node
    createBiquadFilter = node
    createConvolver = node
    createStereoPanner = node
    createBufferSource = node
    createBuffer = (_: number, length: number) => ({ getChannelData: () => new Float32Array(length) })
  }
  const store = new Map<string, string>(saved === null ? [] : [["nurture_sound", saved]])
  Object.assign(globalThis, {
    AudioContext: FakeContext,
    document: { hidden: false },
    localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) },
  })
  return log
}
let copy = 0
const load = () => import(`../src/lib/sound.ts?copy=${copy++}`) as Promise<typeof import("../src/lib/sound.ts")>
const settle = () => new Promise((r) => setTimeout(r, 5))

test("sound is on by default, and turning it off is remembered", async () => {
  browser()
  const sound = await load()
  assert.equal(sound.soundOn(), true)
  sound.setSoundOn(false)
  assert.equal(sound.soundOn(), false)
})

test("nothing plays until a tap has woken the audio", async () => {
  const log = browser()
  const sound = await load()
  sound.playWater()
  sound.playRustle(true)
  sound.playChime()
  await settle()
  assert.deepEqual(log, { contexts: 0, started: 0, resumed: 0 })
})

test("after a tap, sounds play through one shared context", async () => {
  const log = browser({ state: "suspended" })
  const sound = await load()
  sound.wakeSound()
  sound.wakeSound()
  sound.playWater([0, 0.1])
  await settle()
  assert.equal(log.contexts, 1)
  assert.equal(log.started, 4)
})

test("turned off, it never touches the audio at all", async () => {
  const log = browser({ saved: "off" })
  const sound = await load()
  sound.wakeSound()
  sound.playChime()
  await settle()
  assert.deepEqual(log, { contexts: 0, started: 0, resumed: 0 })
})

test("a phone that refuses or has no audio stays quiet instead of failing", async () => {
  for (const setup of [{ broken: true }, { blocked: true, state: "suspended" }]) {
    const log = browser(setup)
    const sound = await load()
    sound.wakeSound()
    sound.playWater()
    sound.playRustle(true)
    sound.playChime()
    await settle()
    assert.equal(log.started, 0)
  }
  browser()
  Reflect.deleteProperty(globalThis, "AudioContext")
  const sound = await load()
  sound.wakeSound()
  sound.playWater()
})

test("every sound plays", async () => {
  const names = ["playWater", "playChime", "playTick", "playPill", "playPlanting", "playRoots"] as const
  for (const name of names) {
    const log = browser()
    const sound = await load()
    sound.wakeSound()
    sound[name]()
    await settle()
    assert.ok(log.started > 0, name)
  }
  const log = browser()
  const sound = await load()
  sound.wakeSound()
  sound.playBreeze(-1)
  sound.playRustle(false)
  await settle()
  assert.equal(log.started, 9)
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
