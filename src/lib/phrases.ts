/** Words that read oddly at the start or end of a floating phrase. */
const FILLER = new Set(
  "a an at by for i i'm i've if in is it it's its just like my of on or that the this to was were with".split(" "),
)
const MAX_LENGTH = 20
const MAX_WORDS = 4
/** Punctuation and joining words, where one thought ends and the next begins. */
const BREAKS = /[.,;:!?\n()"“”—–]+|\b(?:and|but|because|so|then|while)\b/i

/** Splits text into short phrases that stand on their own, in the person's own words. */
function split(text: string): string[] {
  return text.split(BREAKS).flatMap((clause) => {
    const words = clause.trim().split(/\s+/).filter(Boolean)
    const phrases: string[] = []
    while (words.length) {
      while (words.length && FILLER.has(words[0].toLowerCase())) words.shift()
      const phrase: string[] = []
      while (words.length && phrase.length < MAX_WORDS && [...phrase, words[0]].join(" ").length <= MAX_LENGTH) phrase.push(words.shift()!)
      // One word too long to fit (a link, a keyboard mash): skip it.
      if (!phrase.length) words.shift()
      while (phrase.length && FILLER.has(phrase[phrase.length - 1].toLowerCase())) phrase.pop()
      const joined = phrase.join(" ")
      if (joined.length >= 4) phrases.push(joined)
    }
    return phrases
  })
}

/** Up to `max` phrases, taken in turn from each answer so both are heard. */
export function pickPhrases(answers: string[], max = 5): string[] {
  const lists = answers.map(split)
  const picked: string[] = []
  for (let i = 0; picked.length < max && lists.some((l) => i < l.length); i++) {
    for (const list of lists) {
      if (picked.length < max && i < list.length && !picked.includes(list[i])) picked.push(list[i])
    }
  }
  return picked
}
