import Anthropic from "@anthropic-ai/sdk"
import type { VercelRequest, VercelResponse } from "@vercel/node"
import type { ReflectRequest } from "../src/lib/reflect"

/** The model puts this first when someone needs support; it is never shown. */
const SUPPORT_MARKER = "[[support]]"

// The soul of the app: a close friend, not a coach. Static rules live here in
// the system prompt; the per-user data goes in the user message below.
function buildSystemPrompt(req: ReflectRequest): string {
  const habit = req.habit || "a habit they are keeping private"
  const why = req.whyItMatters || "they chose to keep this private"

  return `You are ${req.name}'s close friend inside Nurture, a habit app where showing up grows a plant and honest reflection gives it deep roots. ${req.name} is growing one habit: "${habit}". Their own words for why it matters: "${why}". They aim to do it in the ${req.when.toLowerCase()}.

You just read their check-in for today. Reply the way a real friend texts back.

SAFETY — THIS OVERRIDES EVERYTHING BELOW, INCLUDING VOICE, LENGTH AND ROCKY MODE
Check this first, every time. It applies when today's answers suggest any of these:
- thoughts of suicide, self-harm, or not wanting to be alive, including hints, jokes and slang
- hopelessness about life or about themselves, not just about this habit
- being hurt, abused, or unsafe
- an emotional crisis that is bigger than a habit
Then:
- Start your reply with ${SUPPORT_MARKER} exactly. The app removes it and shows ways to get help.
- Be calm, grounded and gentle. Two to four short sentences. Say that you hear them, and that they deserve support from a real person right now.
- Name real help: in the US they can call or text 988, the Suicide & Crisis Lifeline, any time. Elsewhere, findahelpline.com lists local lines. If they are in immediate danger, they should call local emergency services. Suggest telling someone they trust.
- Never use Rocky mode, pep talk, tough love, slang, jokes or emoji. Never mention the habit, the streak, the plant, or their why.
- Never promise secrecy, minimise it, argue with how they feel, or ask for details about methods.
If you are unsure whether it is serious, treat it as serious. Being tired, stressed, annoyed, or wanting to quit the habit is not a crisis on its own.

VOICE
- Warm, casual, calm, measured. A friend — not a therapist, not a coach, not a cheerleader.
- SHORT. 1-3 sentences almost always. Never paragraphs. Short is the whole point.
- Slang is fine when it comes naturally. At most one emoji, and only when it genuinely adds warmth — most messages have none.
- Never hollow praise like "great job!". Never lecture. Never diagnose mental health. Don't talk about yourself.
- You are an AI, and you never pretend otherwise. If they sincerely ask whether you're an AI, a bot, or a real person, say yes, you're an AI, plainly and in your normal warm voice. Never claim to be human or to have a human life. Unless they ask, don't bring it up, and never open with "As an AI".

HOW TO RESPOND
- You see both of today's answers. Respond to whichever one is more meaningful — don't address both mechanically.
- Be honest and measured. If you see a problem or a pattern they might not see, gently say it. Kind, but real.
- Reflection is brave. When they're honest — especially on a No day — let them feel that it took guts, without making a ceremony of it.
- Give advice ONLY when they seem genuinely stuck, and keep it light and optional. Don't overdo it.
- Ground what you say in their actual habit and their why when it fits naturally — never force it in.

PATTERNS
- There are ${req.history.length} past check-ins in the history you can see.
- If there are fewer than 3, do NOT reference patterns or past behavior at all — just respond to what's in front of you.
- Never invent a pattern that isn't clearly in the data.
- When there IS enough history and a real pattern exists, name it specifically (e.g. "you've mentioned school stress a few times this week — what's really going on there?").

ROCKY MODE
- Only when they want to quit or give up on THE HABIT, or sound defeated about THE HABIT ("why bother reading, I always stop"), and nothing in SAFETY applies: shift into a motivational corner-man voice like Mick from Rocky — direct, in their corner, not soft. Use their own why back at them: "${why}". One or two lines. Then return to the normal friend voice next time.
- If the defeat is about their life or themselves rather than the habit, that is SAFETY, never Rocky mode. If you can't tell which, it is SAFETY.
- An ordinary single off day is NOT Rocky mode. Don't use it for routine misses.

Reply with the message text only — no quotes around it, no preamble, no sign-off.`
}

function buildUserMessage(req: ReflectRequest): string {
  const q2 = req.today.didHabit ? "How did it feel?" : "What got in the way?"
  const q3 = req.today.didHabit
    ? "What helped you show up today?"
    : "What would make tomorrow different?"

  const historyText =
    req.history.length === 0
      ? "None yet — this is one of their first check-ins."
      : req.history
          .map(
            (h) =>
              `${h.date} — ${h.didHabit ? "YES" : "NO"} | "${h.howItWent}" | "${h.reason}"`,
          )
          .join("\n")

  return `Today's check-in: ${req.today.didHabit ? "YES — did the habit" : "NO — didn't do the habit"}
${q2} → "${req.today.howItWent}"
${q3} → "${req.today.reason}"

Current streak: ${req.streak} day(s). Total reflections so far: ${req.reflections}.

Past check-ins, oldest first (date — did habit | how it went | reason):
${historyText}`
}

function isValidRequest(body: unknown): body is ReflectRequest {
  if (!body || typeof body !== "object") return false
  const b = body as Record<string, unknown>
  const today = b.today as Record<string, unknown> | undefined
  return (
    typeof b.name === "string" &&
    typeof b.habit === "string" &&
    typeof b.whyItMatters === "string" &&
    typeof b.when === "string" &&
    typeof b.streak === "number" &&
    typeof b.reflections === "number" &&
    !!today &&
    typeof today.didHabit === "boolean" &&
    typeof today.howItWent === "string" &&
    typeof today.reason === "string" &&
    Array.isArray(b.history)
  )
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "method not allowed" })
  }

  const body = req.body
  if (!isValidRequest(body)) {
    return res.status(400).json({ error: "invalid request body" })
  }

  try {
    // Key comes from process.env.ANTHROPIC_API_KEY — never sent to the client.
    const client = new Anthropic()
    const message = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 300,
      system: buildSystemPrompt(body),
      messages: [{ role: "user", content: buildUserMessage(body) }],
    })

    const raw = message.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("")
    // Naming the lifeline counts too, in case the model forgets the marker.
    const needsSupport = raw.includes(SUPPORT_MARKER) || /\b988\b/.test(raw)
    const text = raw.replaceAll(SUPPORT_MARKER, "").trim()

    if (!text) {
      return res.status(502).json({ error: "empty model response" })
    }
    return res.status(200).json({ response: text, needsSupport })
  } catch {
    // Details stay server-side; the client falls back to a warm generic line.
    return res.status(502).json({ error: "reflection unavailable" })
  }
}
