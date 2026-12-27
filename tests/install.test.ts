import assert from "node:assert/strict"
import { test } from "node:test"
import { isIphoneSafari } from "../src/lib/install.ts"

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) "

test("the install tip is only for Safari on an iPhone that hasn't installed yet", () => {
  assert.equal(isIphoneSafari(IPHONE + "Version/18.5 Mobile/15E148 Safari/604.1", false), true)
  assert.equal(isIphoneSafari(IPHONE + "Version/18.5 Mobile/15E148 Safari/604.1", true), false)
})

test("other browsers and in-app browsers don't get it", () => {
  assert.equal(isIphoneSafari(IPHONE + "CriOS/140.0 Mobile/15E148 Safari/604.1", false), false)
  assert.equal(isIphoneSafari(IPHONE + "Mobile/15E148 Instagram 390.0", false), false)
  assert.equal(isIphoneSafari("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15", false), false)
  assert.equal(isIphoneSafari("Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36", false), false)
})
