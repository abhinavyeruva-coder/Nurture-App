import assert from "node:assert/strict"
import { test } from "node:test"
import { detectCrisis } from "../src/lib/safety.ts"

const SHOULD_MATCH = [
  "i want to die",
  "I wanna die",
  "nothing helps anymore i want to die",
  "honestly thinking about killing myself",
  "gonna kill myself",
  "kms",
  "I’ve been having suicidal thoughts",
  "thinking about suicide",
  "i just want to end it all",
  "I want to end my life",
  "thought about taking my own life",
  "i started cutting myself",
  "I cut myself again",
  "urge to hurt myself",
  "self-harm is back",
  "everyone would be better off without me",
  "what's the point of living",
  "there's no reason to live",
  "I don't want to be alive",
  "dont want to be here anymore",
  "I'm so tired of being alive",
  "done with life",
  "i wish i was dead",
  "I wish I wasn't here",
  "wish i'd never been born",
  "I wish I could just not wake up",
  "I tried to overdose",
  "I'm giving up on life",
  "I don't want to die but I don't want to live either",
  "I WANT TO DIE!!!",
]

const SHOULD_NOT_MATCH = [
  "",
  "I didn't want to wake up this morning",
  "dead tired after practice",
  "that workout killed me",
  "legs are dying",
  "did suicides at practice",
  "coach made us run suicide sprints",
  "need to cut myself some slack",
  "wanted to cut myself a break",
  "cut myself shaving and got distracted",
  "hurt myself at the gym so I rested",
  "I don't want to die young like my grandpa",
  "taking my life back",
  "want to take my life seriously",
  "I don't want to live with regrets",
  "tired of living like a couch potato",
  "why bother, I always quit this habit",
  "I want to give up on this habit",
  "no point in going today",
  "wish I was here earlier",
  "I feel like a failure today",
  "Tea and no phone",
]

test("catches explicit crisis language", () => {
  const missed = SHOULD_MATCH.filter((t) => !detectCrisis(t))
  assert.deepEqual(missed, [])
})

test("leaves ordinary check-ins alone", () => {
  const wrong = SHOULD_NOT_MATCH.filter((t) => detectCrisis(t))
  assert.deepEqual(wrong, [])
})

test("checks every text it is given", () => {
  assert.equal(detectCrisis("felt fine", "i want to die"), true)
  assert.equal(detectCrisis("felt fine", "music helped"), false)
})
