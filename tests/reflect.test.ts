import assert from "node:assert/strict"
import { createServer, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import { after, before, test } from "node:test"
import type { UserProfile } from "../src/lib/profile.ts"
import { FALLBACK_RESPONSES, buildReflectRequest, fetchReflection } from "../src/lib/reflect.ts"

// A stand-in for Anthropic's API, so these run offline and cost nothing.
let anthropic: Server
let modelReply = ""
let lastSystemPrompt = ""

before(async () => {
  anthropic = createServer((req, res) => {
    let body = ""
    req.on("data", (chunk) => (body += chunk))
    req.on("end", () => {
      lastSystemPrompt = JSON.parse(body).system
      res.setHeader("content-type", "application/json")
      res.end(
        JSON.stringify({
          id: "msg_test",
          type: "message",
          role: "assistant",
          model: "test",
          content: [{ type: "text", text: modelReply }],
          stop_reason: "end_turn",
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
  onboardedAt: "2026-06-01T00:00:00.000Z",
  streak: 2,
  reflections: 2,
  longestStreak: 2,
  checkIns: [
    { date: "2026-06-01", didHabit: true, howItWent: "Felt calm", reason: "Tea" },
    { date: "2026-06-02", didHabit: false, howItWent: "i want to die", reason: "" },
  ],
}
const today = { didHabit: true, howItWent: "Pretty good", reason: "Phone away" }

async function callApi(reply: string) {
  modelReply = reply
  const { default: handler } = await import("../api/reflect.ts")
  let status = 0
  let json: unknown
  const res = {
    status(code: number) {
      status = code
      return this
    },
    json(value: unknown) {
      json = value
      return this
    },
  }
  await handler({ method: "POST", body: buildReflectRequest(profile, today) } as never, res as never)
  return { status, json: json as { response?: string; needsSupport?: boolean } }
}

test("crisis check-ins are left out of the history we send", () => {
  const sent = buildReflectRequest(profile, today)
  assert.deepEqual(sent.history.map((h) => h.date), ["2026-06-01"])
})

test("a crisis-related why is never sent", () => {
  const sent = buildReflectRequest({ ...profile, whyItMatters: "so I stop wanting to end my life" }, today)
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
  const safety = lastSystemPrompt.indexOf("SAFETY")
  assert.ok(safety > -1 && safety < lastSystemPrompt.indexOf("ROCKY MODE\n"))
})

test("a failed call resolves to a canned line marked as fallback", async () => {
  const realFetch = globalThis.fetch
  globalThis.fetch = async () => new Response("nope", { status: 502 })
  try {
    const result = await fetchReflection(buildReflectRequest(profile, today))
    assert.equal(result.source, "fallback")
    assert.equal(result.needsSupport, false)
    assert.ok(FALLBACK_RESPONSES.includes(result.text))
  } finally {
    globalThis.fetch = realFetch
  }
})
