/**
 * On-device check for crisis language. It runs before any network call, so
 * support still appears when the AI is slow, down, or refuses to answer.
 *
 * It matches explicit phrases only; the system prompt in api/reflect.ts covers
 * wording this list can't. When a phrase is ambiguous, prefer matching: a kind
 * screen nobody needed costs far less than a missed one.
 *
 * No regex lookbehind here: iOS Safari before 16.4 fails to parse it, which
 * would take down the whole app.
 */

/** Wanting NOT to die ("I don't want to die young") — removed before matching. */
const NEGATED_DIE =
  /\b(?:dont|do not|didnt|did not|never|not)(?: really| even)? (?:want to|wanted to|wanna) die\b/g

const CRISIS_PATTERNS: RegExp[] = [
  /\b(?:want to|wanted to|wanna|ready to|trying to|tried to|hoping to) die\b/,
  /\b(?:kill|killing|unalive|unaliving|hang|hanging|shoot|shooting) my ?self\b/,
  /\bkms\b/,
  /\b(?:end|ending) my (?:own )?life\b/,
  /\b(?:take|taking) my (?:own )?life\b(?! (?:back|seriously|to|into|in|for|one))/,
  /\b(?:end|ending) it all\b/,
  /\bsuicid(?:e|al)\b(?! (?:sprints?|runs?|drills?|squad|squeeze))/,
  /\bself ?harm(?:ing|ed)?\b/,
  /\b(?:want to|wanted to|wanna|urges? to) (?:cut|hurt|burn) myself\b(?! (?:some|a|off|short|slack))/,
  /\bcutting myself\b(?! (?:some|a|off|short|slack))/,
  /\b(?:cut|hurt|hurting|burn|burned|burning) myself (?:on purpose|again on purpose)\b/,
  /\bcut myself again\b/,
  /\bbetter off (?:dead|without me)\b/,
  /\b(?:point|reason|reasons) (?:in|of|to|for)? ?(?:living|live|being alive|be alive|staying alive|stay alive|going on)\b/,
  /\b(?:nothing|nothing left) to live for\b/,
  /\b(?:life isnt|life is not|not|isnt) worth living\b/,
  /\b(?:dont|do not|didnt|did not) (?:want to|wanna) (?:live|exist|be alive)\b(?! (?:in|with|at|near|there))/,
  /\b(?:dont|do not|didnt|did not) (?:want to|wanna) be here any ?more\b/,
  /\b(?:tired|sick|done) (?:of|with) (?:living|life|existing|being alive)\b(?! (?:in|with|at|near|like|out|choices))/,
  /\bwish i (?:was|were) dead\b/,
  /\bwish i (?:wasnt|werent|was not|were not) (?:alive|born|here)\b/,
  /\bwish (?:id|i (?:was|were|had|d)) never (?:been )?born\b/,
  /\bwish i (?:could |would )?(?:just )?(?:die|never wake up|not wake up)\b/,
  /\b(?:never|not|dont want to|dont wanna) wake up (?:again|any ?more)\b/,
  /\b(?:want to|wanna|going to|gonna|tried to|trying to) overdose\b/,
  /\b(?:give|giving|gave|given) up on (?:life|living)\b/,
  /\bjump(?:ing)? off (?:a|the) (?:bridge|roof|building|balcony)\b/,
]

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’‘`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}

/** True when any of the given texts contains explicit crisis language. */
export function detectCrisis(...texts: string[]): boolean {
  return texts.some((text) => {
    const clean = normalize(text).replace(NEGATED_DIE, " ")
    return CRISIS_PATTERNS.some((pattern) => pattern.test(clean))
  })
}
