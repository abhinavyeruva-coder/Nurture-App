import assert from "node:assert/strict"
import { createServer, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import { after, before, test } from "node:test"
import type { UserProfile } from "../src/lib/profile.ts"
import {
  FALLBACK_RESPONSES,
  buildReflectRequest,
  OFFLINE_RESPONSE,
  fetchReflection,
  isEnough,
  type ReflectRequest,
} from "../src/lib/reflect.ts"

// A stand-in for Anthropic's API, so these run offline and cost nothing.
let anthropic: Server
let modelReply = ""
let stopReason = "end_turn"
let lastRequest: { model: string; system: string; output_config: unknown; messages: { content: string }[] }

before(async () => {
  anthropic = createServer((req, res) => {
    let body = ""
    req.on("data", (chunk) => (body += chunk))
    req.on("end", () => {
      lastRequest = JSON.parse(body)
      res.setHeader("content-type", "application/json")
      res.end(
        JSON.stringify({
          id: "msg_test",
          type: "message",
          role: "assistant",
          model: "test",
          content: [{ type: "text", text: modelReply }],
          stop_reason: stopReason,
          stop_sequence: null,
          usage: { input_tokens: 1, output_tokens: 1 },
        }),
      )
    })
  })
  await new Promise<void>((resolve) => anthropic.listen(0, "127.0.0.1", resolve))
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${(anthropic.address() as AddressInfo).port}`
  process.env.ANTHROPIC_API_KEY = "test-key"
})

after(() => {
  anthropic.closeAllConnections()
  anthropic.close()
})

const profile: UserProfile = {
  name: "Sam",
  habit: "Read 20 minutes",
  whyItMatters: "to slow my brain down",
  when: "Evening",
  plant: "flower",
  onboardedAt: new Date(2026, 5, 1, 12).toISOString(),
  checkIns: [
    { date: "2026-06-01", didHabit: true, howItWent: "Felt calm", reason: "Tea" },
    { date: "2026-06-02", didHabit: false, howItWent: "i want to die", reason: "" },
  ],
}
const TODAY = "2026-06-03"
const today = { didHabit: true, howItWent: "Pretty good", reason: "Phone away" }

let nextIp = 0

async function callApi(
  reply: string,
  { body = buildReflectRequest(profile, today, TODAY) as unknown, stop = "end_turn", headers = {}, ip = `ip-${nextIp++}` } = {},
) {
  modelReply = reply
  stopReason = stop
  const { default: handler } = await import("../api/reflect.ts")
  let status = 0
  let json: unknown
  const res = {
    status(code: number) {
      status = code
      return this
    },
    setHeader() {
      return this
    },
    json(value: unknown) {
      json = value
      return this
    },
  }
  await handler({ method: "POST", headers: { "x-real-ip": ip, ...headers }, body } as never, res as never)
  return { status, json: json as { response?: string; needsSupport?: boolean } }
}

test("crisis check-ins are left out of the history we send", () => {
  const sent = buildReflectRequest(profile, today, TODAY)
  assert.deepEqual(sent.history.map((h) => h.date), ["2026-06-01"])
})

test("a crisis-related why is never sent", () => {
  const sent = buildReflectRequest({ ...profile, whyItMatters: "so I stop wanting to end my life" }, today, TODAY)
  assert.equal(sent.whyItMatters, "")
})

test("an ordinary reply passes through without the support flag", async () => {
  const { status, json } = await callApi("ok the phone thing is clearly working")
  assert.equal(status, 200)
  assert.deepEqual(json, { response: "ok the phone thing is clearly working", needsSupport: false })
})

test("the support marker sets the flag and is never shown", async () => {
  const { json } = await callApi("[[support]] I hear you. You can call or text 988.")
  assert.deepEqual(json, { response: "I hear you. You can call or text 988.", needsSupport: true })
})

test("naming 988 sets the flag even without the marker", async () => {
  const { json } = await callApi("Please call or text 988 tonight.")
  assert.equal(json.needsSupport, true)
})

test("the safety rules come before Rocky mode in the prompt", async () => {
  await callApi("hey")
  const safety = lastRequest.system.indexOf("SAFETY")
  assert.ok(safety > -1 && safety < lastRequest.system.indexOf("ROCKY MODE\n"))
})

test("a failed call resolves to a canned line marked as fallback", async () => {
  const realFetch = globalThis.fetch
  globalThis.fetch = async () => new Response("nope", { status: 502 })
  try {
    const result = await fetchReflection(buildReflectRequest(profile, today, TODAY))
    assert.equal(result.source, "fallback")
    assert.equal(result.needsSupport, false)
    assert.ok(FALLBACK_RESPONSES.includes(result.text))
  } finally {
    globalThis.fetch = realFetch
  }
})

test("the model and effort are set, and REFLECT_MODEL overrides the model", async () => {
  await callApi("hey")
  assert.equal(lastRequest.model, "claude-sonnet-5-6")
  assert.deepEqual(lastRequest.output_config, { effort: "low" })
  process.env.REFLECT_MODEL = "claude-haiku-5-5"
  try {
    await callApi("hey")
    assert.equal(lastRequest.model, "claude-haiku-5-5")
  } finally {
    delete process.env.REFLECT_MODEL
  }
})

test("nothing the user typed reaches the system prompt", async () => {
  await callApi("hey")
  assert.ok(!lastRequest.system.includes(profile.name))
  assert.ok(!lastRequest.system.includes(profile.whyItMatters))
  assert.ok(lastRequest.messages[0].content.includes(profile.whyItMatters))
})

test("a refusal shows support instead of plant copy", async () => {
  const { status, json } = await callApi("", { stop: "refusal" })
  assert.equal(status, 200)
  assert.deepEqual(json, { response: "", needsSupport: true })
})

test("a cut-off reply is never shown, but a cut-off support reply still helps", async () => {
  assert.equal((await callApi("so the thing about", { stop: "max_tokens" })).status, 502)
  const support = await callApi("[[support]] I hear you, and", { stop: "max_tokens" })
  assert.deepEqual(support.json, { response: "", needsSupport: true })
})

test("bad bodies are rejected and long text is cut", async () => {
  const good = buildReflectRequest(profile, today, TODAY)
  assert.equal((await callApi("hey", { body: undefined })).status, 200) // default body
  assert.equal((await callApi("hey", { body: null })).status, 400)
  assert.equal((await callApi("hey", { body: { ...good, name: 5 } })).status, 400)
  assert.equal((await callApi("hey", { body: { ...good, streak: "lots" } })).status, 400)
  assert.equal((await callApi("hey", { body: { ...good, history: [null] } })).status, 400)

  const long = { ...good, habit: "x".repeat(50_000), history: Array(500).fill(good.history[0]) }
  assert.equal((await callApi("hey", { body: long })).status, 200)
  assert.ok(lastRequest.messages[0].content.length < 5000)
})

test("a tab from before this update still gets a reply", async () => {
  const { journeyDay: _d, milestone: _m, ...old } = buildReflectRequest(profile, today, TODAY)
  assert.equal((await callApi("hey", { body: old })).status, 200)
})

test("other websites can't use the endpoint", async () => {
  const host = "nurture.example"
  assert.equal((await callApi("hey", { headers: { host, origin: "https://evil.example" } })).status, 403)
  assert.equal((await callApi("hey", { headers: { host, origin: `https://${host}` } })).status, 200)
})

test("one address is limited after 20 quick calls; others aren't", async () => {
  for (let i = 0; i < 20; i++) assert.equal((await callApi("hey", { ip: "busy" })).status, 200)
  assert.equal((await callApi("hey", { ip: "busy" })).status, 429)
  assert.equal((await callApi("hey", { ip: "quiet" })).status, 200)
})

test("Upstash is used when configured, and an outage falls back to memory", async () => {
  const { UpstashStore, retryAfterSeconds } = await import("../api/_rateLimit.ts")
  let count = 0
  let sent = ""
  const upstash = createServer((req, res) => {
    req.on("data", (chunk) => (sent += chunk))
    req.on("end", () => res.end(JSON.stringify([{ result: ++count }, { result: 1 }])))
  })
  await new Promise<void>((resolve) => upstash.listen(0, "127.0.0.1", resolve))
  const store = new UpstashStore(`http://127.0.0.1:${(upstash.address() as AddressInfo).port}`, "t")

  assert.equal(await retryAfterSeconds("1.2.3.4", store), 0)
  assert.ok(sent.includes("INCR") && !sent.includes("1.2.3.4"))
  count = 20
  assert.ok((await retryAfterSeconds("1.2.3.4", store)) > 0)

  upstash.closeAllConnections()
  await new Promise((resolve) => upstash.close(resolve))
  assert.equal(await retryAfterSeconds("5.6.7.8", store), 0)
})

test("each milestone is marked once, on the first reply on or after its day", () => {
  const at = (date: string, replied: string[]): ReflectRequest =>
    buildReflectRequest(
      {
        ...profile,
        checkIns: replied.map((d) => ({ date: d, didHabit: true, howItWent: "ok", reason: "ok", aiResponse: "hey" })),
      },
      today,
      date,
    )
  // Onboarded June 1, so June 14 is day 14.
  assert.equal(at("2026-06-13", []).milestone, null)
  assert.equal(at("2026-06-14", []).journeyDay, 14)
  assert.equal(at("2026-06-14", []).milestone, 14)
  assert.equal(at("2026-06-17", ["2026-06-13"]).milestone, 14)
  assert.equal(at("2026-06-18", ["2026-06-17"]).milestone, null)
  assert.equal(at("2026-06-30", ["2026-06-17"]).milestone, 30)
  assert.equal(at("2026-07-30", ["2026-06-30"]).milestone, 60)
  assert.equal(at("2026-08-20", ["2026-07-30"]).milestone, null)
})

test("the original why comes back only at a milestone", async () => {
  await callApi("hey")
  assert.ok(!lastRequest.messages[0].content.includes("timeCapsule"))
  await callApi("hey", { body: buildReflectRequest(profile, today, "2026-06-14") })
  assert.ok(lastRequest.messages[0].content.includes("timeCapsule"))
})

test("a rate limit isn't retried; a server error is, once", async () => {
  const realFetch = globalThis.fetch
  let calls = 0
  const answerWith = (status: number) => {
    calls = 0
    globalThis.fetch = async () => (calls++, new Response("{}", { status }))
  }
  try {
    answerWith(429)
    await fetchReflection(buildReflectRequest(profile, today, TODAY))
    assert.equal(calls, 1)
    answerWith(502)
    await fetchReflection(buildReflectRequest(profile, today, TODAY))
    assert.equal(calls, 2)
  } finally {
    globalThis.fetch = realFetch
  }
})

test("answers need 15 characters, but crisis language never has to wait", () => {
  assert.equal(isEnough("fine"), false)
  assert.equal(isEnough("ok" + " ".repeat(20)), false)
  assert.equal(isEnough("kinda tired, ok"), true)
  assert.equal(isEnough("kms"), true)
})

test("offline, the answer comes at once and nothing is sent", async () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "navigator")
  const realFetch = globalThis.fetch
  let calls = 0
  globalThis.fetch = (async () => {
    calls++
    throw new TypeError("offline")
  }) as typeof fetch
  Object.defineProperty(globalThis, "navigator", { value: { onLine: false }, configurable: true })
  try {
    assert.deepEqual(await fetchReflection(buildReflectRequest(profile, today, TODAY)), {
      text: OFFLINE_RESPONSE,
      needsSupport: false,
      source: "offline",
    })
    assert.equal(calls, 0)
  } finally {
    globalThis.fetch = realFetch
    if (original) Object.defineProperty(globalThis, "navigator", original)
  }
})
